const {app,BrowserWindow,Menu,clipboard,session,dialog,screen,ipcMain}=require('electron')
const fs=require('fs'),path=require('path')
const port='5218',host='http://127.0.0.1:'+port
const isMac=process.platform==='darwin',isWindows=process.platform==='win32'
let win=null,outputWin=null,visualizer=null,server=null
let quitting=false,closingOutput=false,captureBackground='chroma'

if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',showMainWindow)
 app.on('window-all-closed',()=>{if(quitting||!hasOutput())app.quit()})
 app.on('before-quit',()=>{quitting=true})
 app.whenReady().then(()=>{
  if(isWindows)app.setAppUserModelId('studio.xingjing.desktop')
  process.env.XINGJING_PORT=port
  if(isMac)process.env.PATH=app.getPath('home')+'/.local/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin'
  const store=app.getPath('userData')
  fs.mkdirSync(store,{recursive:true})
  process.env.XINGJING_MODEL_DIR=path.join(store,'models')
  captureBackground=readCaptureBackground(store)
  process.chdir(store)
  server=require('./server.cjs')
  server.on('error',e=>{dialog.showErrorBox('星镜启动失败',e.message);app.quit()})
  server.once('listening',()=>{
   session.defaultSession.setPermissionRequestHandler((wc,perm,done)=>done(wc?.getURL().startsWith(host+'/')&&['media','fullscreen','clipboard-sanitized-write'].includes(perm)))
   createMainWindow()
   installMenu()
   ipcMain.on('studio-clean',(event,clean)=>{
    if(!win||win.isDestroyed()||event.sender!==win.webContents)return
    if(isMac)win.setWindowButtonVisibility(!clean)
   })
   ipcMain.handle('capture-window-state',()=>captureState())
   ipcMain.handle('capture-window',()=>{toggleOutputWindow();return captureState()})
   ipcMain.handle('capture-window-background',(event,mode)=>{
    if(!win||win.isDestroyed()||event.sender!==win.webContents)return captureState()
    setCaptureBackground(mode)
    return captureState()
   })
   app.on('activate',()=>{if(!win||win.isDestroyed())createMainWindow();else showMainWindow()})
   app.on('hide',()=>{if(!quitting&&hasOutput())setImmediate(()=>showOutputInactive())})
  })
 })
}

function createMainWindow(){
 const options={
  title:'星镜工作室',width:1240,height:840,minWidth:700,minHeight:530,backgroundColor:'#f3f5ef',
  webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}
 }
 if(isMac){
  options.titleBarStyle='hidden'
  options.trafficLightPosition={x:20,y:27}
 }else if(isWindows){
  options.titleBarStyle='hidden'
  options.titleBarOverlay={color:'#f3f5ef',symbolColor:'#1a352e',height:40}
  options.autoHideMenuBar=true
  options.icon=path.join(__dirname,'Icon.ico')
 }
 win=new BrowserWindow(options)
 if(isWindows)win.setMenuBarVisibility(false)
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith(host+'/'))e.preventDefault()})
 win.on('close',event=>{
  if(!quitting&&hasOutput()){
   event.preventDefault()
   hideMainWindow()
  }
 })
 win.on('closed',()=>{win=null})
 require('./media.cjs')(win,false)
 visualizer=require('./visualizer.cjs')(win,{
  keepLive:hasOutput,
  outputOpen:hasOutput,
  toggleOutput:()=>{toggleOutputWindow();return captureState()}
 })
 win.loadURL(host+'/')
}

function hasOutput(){return Boolean(outputWin&&!outputWin.isDestroyed())}

function captureState(){return {open:hasOutput(),background:captureBackground}}

function readCaptureBackground(store){
 try{
  const value=JSON.parse(fs.readFileSync(path.join(store,'capture-window.json'),'utf8')).background
  return value==='transparent'?'transparent':'chroma'
 }catch{return 'chroma'}
}

function saveCaptureBackground(){
 if(!app.isReady())return
 try{fs.writeFileSync(path.join(app.getPath('userData'),'capture-window.json'),JSON.stringify({background:captureBackground}))}catch{}
}

function capturePageUrl(){
 return host+'/?obs&chroma='+(captureBackground==='chroma'?'1':'0')
}

function outputBounds(){
 const display=screen.getDisplayMatching(win&&!win.isDestroyed()?win.getBounds():screen.getPrimaryDisplay().bounds)
 const area=display.workArea
 const width=Math.min(720,Math.max(420,Math.floor(area.width*.42)))
 return {width,height:width,x:Math.round(area.x+area.width-width-28),y:Math.round(area.y+area.height-width-28)}
}

