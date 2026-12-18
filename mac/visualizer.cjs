const {dialog,app,Tray,nativeImage,Menu,powerMonitor,screen,shell}=require('electron')
const path=require('path'),spawn=require('child_process').spawn
const isWindows=process.platform==='win32'
module.exports=(win,hooks={})=>{
 const view=win.webContents
 const outputs=new Set()
 let pointer,keys
 const tray=new Tray(isWindows?nativeImage.createFromPath(path.join(__dirname,'tray.png')):nativeImage.createEmpty())
 function display(){
  if(tray.isDestroyed())return
  const status='✦ 星镜'+(keys?' A–Z':'')+(pointer?' 鼠标':'')
  if(isWindows)tray.setToolTip(status)
  else tray.setTitle(status)
  const items=[
   {label:'显示星镜控制台',click:()=>{if(!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus()}}},
   ...(hooks.toggleOutput?[{label:hooks.outputOpen?.()?'关闭直播捕获窗':'打开直播捕获窗',click:()=>hooks.toggleOutput()}]:[]),
   {type:'separator'},{role:'quit',label:'退出星镜'}
  ]
  tray.setContextMenu(Menu.buildFromTemplate(items))
 }
 display()
 if(isWindows)tray.on('click',()=>{if(!win.isDestroyed()){if(win.isMinimized())win.restore();win.show();win.focus()}})
 function send(name,arg){if(!view.isDestroyed())view.send(name,arg)}
 function broadcastOverlay(png){
  send('overlay',png)
  for(const output of outputs){
   if(!output.isDestroyed())output.send('overlay',png)
  }
 }
 function broadcastKeys(list){
  send('global-keys',list)
  for(const output of outputs){
   if(!output.isDestroyed())output.send('global-keys',list)
  }
 }
 let generation=0, asking=false
 let loaded=false
 let quitting=false
 let hookStarted=false, hookListeners=false, uiohook=null
 let heldKeys=new Set(), pointerButtons=0, pointerLast='', pointerTimer=null
 function mouseOff(){
  if(isWindows){pointer=null;send('pointer-off');display();return}
  const p=pointer;pointer=null;p?.kill();send('pointer-off');display()
 }
 function off(){
  if(isWindows){keys=null;heldKeys.clear();send('global-keys',[]);display();return}
  const p=keys;keys=null;p?.kill();send('stopped');broadcastOverlay('');broadcastKeys([]);display()
 }
 function clearPointer(){
  if(pointerTimer){clearTimeout(pointerTimer);pointerTimer=null}
  pointerButtons=0;pointerLast=''
 }
 function stopWindows(){
  if(!hookStarted)return
  hookStarted=false
  try{uiohook?.uIOhook.stop()}catch{}
  clearPointer();heldKeys.clear()
 }
 function stop(){
  generation++
  if(isWindows){
   const wasRunning=Boolean(keys||pointer)
   stopWindows();keys=null;pointer=null;clearPointer();heldKeys.clear()
   if(wasRunning){send('stopped');send('pointer-off');send('global-keys',[]);broadcastOverlay('');broadcastKeys([])}
   display();return
  }
  mouseOff();off()
 }
 powerMonitor.on('lock-screen',stop)
 powerMonitor.on('suspend',stop)
 powerMonitor.on('unlock-screen',()=>{if(loaded&&!quitting&&(win.isVisible()||hooks.keepLive?.()))autoStart()})
 powerMonitor.on('resume',()=>{if(loaded&&!quitting&&(win.isVisible()||hooks.keepLive?.()))autoStart()})
 win.on('hide',()=>{if(!hooks.keepLive?.())stop()})
 app.on('before-quit',()=>{quitting=true;stop()})
 view.on('did-start-navigation',()=>{loaded=false;stop()})
 view.on('did-finish-load',()=>{loaded=true;autoStart()})
 win.on('show',()=>{if(loaded)autoStart()})
 view.on('render-process-gone',stop)
 win.on('closed',()=>{stop();tray.destroy();outputs.clear()})
 if(isWindows){
  win.on('focus',()=>{if(hookStarted){heldKeys.clear();pointerButtons=0;pointerLast='';send('global-keys',[])}})
  win.on('blur',()=>{if(hookStarted){emitKeys(true);sendPointer(true)}})
 }
 async function failure(code){
  if(asking||win.isDestroyed())return
  asking=true
  try{
   if(isWindows){
    await dialog.showMessageBox(win,{type:'warning',message:'全局键鼠联动未能启动或已中断',detail:'请关闭后重新打开星镜。若仍然失败，请检查安全软件是否阻止了应用。',buttons:['确定']})
    return
   }
   const result=await dialog.showMessageBox(win,{type:'warning',message:code===2?'星镜需要输入监控权限':'全局联动未能启动或已中断',detail:'在系统设置 → 隐私与安全性 → 输入监控中允许「星镜」。若有旧条目，请核对应用程序中的星镜。授权后退出并重新打开星镜，再开启联动。',buttons:['取消','打开输入监控'],cancelId:0})
   if(result.response===1)await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent')
  }finally{asking=false}
 }
 function start(mouse){
  return new Promise(resolve=>{
   const p=spawn(path.join(__dirname,'keycaps'),[mouse?'mouse':'keyboard'],{stdio:['ignore','pipe','ignore'],windowsHide:true})
   if(mouse)pointer=p;else keys=p
   const current=()=>p===(mouse?pointer:keys)
   let ready=false,pending,last=-1
   const timeout=setTimeout(()=>p.kill(),30000)
   const flush=mouse&&setInterval(()=>{if(pending&&current()){send('pointer-frame',pending);pending=null}},16)
   function end(code){
    clearInterval(flush);clearTimeout(timeout)
    if(current()){if(mouse)mouseOff();else off();failure(code)}
    resolve(false)
   }
   p.once('close',end);p.once('error',end)
   require('readline').createInterface({input:p.stdout}).on('line',line=>{
    if(!current())return
    if(line==='ready'){clearTimeout(timeout);ready=true;display();resolve(true);return}
    if(!ready)return
    if(!mouse){if(!win.isFocused())broadcastOverlay(line);return}
    const next=JSON.parse(line)
    if(next[2]!==last){last=next[2];pending=null;send('pointer-frame',next)}
    else pending=next
   })
  })
 }
 function clampPointer(value){
  return Math.max(0,Math.min(1000,Math.round(value)))
 }
 function pointerFrame(){
  const point=screen.getCursorScreenPoint(),bounds=screen.getDisplayNearestPoint(point).bounds
  return [
   clampPointer((point.x-bounds.x)*1000/Math.max(1,bounds.width)),
   clampPointer((point.y-bounds.y)*1000/Math.max(1,bounds.height)),
   pointerButtons
  ]
 }
 function sendPointer(force=false){
  if(!hookStarted||win.isFocused())return
  const frame=pointerFrame(),signature=frame.join(',')
  if(!force&&signature===pointerLast)return
  pointerLast=signature;send('pointer-frame',frame)
 }
 function queuePointer(){
  if(!hookStarted||win.isFocused()||pointerTimer)return
  pointerTimer=setTimeout(()=>{pointerTimer=null;sendPointer()},16)
 }
 function emitKeys(force=false){
  if(!hookStarted||(!force&&win.isFocused()))return
  const order='QWERTYUIOPASDFGHJKLZXCVBNM'
  send('global-keys',[...heldKeys].sort((a,b)=>order.indexOf(a)-order.indexOf(b)))
 }
 function startWindows(){
  if(quitting||hookStarted)return Promise.resolve(true)
  if(!uiohook){
   try{uiohook=require('uiohook-napi')}catch{failure(3);return Promise.resolve(false)}
  }
  if(!hookListeners){
   const letterByCode=new Map(Object.entries(uiohook.UiohookKey).filter(([name])=>/^[A-Z]$/.test(name)).map(([name,code])=>[code,name]))
   const buttonBit=button=>button===1?1:button===2?2:button===3?4:0
   uiohook.uIOhook.on('keydown',event=>{
    if(!hookStarted)return
    const letter=letterByCode.get(event.keycode)
    if(!letter||heldKeys.has(letter))return
    heldKeys.add(letter);emitKeys()
   })
   uiohook.uIOhook.on('keyup',event=>{
    if(!hookStarted)return
    const letter=letterByCode.get(event.keycode)
    if(!letter||!heldKeys.delete(letter))return
    emitKeys()
   })
   uiohook.uIOhook.on('mousedown',event=>{
    if(!hookStarted)return
    const bit=buttonBit(event.button)
    if(bit){pointerButtons|=bit;sendPointer(true)}
   })
   uiohook.uIOhook.on('mouseup',event=>{
    if(!hookStarted)return
    const bit=buttonBit(event.button)
    if(bit){pointerButtons&=~bit;sendPointer(true)}
   })
   uiohook.uIOhook.on('mousemove',()=>{if(hookStarted)queuePointer()})
   hookListeners=true
  }
  try{
   hookStarted=true;keys=true;pointer=true
   uiohook.uIOhook.start()
   display();sendPointer(true)
   return Promise.resolve(true)
  }catch{
   hookStarted=false;keys=null;pointer=null;display();failure(3)
   return Promise.resolve(false)
  }
 }
 function autoStart(){
  if(quitting)return
  if(isWindows){
   if(loaded&&(win.isVisible()||hooks.keepLive?.()))startWindows()
   return
  }
  if(!keys)start(false)
  if(!pointer)start(true)
 }
 return {
  addOutput(output){if(output&&!output.isDestroyed())outputs.add(output);display()},
  removeOutput(output){outputs.delete(output);display()},
  refresh:display,
  stop
 }
}
