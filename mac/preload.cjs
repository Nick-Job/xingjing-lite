const {ipcRenderer:ipc}=require('electron')
if(location.origin==='http://127.0.0.1:5218'&&!location.search){
 window.addEventListener('DOMContentLoaded',()=>{
  const $=s=>document.querySelector(s)
  const chromeStyle=document.createElement('style')
  chromeStyle.textContent=`
   header{-webkit-app-region:drag;user-select:none}
   header button{-webkit-app-region:no-drag}
   header .logo{margin-left:max(0px,108px - (100vw - min(1220px,93vw))/2)}
   body.clean::before{content:"";position:fixed;inset:0 65px auto 0;height:24px;z-index:100;-webkit-app-region:drag}
  `
  document.head.append(chromeStyle)
  const syncChrome=()=>ipc.send('studio-clean',document.body.classList.contains('clean'))
  new MutationObserver(syncChrome).observe(document.body,{attributes:true,attributeFilter:['class']})
  syncChrome()
  const update=async()=>{
   const statuses=await ipc.invoke('media-status')
   for(const [id,type] of [['cam','camera'],['mic','microphone']]){
    const text={granted:'已授权',denied:'去设置',restricted:'受限','not-determined':'点击授权'}[statuses[type]]||'检查权限'
    $('#'+id+' small').textContent=text
   }
  }
  for(const [id,type] of [['cam','camera'],['mic','microphone']]){
   const el=$('#'+id),label=document.createElement('small')
   el.insertBefore(label,el.querySelector('i'))
   let pending=false,bypass=false
   el.addEventListener('click',async e=>{
    if(bypass||el.getAttribute('aria-pressed')==='true')return
    e.stopImmediatePropagation()
    if(pending)return
    pending=true;label.textContent='等待授权'
    try{
     if(await ipc.invoke('allow-media',type)){
      bypass=true;el.click();bypass=false
     }
    }finally{pending=false;update()}
   },true)
  }
  update();window.addEventListener('focus',update)
  const cam=$('#cam')
  let waiting
  new MutationObserver(()=>{
   clearTimeout(waiting)
   if(cam.getAttribute('aria-pressed')!=='true')return
   waiting=setTimeout(()=>{
    if(cam.getAttribute('aria-pressed')==='true'&&!$('video').srcObject){
     cam.click()
     const alert=document.createElement('p')
     alert.id='camError';alert.setAttribute('role','alert')
     alert.textContent='摄像头 15 秒内没有返回视频流。请重新连接设备，再点摄像头面捕。'
     cam.after(alert)
    }
   },15000)
  }).observe(cam,{attributes:true,attributeFilter:['aria-pressed']})
  cam.addEventListener('click',()=>document.getElementById('camError')?.remove(),true)
  const btn=$('#typing'),info=$('#typingInfo')
  btn.firstChild.textContent='全局键盘联动 '
  btn.querySelector('small').textContent='A–Z'
  $('#padOptions small').textContent='星镜窗口 · 63 键'
  let active=false
  function status(on){
   active=on;btn.setAttribute('aria-pressed',String(on))
   info.textContent=on?'已授权 · 正在展示其他窗口的字母键（OBS 用窗口采集）。输入隐私内容前请关闭。':'开启后跨应用显示 A–Z，松开消失。'
  }
  status(false)
  btn.addEventListener('click',async e=>{
   e.stopImmediatePropagation();btn.blur()
   btn.disabled=true;try{status(await ipc.invoke('visualizer',!active))}finally{btn.disabled=false}
  },true)
  ipc.on('stopped',()=>status(false))
  new MutationObserver(()=>{if($('#padOptions').hidden)ipc.invoke('visualizer',false)}).observe($('#padOptions'),{attributes:true,attributeFilter:['hidden']})
 })
}
if(location.origin==='http://127.0.0.1:5218'&&!location.search)window.addEventListener('DOMContentLoaded',()=>{
 const button=document.createElement('button')
 button.id='mouseGlobal';button.className='toggle';button.innerHTML='全局鼠标联动 <small>移动与点击</small><i></i>'
 const options=document.getElementById('padOptions')
 options.append(button)
 const set=v=>{button.setAttribute('aria-pressed',String(v));button.querySelector('small').textContent=v?'已授权 · 联动中':'移动与点击'}
 set(false)
 button.onclick=async()=>{button.disabled=true;try{set(await ipc.invoke('pointer-mode',button.getAttribute('aria-pressed')!=='true'))}finally{button.disabled=false}}
 let active=false,lastPoint
 function point(a,b,k){
  active=true
  window.dispatchEvent(new PointerEvent('pointermove',{clientX:a*innerWidth/1000,clientY:b*innerHeight/1000,buttons:k}))
 }
 ipc.on('pointer-frame',(_,data)=>{lastPoint=data;point(...data)})
 window.addEventListener('blur',()=>{if(active&&lastPoint)point(...lastPoint)})
 ipc.on('pointer-off',()=>{set(false);if(active){point(500,500,0);active=false}})
 new MutationObserver(()=>{if(options.hidden)ipc.invoke('pointer-mode',false)}).observe(options,{attributes:true,attributeFilter:['hidden']})
})
if(location.origin==='http://127.0.0.1:5218'&&!location.search)window.addEventListener('DOMContentLoaded',()=>{
 const stage=document.querySelector('#stage')
 const layer=document.createElement('canvas')
 layer.style.pointerEvents='none';layer.hidden=true
 stage.querySelectorAll('canvas')[1]?.after(layer)
 if(!layer.parentNode)stage.append(layer)
 let frame,seq=0,expire
 function draw(){
  if(!frame)return
  const main=stage.querySelector('canvas')
  const w=layer.width=main.width,h=layer.height=main.height,k=Math.min(w/1120,h/1032)
  layer.getContext('2d').drawImage(frame,w/2-560*k,h/2-20*k,1120*k,480*k)
 }
 new ResizeObserver(draw).observe(stage)
 window.addEventListener('focus',()=>{seq++;clearTimeout(expire);frame=null;layer.hidden=true})
 ipc.on('overlay',async(_,png)=>{
  clearTimeout(expire)
  if(!png&&!document.hasFocus()&&document.querySelector('#typing').getAttribute('aria-pressed')==='true'){
   expire=setTimeout(()=>{seq++;frame=null;layer.hidden=true},100)
   return
  }
  const latest=++seq
  if(!png||document.hasFocus()||document.querySelector('#padOptions').hidden){
   frame=null;layer.hidden=true;return
  }
  const img=new Image();img.src='data:image/png;base64,'+png;await img.decode()
  if(latest!==seq)return
  frame=img;draw();layer.hidden=false
 })
})

window.addEventListener('DOMContentLoaded',()=>{
 const scene=document.querySelector('#scene')
 ipc.on('toggle-input',(_,kind)=>{
  if(scene.getAttribute('aria-pressed')!=='true')scene.click()
  const button=document.querySelector(kind==='mouse'?'#mouseGlobal':'#typing')
  if(button.getAttribute('aria-pressed')!=='true')button.click()
 })
 if(scene&&scene.getAttribute('aria-pressed')!=='true')scene.click()
})
