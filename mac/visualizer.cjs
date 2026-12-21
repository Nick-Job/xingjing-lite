const {dialog,app,Tray,nativeImage,Menu,powerMonitor,screen,shell}=require('electron')
const path=require('path')
const isMac=process.platform==='darwin',isWindows=process.platform==='win32'
module.exports=(win,hooks={})=>{
 const view=win.webContents
 const outputs=new Set()
 let keys=false,pointer=false
 let hookStarted=false,hookListeners=false,uiohook=null,nativeHook=null
 let heldKeys=new Set(),pointerButtons=0,pointerLast='',pointerTimer=null
 const tray=new Tray(isWindows?nativeImage.createFromPath(path.join(__dirname,'tray.png')):nativeImage.createEmpty())
 function display(){
 if(tray.isDestroyed())return
  const status='✦ 星镜'+(keys?' 键盘':'')+(pointer?' 鼠标':'')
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
 function sendAll(name,arg){
  send(name,arg)
  for(const output of outputs){
   if(!output.isDestroyed())output.send(name,arg)
  }
 }
 function broadcastKeys(list){sendAll('global-keys',list)}
 function broadcastPointer(frame){sendAll('pointer-frame',frame)}
 let asking=false
 let loaded=false
 let quitting=false
 function clearPointer(){
  if(pointerTimer){clearTimeout(pointerTimer);pointerTimer=null}
  pointerButtons=0;pointerLast=''
 }
 function stopHook(){
  if(!hookStarted)return false
  hookStarted=false
  if(isWindows){try{uiohook?.uIOhook.stop()}catch{}}
  else{try{nativeHook?.stop()}catch{}}
  clearPointer();heldKeys.clear()
  return true
 }
 function stop(){
  const wasRunning=stopHook()
  keys=false;pointer=false
  if(wasRunning){sendAll('stopped');sendAll('pointer-off');broadcastKeys([])}
  display()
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
 if(isWindows||isMac){
  win.on('focus',()=>{if(hookStarted){heldKeys.clear();pointerButtons=0;pointerLast='';broadcastKeys([])}})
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
   const result=await dialog.showMessageBox(win,{type:'warning',message:code===2?'星镜需要输入监控权限':'全局联动未能启动或已中断',detail:'在系统设置 → 隐私与安全性 → 输入监控中允许「星镜」。授权后退出并重新打开星镜即可，之后不需要重复授权。',buttons:['取消','打开输入监控'],cancelId:0})
   if(result.response===1)await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent')
  }finally{asking=false}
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
  pointerLast=signature;broadcastPointer(frame)
 }
 function queuePointer(){
  if(!hookStarted||win.isFocused()||pointerTimer)return
  pointerTimer=setTimeout(()=>{pointerTimer=null;sendPointer()},16)
 }
 function emitKeys(force=false){
  if(!hookStarted||(!force&&win.isFocused()))return
  broadcastKeys([...heldKeys].sort())
 }
 function buttonBit(button){return button===1?1:button===2?2:button===3?4:0}
 function handleNative(message){
  if(message==='READY'){display();return}
  if(!hookStarted)return
  if(message==='R'){
   heldKeys.clear();pointerButtons=0;pointerLast=''
   broadcastKeys([]);sendPointer(true)
   return
  }
  const type=message.charAt(0)
  if(type==='E'){
   const code=Number(message.slice(2))||3
   hookStarted=false;keys=false;pointer=false
   try{nativeHook?.stop()}catch{}
   display();failure(code)
   return
  }
  if(type==='K'){
   const [,code,state]=message.split(',')
   if(!code||(state!=='1'&&state!=='0'))return
   const down=state==='1'
   if(down){
    if(heldKeys.has(code))return
    heldKeys.add(code)
   }else if(!heldKeys.delete(code))return
   emitKeys()
   return
  }
  if(type==='B'){
   const [,value,state]=message.split(','),bit=buttonBit(Number(value))
   if(!bit)return
   if(state==='1')pointerButtons|=bit
   else pointerButtons&=~bit
   sendPointer(true)
   return
  }
  if(type==='M')queuePointer()
 }
 function startMac(){
  if(quitting||hookStarted)return Promise.resolve(true)
  if(!nativeHook){
   try{nativeHook=require('./native-hook.node')}catch{failure(3);return Promise.resolve(false)}
  }
  if(!nativeHook.checkPermission()&&!nativeHook.requestPermission()){
   failure(2);return Promise.resolve(false)
  }
  try{
   hookStarted=true;keys=true;pointer=true
   if(!nativeHook.start(handleNative))throw new Error('native hook did not start')
   display();sendPointer(true)
   return Promise.resolve(true)
  }catch{
   hookStarted=false;keys=false;pointer=false;display();failure(3)
   return Promise.resolve(false)
  }
 }
 function startWindows(){
  if(quitting||hookStarted)return Promise.resolve(true)
  if(!uiohook){
   try{uiohook=require('uiohook-napi')}catch{failure(3);return Promise.resolve(false)}
  }
  if(!hookListeners){
   const aliases={Ctrl:'ControlLeft',CtrlRight:'ControlRight',Shift:'ShiftLeft',ShiftRight:'ShiftRight',Alt:'AltLeft',AltRight:'AltRight',Meta:'MetaLeft',MetaRight:'MetaRight'}
   const domCode=name=>/^[A-Z]$/.test(name)?'Key'+name:/^\d$/.test(name)?'Digit'+name:aliases[name]||name
   const codeByKeycode=new Map(Object.entries(uiohook.UiohookKey).map(([name,code])=>[code,domCode(name)]))
   uiohook.uIOhook.on('keydown',event=>{
    if(!hookStarted)return
    const code=codeByKeycode.get(event.keycode)
    if(!code||heldKeys.has(code))return
    heldKeys.add(code);emitKeys()
   })
   uiohook.uIOhook.on('keyup',event=>{
    if(!hookStarted)return
    const code=codeByKeycode.get(event.keycode)
    if(!code||!heldKeys.delete(code))return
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
   hookStarted=false;keys=false;pointer=false;display();failure(3)
   return Promise.resolve(false)
  }
 }
 function autoStart(){
  if(quitting)return
  if(!loaded||!(win.isVisible()||hooks.keepLive?.()))return
  if(isWindows)startWindows()
  else if(isMac)startMac()
 }
 return {
  addOutput(output){if(output&&!output.isDestroyed())outputs.add(output);display()},
  removeOutput(output){outputs.delete(output);display()},
  refresh:display,
  stop
 }
}
