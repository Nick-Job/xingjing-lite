const {ipcRenderer:ipc}=require('electron')
const isMac=process.platform==='darwin',isWindows=process.platform==='win32'
if(location.origin==='http://127.0.0.1:5218'&&!location.search){
 window.addEventListener('DOMContentLoaded',()=>{
  const $=s=>document.querySelector(s)
  const chromeStyle=document.createElement('style')
  chromeStyle.textContent=`
   header{-webkit-app-region:drag;user-select:none}
   header button{-webkit-app-region:no-drag}
   ${isMac?'header .logo{margin-left:max(0px,108px - (100vw - min(1220px,93vw))/2)}':''}
   ${isMac?'body.clean::before{content:"";position:fixed;inset:0 65px auto 0;height:24px;z-index:100;-webkit-app-region:drag}':''}
   ${isWindows?'header{padding-right:140px}body.clean::before{content:"";position:fixed;inset:0 190px auto 0;height:40px;z-index:100;-webkit-app-region:drag}body.clean #clean{right:150px;top:10px}':''}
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
  const sceneLabel=$('#scene small')
  if(sceneLabel)sceneLabel.textContent=isWindows?'Windows · 63 键':'Mac · 63 键'
  $('#padOptions small').textContent='星镜窗口 · 63 键'
  btn.remove()
  info.textContent='全局键盘 63 键与全局鼠标已自动联动；输入隐私内容前请退出星镜。'
  const obs=$('#obs'),pair=document.createElement('div'),capture=document.createElement('button'),captureBg=document.createElement('button'),note=document.createElement('p')
  const captureStyle=document.createElement('style')
  captureStyle.textContent='#captureWindow{width:auto;flex:1;white-space:nowrap}#captureBackground{width:auto;white-space:nowrap}'
  document.head.append(captureStyle)
  pair.className='pair';capture.id='captureWindow';capture.textContent='打开直播捕获窗'
  captureBg.id='captureBackground';captureBg.className='mini';captureBg.textContent='捕获背景：绿幕'
  pair.append(capture,captureBg);obs.after(pair)
  note.textContent='直播助手捕获「星镜 · 直播画面」。控制台可以最小化或隐藏，捕获窗会保持直播输出。'
  note.style.marginTop='8px';pair.after(note)
  function renderCapture(state){
   capture.textContent=state.open?'关闭直播捕获窗':'打开直播捕获窗'
   captureBg.textContent='捕获背景：'+(state.background==='transparent'?'透明':'绿幕')
   captureBg.disabled=!state.open
  }
  ipc.invoke('capture-window-state').then(renderCapture).catch(()=>{})
  ipc.on('capture-window-state',(_,state)=>renderCapture(state))
  capture.addEventListener('click',async()=>{capture.disabled=true;try{renderCapture(await ipc.invoke('capture-window'))}finally{capture.disabled=false}})
  captureBg.addEventListener('click',async()=>{captureBg.disabled=true;try{const next=captureBg.textContent.endsWith('绿幕')?'transparent':'chroma';renderCapture(await ipc.invoke('capture-window-background',next))}finally{captureBg.disabled=false}})
 })
}
if(location.origin==='http://127.0.0.1:5218'&&!location.search)window.addEventListener('DOMContentLoaded',()=>{
 let active=false,lastPoint
 function point(a,b,k){
  active=true
  window.dispatchEvent(new PointerEvent('pointermove',{clientX:a*innerWidth/1000,clientY:b*innerHeight/1000,buttons:k}))
 }
 ipc.on('pointer-frame',(_,data)=>{lastPoint=data;point(...data)})
 window.addEventListener('blur',()=>{if(active&&lastPoint)point(...lastPoint)})
 ipc.on('pointer-off',()=>{if(active){point(500,500,0);active=false}})
 ipc.on('global-keys',(_,keys)=>{window.dispatchEvent(new CustomEvent('xingjing-global-keys',{detail:Array.isArray(keys)?keys:[]}))})
})
const outputView=location.origin==='http://127.0.0.1:5218'&&new URLSearchParams(location.search).has('obs')
if(location.origin==='http://127.0.0.1:5218'&&(!location.search||outputView))window.addEventListener('DOMContentLoaded',()=>{
 if(outputView){
  const style=document.createElement('style')
  const chroma=new URLSearchParams(location.search).get('chroma')==='1'
  style.textContent='html,body,.stream #stage{-webkit-app-region:drag}'
   +(chroma?'.stream,.stream #stage{background:#00ff00!important}':'')
  document.head.append(style)
 }
 const stage=document.querySelector('#stage')
 const layer=document.createElement('canvas')
 layer.style.pointerEvents='none';layer.hidden=true
 stage.querySelectorAll('canvas')[1]?.after(layer)
 if(!layer.parentNode)stage.append(layer)
 let frame,seq=0,expire
 function draw(){
  if(!frame)return
  const main=stage.querySelector('canvas')
  const w=layer.width=main.width,h=layer.height=main.height
  const zoom=Math.max(.6,Math.min(1.6,Number(stage.dataset.sceneZoom)||1)),k=Math.min(w/1120,h/1032)*zoom
  layer.getContext('2d').drawImage(frame,w/2-560*k,h/2-20*k,1120*k,480*k)
 }
 new ResizeObserver(draw).observe(stage)
 new MutationObserver(draw).observe(stage,{attributes:true,attributeFilter:['data-scene-zoom']})
 window.addEventListener('focus',()=>{if(outputView)return;seq++;clearTimeout(expire);frame=null;layer.hidden=true})
 ipc.on('overlay',async(_,png)=>{
  clearTimeout(expire)
  if(outputView){
   const latest=++seq
   if(!png){frame=null;layer.hidden=true;return}
   const img=new Image();img.src='data:image/png;base64,'+png;await img.decode()
   if(latest!==seq)return
   frame=img;draw();layer.hidden=false
   return
  }
  if(!png&&!document.hasFocus()){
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
 if(scene&&scene.getAttribute('aria-pressed')!=='true')scene.click()
})
