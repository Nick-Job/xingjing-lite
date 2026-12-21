// Compact desktop layout, viewed from across the desk.
const windowsLayout=/Windows/i.test(navigator.platform||navigator.userAgent)
const keys=[]
function row(y,x,layout){
 for(const token of layout.split(' ')){
  const [id,label,w]=token.split(':'),width=Number(w)||1
  if(id!=='_'){
   const code=/^[A-Z]$/.test(id)?'Key'+id:/^\d$/.test(id)?'Digit'+id:id
   keys.push({code,label:label||id,x:x+width/2,y,width})
  }
  x+=width
 }
}
row(0,0,'Escape:esc 1 2 3 4 5 6 7 8 9 0 Minus:- Equal:= Backspace:⌫:2')
row(1,0,'Tab:⇥:1.5 Q W E R T Y U I O P BracketLeft:[ BracketRight:] Backslash:\\:1.5')
row(2,0,"CapsLock:⇪:1.75 A S D F G H J K L Semicolon:; Quote:ʼ Enter:↩:2.25")
row(3,0,'ShiftLeft:⇧:2.25 Z X C V B N M Comma:, Period:. Slash:/ ShiftRight:⇧:1.75 ArrowUp:↑')
row(4,0,`ControlLeft:${windowsLayout?'Ctrl':'⌃'}:1.25 AltLeft:${windowsLayout?'Alt':'⌥'}:1.25 MetaLeft:${windowsLayout?'Win':'⌘'}:1.5 Space:Space:5.5 MetaRight:${windowsLayout?'Win':'⌘'}:1.5 AltRight:${windowsLayout?'Alt':'⌥'} ArrowLeft:← ArrowDown:↓ ArrowRight:→`)
const byCode=new Map(keys.map((key,i)=>[key.code,i]))
const mist='#b4c6e5',ink='#35405c',white='#fffdf8'
function round(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
// Centered camera. Only distance from the viewer changes apparent scale.
const pitch=53,rowPitch=43,cx=632,cy=876,tilt=.68,depth=.00069
function project(x,y){
 const h=(y-cy)*tilt,k=1/(1-depth*h)
 return {x:cx+(x-cx)*k,y:cy+h*k,k}
}
function deskPoint(x,y){
 const k=1+depth*(y-cy)
 return {x:cx+(x-cx)/k,y:cy+(y-cy)/(k*tilt)}
}
function place(c,x,y){
 const p=project(x,y)
 c.transform(p.k,0,p.k*tilt*depth*(p.x-cx),p.k*p.k*tilt,p.x,p.y)
}
function surface(c,x,y,w,h,r,fill,lip=0){
 c.beginPath()
 for(const [u,v,start] of [[x+w-r,y+r,-1],[x+w-r,y+h-r,0],[x+r,y+h-r,1],[x+r,y+r,2]]){
  for(let i=0;i<=10;i++){
   const a=(start+i/10)*Math.PI/2,p=project(u+r*Math.cos(a),v+r*Math.sin(a))
   c.lineTo(p.x,p.y+lip)
  }
 }
 c.closePath();c.fillStyle=fill;c.fill()
}
function center(key){
 return {x:cx+(7.5-key.x)*pitch,y:cy+(2-key.y)*rowPitch,w:pitch*key.width-5}
}
function cap(c,key,down){
 const {x,y,w}=center(key)
 const accent=key.code==='Escape'||key.code==='Enter'
 const modifier=key.code.startsWith('Meta')||key.code.startsWith('Alt')
 const fill=down?'#ffd384':accent?'#f3b19b':modifier?mist:key.width>1||key.code.startsWith('Arrow')?'#e0e5ed':white
 c.save();place(c,x,y)
 round(c,-w/2,-19,w,39,7,down?ink:'#99a4b6')
 round(c,-w/2,-19,w,36,7,fill)
 c.rotate(Math.PI);c.scale(1,1.33)
 c.fillStyle='#30384b';c.textAlign='center';c.textBaseline='middle'
 c.font='600 '+(key.label.length>2?14:18)+'px -apple-system, system-ui, sans-serif'
 c.fillText(key.code==='Space'?'✦':key.label,0,.5,w-5)
 c.restore()
}
function base(c){
 const w=15*pitch+30,h=5*rowPitch+28,l=cx-w/2,t=cy-h/2
 surface(c,l,t,w,h,22,'#56647d',7)
 surface(c,l,t,w,h,22,'#56647d')
 surface(c,l+2,t+3,w-4,h-6,20,'#f4f4f1')
 surface(c,l+9,t+11,w-18,h-22,15,'#b3bdcc')
 for(const key of keys)cap(c,key,false)
}
// The front of the mouse points toward the viewer, like the keyboard.
const shell=new Path2D('M0 -98 C-39 -98 -55 -73 -54 -39 C-53 -17 -49 1 -50 20 L-52 68 Q-53 88 -34 92 Q0 99 34 92 Q53 88 52 68 L50 20 C49 1 53 -17 54 -39 C55 -73 39 -98 0 -98Z')
const buttonFace=new Path2D('M2 2 Q23 1 46 -9 L49 69 Q49 86 33 89 Q18 92 2 92Z')
function mouse(c,x,y,b){
 const pos=project(116+x*29,876+y*62)
 c.save();c.translate(pos.x,pos.y);c.rotate(-.06*x)
 c.scale(pos.k,pos.k*.82)
 c.save();c.translate(0,5);c.fillStyle='#56647d';c.fill(shell);c.restore()
 c.fillStyle='#d5dbe4';c.fill(shell)
 c.lineWidth=1.6;c.strokeStyle='#56647d';c.stroke(shell)
 c.save();c.scale(.94,.98);c.fillStyle=white;c.fill(shell);c.restore()
 for(const side of [1,-1]){
  c.save();c.scale(side,1)
  c.fillStyle=b&(side===1?1:2)?'#ffd384':"#e0e5ed"
  c.fill(buttonFace);c.strokeStyle='#8994a7';c.stroke(buttonFace)
  c.restore()
 }
 for(const h of [-20,6]){
  round(c,48,h,5,22,2,'#56647d')
  round(c,49,h+1,3,18,1,'#b4c6e5')
 }
 round(c,-11,15,22,51,10,'#35405c')
 round(c,-7.5,19,15,41,7,b&4?mist:'#faf8f2')
 for(let i=24;i<59;i+=5)round(c,-6,i,12,2,1,'#adb7cb')
 c.save();c.translate(0,-53);c.rotate(Math.PI)
 c.strokeStyle='#536892';c.lineWidth=6
 c.beginPath();c.arc(0,0,13,0,Math.PI*1.5);c.stroke()
 c.fillStyle='#536892';c.fillRect(0,-3,16,6)
 c.restore();c.restore()
}
function bubble(c,key,progress,opacity,places){
 const point=center(key),pos=project(point.x,point.y),w=Math.max(69,25+key.label.length*15)
 const x=Math.max(w/2+5,Math.min(1115-w/2,pos.x))
 let y=pos.y-82
 for(const other of places)if(Math.abs(other.x-x)<(w+other.w)/2+4&&Math.abs(other.y-y)<74)y=other.y-76
 while(places.some(p=>Math.abs(p.x-x)<(w+p.w)/2+4&&Math.abs(p.y-y)<74))y-=76
 places.push({x,y,w})
 c.save();c.globalAlpha=opacity;c.translate(x,y+32*(1-progress));c.scale(progress,progress)
 round(c,-w/2,-34,w,73,15,ink)
 round(c,-w/2+4,-30,w-8,64,12,mist)
 round(c,-w/2+4,-30,w-8,58,12,white)
 c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center'
 c.font='bold '+(key.label.length>1?25:36)+'px system-ui'
 c.fillText(key.label,0,-1,w-13);c.restore()
}
export function keyboardScene(output,ui){
 const $=s=>document.querySelector(s),toggle=$('#scene'),floating=$('#floatKey')
 const sceneZoom=()=>Math.max(.6,Math.min(1.6,Number(ui.sceneZoom?.())||1)),padScale=()=>Math.max(.5,Math.min(1.5,Number(ui.padScale?.())||1))
 const layer=document.createElement('canvas'),cache=document.createElement('canvas'),c=layer.getContext('2d')
 layer.style.pointerEvents='none';layer.hidden=true;$('canvas').after(layer)
 let activitySocket,pulseAt=-Infinity
 const typing=$('#typing'),info=$('#typingInfo')
 function stopActivity(){
  const old=activitySocket;activitySocket=null;old?.close()
  pulseAt=-Infinity;typing.setAttribute('aria-pressed','false')
  info.textContent='其他窗口打字时浮起 •••，不读取具体键位。'
 }
 let explicitlyHidden=false
 let enabled=false,show=true,buttons=0,x=0,y=0,click=0,until=0,previous='',state
 const held=new Map(),touches=new Map(),animation=new Map(),globalKeys=new Set()
 addEventListener('xingjing-global-keys',e=>{
  globalKeys.clear()
  for(const value of Array.isArray(e.detail)?e.detail:[]){
   const code=String(value)
   const id=byCode.get(/^[A-Z]$/i.test(code)?'Key'+code.toUpperCase():code)
   if(id!==undefined)globalKeys.add(id)
  }
  previous=''
 })
 function reset(){held.clear();touches.clear();animation.clear();buttons=0;until=0;previous=''}
 function choose(value){
  explicitlyHidden=!value;enabled=value;if(!value)globalKeys.clear();reset()
  $('#stage').classList.toggle('withKeys',enabled)
  toggle.setAttribute('aria-pressed',enabled);$('#padOptions').hidden=!enabled
  $('footer span').textContent=enabled?'键鼠展示中　　点击右上角全屏　　Esc　退出全屏':'1–8　表情　　 F　全屏　　 C　校准　　 Esc　退出全屏'
  $('#full').title=enabled?'全屏预览':'全屏预览 (F)'
 }
 if(!output){
  typing.onclick=()=>{
   if(activitySocket)return stopActivity()
   const ws=activitySocket=new WebSocket('ws://'+location.host+'/typing')
   info.textContent='正在连接本机…'
   ws.onmessage=e=>{
    if(activitySocket!==ws)return
    if(e.data==='ready'){
     typing.setAttribute('aria-pressed','true')
     info.textContent='已开启 · 其他窗口仅显示 •••，不读取键位。'
    }else if(e.data==='pulse'&&!document.hasFocus())pulseAt=performance.now()
   }
   ws.onclose=()=>{if(activitySocket===ws){stopActivity();info.textContent='无法连接，请重启新版星镜。'}}
  }
  addEventListener('pagehide',stopActivity)
  addEventListener('focus',()=>{pulseAt=-Infinity})
  toggle.onclick=()=>{choose(!enabled);toggle.blur()}
  floating.onclick=()=>{show=!show;floating.setAttribute('aria-pressed',show);floating.blur()}
  addEventListener('keydown',e=>{
   const id=byCode.get(e.code)
   if(!enabled||id===undefined||e.repeat||e.target.closest('input,textarea,select,[contenteditable]'))return
   if(!e.metaKey&&!e.ctrlKey&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.code)&&!e.target.matches('button:focus-visible'))e.preventDefault()
   held.set(id,Infinity)
  })
  addEventListener('keyup',e=>{
   const id=byCode.get(e.code)
   if(held.has(id))held.set(id,performance.now()+60)
   if(e.code.startsWith('Meta'))held.clear()
  })
  addEventListener('blur',reset)
  const stage=$('#stage')
  stage.addEventListener('pointerdown',e=>{
   if(!enabled||e.button||stage.classList.contains('edit')||e.target.localName!=='canvas')return
   const zoom=sceneZoom()*padScale()
   const r=layer.getBoundingClientRect(),k=Math.min(r.width/1120,r.height/1032)*zoom
   const {x:u,y:v}=deskPoint((e.clientX-r.left-r.width/2)/k+560,(e.clientY-r.top-r.height/2)/k+500)
   const id=keys.findIndex(key=>{
    const {x,y,w}=center(key)
    return Math.abs(u-x)<=w/2+1&&Math.abs(v-y)<rowPitch/2
   })
   if(id<0)return
   stage.setPointerCapture(e.pointerId);touches.set(e.pointerId,id)
   e.stopPropagation()
  })
  for(const event of ['pointercancel','pointerup','lostpointercapture'])stage.addEventListener(event,e=>{
   const id=touches.get(e.pointerId)
   if(id===undefined)return
   touches.delete(e.pointerId)
   if(!held.has(id))held.set(id,performance.now()+85)
  })
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel'])addEventListener(name,e=>{
   if(!enabled||touches.has(e.pointerId))return
   x=Math.max(-1,Math.min(1,2*e.clientX/innerWidth-1))
   y=Math.max(-1,Math.min(1,2*e.clientY/innerHeight-1))
   if(e.buttons&&buttons!==e.buttons){click=e.buttons;until=performance.now()+110}
   buttons=e.buttons
  })
 }
 let mx=0,my=0
 function tick(now,dt,remote){
  if(!output){
   for(const [id,end] of held)if(now>end)held.delete(id)
   const t=1-Math.exp(-30*dt)
   mx+=(x-mx)*t;my+=(y-my)*t
  state=enabled?{typing:now-pulseAt<350?Math.max(0,now-pulseAt):null,x:mx,y:my,b:buttons||(now<until?click:0),keys:[...new Set([...held.keys(),...touches.values(),...globalKeys])],show}:null
  }else{
   // Keep the desk visible without a live controller. Never replay stale input.
   if(remote!==undefined)explicitlyHidden=remote===false
   const base=remote||{x:0,y:0,b:0,keys:[],show:true}
   state=explicitlyHidden?null:{...base,keys:[...new Set([...(base.keys||[]),...globalKeys])]}
  }
  ui.setScene(!!state)
  if(layer.hidden===!!state){layer.hidden=!state;animation.clear();previous=''}
  if(!state)return explicitlyHidden?false:null
  for(const id of state.keys)if(keys[id]&&(!animation.has(id)||animation.get(id).end))animation.set(id,{start:now})
  for(const [id,a] of animation){
   if(!state.keys.includes(id)&&!a.end)a.end=Math.max(a.start+150,now)
   if(now>a.end+140)animation.delete(id)
  }
  return state
 }
 function paint(now){
  if(!state)return
  const screen=$('canvas'),w=screen.width,h=screen.height
  const zoom=sceneZoom(),pad=padScale()
  const scaledK=Math.min(w/1120,h/1032)*zoom,stage=$('#stage')
  if(stage.dataset.sceneZoom!==String(zoom))stage.dataset.sceneZoom=String(zoom)
  const signature=[w,h,zoom,pad,state.x.toFixed(3),state.y.toFixed(3),state.b,state.show,state.keys.join('-')].join()
  const moving=state.typing!=null||[...animation.values()].some(a=>a.end||now-a.start<160)
  if(!moving&&signature===previous)return
  previous=moving?'':signature
  if(cache.width!==w||cache.height!==h||cache.zoom!==zoom||cache.pad!==pad||!cache.ready){
   cache.width=layer.width=w;cache.height=layer.height=h
   const b=cache.getContext('2d'),k=scaledK*pad;b.setTransform(k,0,0,k,w/2-560*k,h/2-500*k);base(b);cache.zoom=zoom;cache.pad=pad;cache.ready=true
  }
  const k=scaledK*pad
  c.resetTransform();c.clearRect(0,0,w,h);c.drawImage(cache,0,0)
  c.setTransform(k,0,0,k,w/2-560*k,h/2-500*k)
  mouse(c,state.x,state.y,state.b)
  for(const id of state.keys)if(keys[id])cap(c,keys[id],true)
  const places=[]
  if(state.show&&state.typing!=null){
   const t=state.typing
   bubble(c,{...keys[byCode.get('Space')],label:'•••'},1-.23*Math.exp(-t/45),Math.min(1,(350-t)/120),places)
  }
  if(state.show)for(const [id,a] of [...animation].slice(-8)){
   const t=Math.min(1,Math.max(0,(now-a.start)/150)),fade=a.end?Math.min(1,Math.max(0,(now-a.end)/140)):0
   bubble(c,keys[id],1-.35*(1-t)**3+.09*Math.sin(Math.PI*t)-.13*fade,1-fade,places)
  }
 }
 return {tick,paint}
}
