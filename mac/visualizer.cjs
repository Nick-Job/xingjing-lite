const {dialog,app,Tray,nativeImage,Menu,powerMonitor}=require('electron')
const path=require('path'),spawn=require('child_process').spawn
module.exports=(win,hooks={})=>{
 const view=win.webContents
 const outputs=new Set()
 let pointer,keys
 const tray=new Tray(nativeImage.createEmpty())
 function display(){
  if(tray.isDestroyed())return
  tray.setTitle('✦ 星镜'+(keys?' A–Z':'')+(pointer?' 鼠标':''))
  const items=[
   {label:'显示星镜控制台',click:()=>{win.restore();win.show();win.focus()}},
   ...(hooks.toggleOutput?[{label:hooks.outputOpen?.()?'关闭直播捕获窗':'打开直播捕获窗',click:()=>hooks.toggleOutput()}]:[]),
   {type:'separator'},{role:'quit',label:'退出星镜'}
  ]
  tray.setContextMenu(Menu.buildFromTemplate(items))
 }
 display()
 function send(name,arg){if(!view.isDestroyed())view.send(name,arg)}
 function broadcastOverlay(png){
  send('overlay',png)
  for(const output of outputs){
   if(!output.isDestroyed())output.send('overlay',png)
  }
 }
 let generation=0, asking=false
 let loaded=false
 let quitting=false
 function mouseOff(){const p=pointer;pointer=null;p?.kill();send('pointer-off');display()}
 function off(){const p=keys;keys=null;p?.kill();send('stopped');broadcastOverlay('');display()}
 function stop(){generation++;mouseOff();off()}
 powerMonitor.on('lock-screen',stop)
 powerMonitor.on('suspend',stop)
 win.on('hide',()=>{if(!hooks.keepLive?.())stop()})
 app.on('before-quit',()=>{quitting=true;stop()})
 view.on('did-start-navigation',()=>{loaded=false;stop()})
 view.on('did-finish-load',()=>{loaded=true;autoStart()})
 win.on('show',()=>{if(loaded)autoStart()})
 view.on('render-process-gone',stop)
 win.on('closed',()=>{stop();tray.destroy();outputs.clear()})
 async function failure(code){
  if(asking||win.isDestroyed())return
  asking=true
  try{
   const result=await dialog.showMessageBox(win,{type:'warning',message:code===2?'星镜需要输入监控权限':'全局联动未能启动或已中断',detail:'在系统设置 → 隐私与安全性 → 输入监控中允许「星镜」。若有旧条目，请核对应用程序中的星镜。授权后退出并重新打开星镜，再开启联动。',buttons:['取消','打开输入监控'],cancelId:0})
   if(result.response===1)await require('electron').shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent')
  }finally{asking=false}
 }
 function start(mouse){
  return new Promise(resolve=>{
   const p=spawn(path.join(__dirname,'keycaps'),[mouse?'mouse':'keyboard'],{stdio:['ignore','pipe','ignore']})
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
 function autoStart(){
  if(quitting)return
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