function createOutputWindow(){
 if(hasOutput())return outputWin
 const bounds=outputBounds()
 const options={
  title:'星镜 · 直播画面',...bounds,frame:false,transparent:true,backgroundColor:'#00000000',
  hasShadow:false,resizable:true,minimizable:false,maximizable:false,fullscreenable:false,
  skipTaskbar:true,alwaysOnTop:false,show:false,
  webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}
 }
 if(isMac)options.roundedCorners=false
 outputWin=new BrowserWindow(options)
 const outputContents=outputWin.webContents
 outputWin.setMenuBarVisibility(false)
 outputWin.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 outputWin.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith(host+'/'))e.preventDefault()})
 outputWin.on('page-title-updated',event=>{event.preventDefault();outputWin?.setTitle('星镜 · 直播画面')})
 outputWin.on('ready-to-show',()=>showOutputInactive())
 outputWin.on('minimize',()=>setImmediate(()=>{if(hasOutput()){outputWin.restore();showOutputInactive()}}))
 outputWin.on('hide',()=>setImmediate(()=>{if(!quitting&&hasOutput())showOutputInactive()}))
 outputWin.on('close',event=>{
  if(!quitting&&!closingOutput){
   event.preventDefault()
   showOutputInactive()
  }
 })
 outputWin.on('closed',()=>{
  if(visualizer)visualizer.removeOutput(outputContents)
  outputWin=null
  closingOutput=false
  if(visualizer&&(!win||win.isDestroyed()||!win.isVisible()||win.isMinimized()))visualizer.stop()
  notifyCaptureState()
  if(visualizer)visualizer.refresh()
 })
 outputWin.webContents.on('did-finish-load',()=>{
  if(hasOutput()&&visualizer)visualizer.addOutput(outputWin.webContents)
 })
 outputWin.loadURL(capturePageUrl())
 return outputWin
}

function showOutputInactive(){
 if(!hasOutput())return
 if(outputWin.isMinimized())outputWin.restore()
 outputWin.showInactive()
}

function toggleOutputWindow(){
 if(hasOutput()){
  closingOutput=true
  const old=outputWin
  if(visualizer)visualizer.removeOutput(old.webContents)
  outputWin=null
  old.destroy()
 }else{
  createOutputWindow()
 }
 installMenu()
 notifyCaptureState()
 if(visualizer)visualizer.refresh()
}

function setCaptureBackground(mode){
 captureBackground=mode==='transparent'?'transparent':'chroma'
 saveCaptureBackground()
 if(hasOutput())outputWin.loadURL(capturePageUrl())
 installMenu()
 notifyCaptureState()
}

function notifyCaptureState(){
 if(win&&!win.isDestroyed())win.webContents.send('capture-window-state',captureState())
}

function showMainWindow(){
 if(!win||win.isDestroyed())return
 if(win.isMinimized())win.restore()
 win.show();win.focus()
}

function hideMainWindow(){
 if(win&&!win.isDestroyed())win.hide()
}

function minimizeMainWindow(){
 if(win&&!win.isDestroyed()&&win.isVisible())win.minimize()
}

function installMenu(){
 const outputLabel=hasOutput()?'关闭直播捕获窗':'打开直播捕获窗'
 const backgroundLabel='捕获背景：'+(captureBackground==='chroma'?'绿幕':'透明')
 const toggleBackground=()=>setCaptureBackground(captureBackground==='chroma'?'transparent':'chroma')
 const toggleFullScreen=()=>{if(win&&!win.isDestroyed())win.setFullScreen(!win.isFullScreen())}
 if(isMac){
  Menu.setApplicationMenu(Menu.buildFromTemplate([
   {label:'星镜',submenu:[
    {label:'复制 OBS 透明链接',accelerator:'Command+O',click:()=>clipboard.writeText(host+'/?obs')},
    {type:'separator'},
    {label:outputLabel,accelerator:'Command+Shift+B',click:()=>toggleOutputWindow()},
    {label:backgroundLabel,click:toggleBackground},
    {label:'隐藏控制台',accelerator:'Command+H',click:()=>hideMainWindow()},
    {type:'separator'},
    {label:'退出星镜',accelerator:'Command+Q',click:()=>app.quit()}
   ]},
   {label:'编辑',submenu:[{role:'undo',label:'撤销'},{role:'cut',label:'剪切'},{role:'copy',label:'复制'},{role:'paste',label:'粘贴'},{role:'selectAll',label:'全选'}]},
   {label:'窗口',submenu:[
    {label:'显示控制台',click:()=>showMainWindow()},
    {label:'最小化控制台',accelerator:'Command+M',click:()=>minimizeMainWindow()},
    {label:'隐藏控制台',accelerator:'Command+W',click:()=>hideMainWindow()},
    {type:'separator'},
    {label:'全屏控制台',accelerator:'Control+Command+F',click:toggleFullScreen}
   ]}
  ]))
 }else{
  Menu.setApplicationMenu(Menu.buildFromTemplate([
   {label:'星镜',submenu:[
    {label:'复制 OBS 透明链接',accelerator:'Ctrl+O',click:()=>clipboard.writeText(host+'/?obs')},
    {type:'separator'},
    {label:outputLabel,accelerator:'Ctrl+Shift+B',click:()=>toggleOutputWindow()},
    {label:backgroundLabel,click:toggleBackground},
    {type:'separator'},
    {label:'退出星镜',accelerator:'Ctrl+Q',click:()=>app.quit()}
   ]},
   {label:'编辑',submenu:[{role:'undo',label:'撤销'},{role:'cut',label:'剪切'},{role:'copy',label:'复制'},{role:'paste',label:'粘贴'},{role:'selectAll',label:'全选'}]},
   {label:'窗口',submenu:[
    {label:'显示控制台',click:()=>showMainWindow()},
    {label:'最小化控制台',accelerator:'Ctrl+M',click:()=>minimizeMainWindow()},
    {label:'隐藏控制台',accelerator:'Ctrl+W',click:()=>hideMainWindow()},
    {type:'separator'},
    {label:'全屏控制台',accelerator:'F11',click:toggleFullScreen}
   ]}
  ]))
 }
 if(isWindows&&win&&!win.isDestroyed())win.setMenuBarVisibility(false)
}
