const {app,BrowserWindow,Menu,clipboard,session,dialog}=require('electron')
const fs=require('fs'), path=require('path')
const port='5218',host='http://127.0.0.1:'+port
let win
if(!app.requestSingleInstanceLock())app.quit()
else{
app.on('second-instance',()=>{win?.restore();win?.show()})
app.on('window-all-closed',()=>app.quit())
app.whenReady().then(()=>{
 process.env.XINGJING_PORT=port
 process.env.PATH=app.getPath('home')+'/.local/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin'
 const store=app.getPath('userData')
 fs.mkdirSync(store,{recursive:true})
 process.chdir(store)
 const server=require('./server.cjs')
 server.on('error',e=>{dialog.showErrorBox('星镜启动失败',e.message);app.quit()})
 server.once('listening',()=>{
 session.defaultSession.setPermissionRequestHandler((wc,perm,done)=>done(wc?.getURL().startsWith(host+'/')&&['media','fullscreen','clipboard-sanitized-write'].includes(perm)))
 win=new BrowserWindow({title:'星镜工作室',titleBarStyle:'hidden',trafficLightPosition:{x:20,y:27},width:1240,height:840,minWidth:700,minHeight:530,backgroundColor:'#f3f5ef',webPreferences:{preload:path.join(__dirname,"preload.cjs"),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}})
 require('electron').ipcMain.on('studio-clean',(event,clean)=>{
  if(!win.isDestroyed() && event.sender===win.webContents)win.setWindowButtonVisibility(!clean)
 })
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',(e,url)=>{if(!url.startsWith(host+'/'))e.preventDefault()})
 Menu.setApplicationMenu(Menu.buildFromTemplate([
 {label:'星镜',submenu:[{label:'复制 OBS 透明链接',accelerator:'Command+O',click:()=>clipboard.writeText(host+'/?obs')},{type:'separator'},{role:'hide',label:'隐藏星镜'},{role:'quit',label:'退出星镜'}]},
 {label:'编辑',submenu:[{role:'undo',label:'撤销'},{role:'cut',label:'剪切'},{role:'copy',label:'复制'},{role:'paste',label:'粘贴'},{role:'selectAll',label:'全选'}]},
 {label:'窗口',submenu:[{role:'reload',label:'重新加载'},{role:'togglefullscreen',label:'全屏'},{role:'minimize',label:'最小化'},{role:'close',label:'关闭'}]}]))
 app.on('activate',()=>{if(!win.isDestroyed()){win.show();win.focus()}})
 require('./media.cjs')(win,false)
 require('./visualizer.cjs')(win)
 win.loadURL(host+'/')
 })
})
}
