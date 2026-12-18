const {ipcMain,dialog,app,Tray,nativeImage,Menu,powerMonitor}=require('electron')
const path=require('path'),spawn=require('child_process').spawn
module.exports=win=>{
 const view=win.webContents
 let pointer,keys
 const tray=new Tray(nativeImage.createEmpty())
 function display(){
  if(tray.isDestroyed())return
  tray.setTitle('✦ 星镜'+(keys?' A–Z':'')+(pointer?' 鼠标':''))
  tray.setContextMenu(Menu.buildFromTemplate([
   {label:'显示星镜',click:()=>{win.restore();win.show();win.focus()}},
   {label:'全局键盘 A–Z',type:'checkbox',checked:!!keys,click:()=>keys?off():send('toggle-input','keyboard')},
   {label:'全局鼠标',type:'checkbox',checked:!!pointer,click:()=>pointer?mouseOff():send('toggle-input','mouse')},
   {label:'停止全部联动',click:stop},
   {type:'separator'},{role:'quit',label:'退出星镜'}
  ]))
 }
 display()
 function send(name,arg){if(!view.isDestroyed())view.send(name,arg)}
 let generation=0, asking=false
 function mouseOff(){const p=pointer;pointer=null;p?.kill();send('pointer-off');display()}
 function off(){const p=keys;keys=null;p?.kill();send('stopped');send('overlay','');display()}
 function stop(){generation++;mouseOff();off()}
 powerMonitor.on('lock-screen',stop)
 powerMonitor.on('suspend',stop)
 win.on('hide',stop)
 app.on('before-quit',stop)
 view.on('did-start-navigation',stop)
 view.on('render-process-gone',stop)
 win.on('closed',()=>{stop();tray.destroy()})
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
    if(!mouse){if(!win.isFocused())send('overlay',line);return}
    const next=JSON.parse(line)
    if(next[2]!==last){last=next[2];pending=null;send('pointer-frame',next)}
    else pending=next
   })
  })
 }
 ipcMain.handle('pointer-mode',(e,on)=>{
  if(e.sender!==view)return false
  mouseOff()
  return on?start(true):false
 })
 ipcMain.handle('visualizer',async(e,on)=>{
  if(e.sender!==view)return false
  off()
  if(!on)return false
  const token=generation
  win.restore();win.show();win.focus()
  const result=await dialog.showMessageBox(win,{type:'warning',title:'星镜',message:'在星镜画面显示其他应用的 A–Z？',detail:'直播观众可能看到你输入的字母。输入密码和私人内容前，请点击菜单栏的「A–Z」停止。仅本次开启，不保存历史。',buttons:['取消','开始展示'],defaultId:0,cancelId:0})
  if(result.response!==1||view.isDestroyed())return false
  if(token!==generation||keys)return false
  return start(false)
 })
}
