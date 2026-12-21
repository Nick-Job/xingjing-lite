import {createMeshAvatar,openAvatar,unpackAvatar,packAvatar,DEFAULT_LIGHTING,parseLighting,colorHex} from 'mesh-avatar'
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),stage=$('#stage')
function press(b,v){b.setAttribute('aria-pressed',String(!!v))}
let timer
function toast(text){const el=$('#toast');el.textContent=text;el.hidden=false;clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3100)}
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('xingjing:'+key))??fallback}catch{return fallback}}
const save=(key,value)=>localStorage.setItem('xingjing:'+key,JSON.stringify(value))
function button(parent,label,fn){let b=document.createElement('button');b.textContent=label;b.onclick=fn;$(parent).append(b);return b}
function toggle(id,on,fn){let b=$(id);press(b,on);b.onclick=()=>{on=!on;press(b,on);fn(on)}}
function slide(parent,label,obj,key,min,max,step,cb,unit='%'){
 const line=document.createElement('label'),el=document.createElement('input'),v=document.createElement('span')
 line.className='slide';el.type='range';el.min=min;el.max=max;el.step=step;el.setAttribute('aria-label',label)
 const sync=()=>{el.value=obj[key];v.textContent=(unit==='%'?Math.round(obj[key]*100):Number(obj[key].toFixed(2)))+unit}
 el.oninput=()=>{obj[key]=+el.value;sync();cb?.()};line.append(label,el,v);$(parent).append(line);sync();return sync
}
const names={neutral:'自然',smile:'微笑',shy:'害羞',surprise:'惊讶',halfLidded:'半眯',angry:'生气',sad:'难过',wink:'眨眼'}
const moves={nod:'点头',tilt:'歪头',think:'思考',giggle:'偷笑',surprise:'吓一跳',shy:'害羞',no:'摇头',wink:'眨眼',greet:'打招呼',lookAround:'环顾',glance:'侧目',sway:'摇摆',sigh:'叹气',doze:'打盹',stretch:'伸懒腰',lean:'靠近',hum:'哼歌',tap:'打拍子',readNote:'看笔记',waiting:'等待',spaceOut:'发呆'}
const clampSceneZoom=value=>Math.max(.6,Math.min(1.6,Number.isFinite(Number(value))?Number(value):1))
const PAD_SCALE_DEFAULT=.9
const clampPadScale=value=>Math.max(.5,Math.min(1.5,Number.isFinite(Number(value))?Number(value):PAD_SCALE_DEFAULT))
export function studio(output,camera,swap){
 let avatar,pkg,bytes,model='default',busy=false,tab=0,expression='neutral',overlays=[],auto=true,sway=1,manual=false,testing=false,lipTimer,latest='',activeLight=0,dirty=false
 const library=read('models',{}),slots=read('lights',[]),light={...DEFAULT_LIGHTING},lip={},view={zoom:1,x:0,y:0,sceneZoom:clampSceneZoom(read('sceneZoom',1)),padScale:clampPadScale(read('padScale',PAD_SCALE_DEFAULT))},options={mirror:true,sensitivity:1.16,smoothing:.22,bodyTracking:false,armsTracking:false},svg=$('#handles')
 const state={options,vowels:true,get auto(){return auto},get manual(){return manual},get testing(){return testing},get editing(){return !output&&tab===3&&$('#rigBox').open},get id(){return model},sceneZoom:()=>view.sceneZoom,padScale:()=>view.padScale}
 function updateTabs(i){
  if(i===3&&$('#scene').getAttribute('aria-pressed')==='true')$('#scene').click()
  tab=i;all('nav button').forEach((b,j)=>press(b,j===i));all('.panel').forEach((p,j)=>p.hidden=i!==j)
  stage.classList.toggle('edit',i===3);handles()
 }
 all('nav button').forEach((b,i)=>b.onclick=()=>updateTabs(i))
 function selectFace(id){expression=id;avatar?.setExpression(id,{parameters:!output});for(const b of all('#faces button'))press(b,b.dataset.id===id)}
 function wireModel(){
  $('#faces').replaceChildren();$('#moves').replaceChildren();$('#extra').replaceChildren()
  avatar.expressions.forEach(({id,label,custom},i)=>{
   const b=button('#faces',custom?label:names[id]||label,()=>{$('#custom').open=false;selectFace(id)});b.dataset.id=id
   if(i<8){const key=document.createElement('small');key.textContent=i+1;b.prepend(key)}
  })
  avatar.motions.forEach(({id,label},i)=>{
   const b=button(i<6?'#moves':'#extra',moves[id]||label,()=>{manual=true;avatar.play(id)});b.dataset.id=id
  })
  avatar.onMotion(id=>{if(!id)manual=false;for(const b of all('#moves button,#extra button'))press(b,b.dataset.id===id)})
  options.armsTracking=!!pkg.rig.arms
  $('#support').textContent='当前角色可跟随上半身'+(pkg.rig.arms?'、手臂':'')+(pkg.rig.legs?'、腿部':'')+'。开启后请重新校准。'
  $('#lip').replaceChildren()
  for(const [label,key] of [['张嘴幅度','openness'],['闭嘴速度','closeSpeed'],['口型变化','granularity']])slide('#lip',label,lip,key,0,1,.01,()=>{avatar.setLipSync(lip);dirty=true})
  $('#layers').replaceChildren()
  const url=pkg.assets['overlays/overlays.json'],owner=pkg
  if(url)fetch(url).then(r=>r.json()).then(sheet=>{if(pkg!==owner)return;for(const o of sheet.overlays){
   const b=button('#layers',o.name,()=>{overlays=overlays.includes(o.name)?overlays.filter(k=>k!==o.name):[...overlays,o.name];avatar.setOverlays(overlays);press(b,overlays.includes(o.name))});b.className='mini'
  }}).catch(()=>{})
  selectFace(expression);refreshRig()
 }
 async function install(next,data,key,rig=next.rig,isEdit=false){
  const canvas=document.createElement('canvas'),manifest=next.manifest
  const av=await createMeshAvatar(canvas,{rig,assets:next.assets,manual:true,lipSync:isEdit?lip:manifest.lipSync,customExpressions:manifest.customExpressions,expressions:manifest.expressions})
  $('canvas').replaceWith(canvas);avatar?.destroy();if(pkg!==next)pkg?.release()
  avatar=av;pkg=next;swap(av);bytes=data;model=key;manual=testing=false;clearTimeout(lipTimer)
  if(!isEdit){
   needsBuild=false;original=structuredClone(next.rig);history=[];dirty=false;expression='neutral';overlays=[]
   Object.assign(lip,{openness:.5,closeSpeed:.5,granularity:.5},manifest.lipSync);delete lip.preset
   Object.assign(view,{zoom:1,x:0,y:0});syncView.forEach(f=>f())
  }
  pkg.rig=rig;avatar.setSwayGain(sway);avatar.setLighting(light);avatar.setOverlays(overlays)
  latest='';if(!output){wireModel();modelList();save('current',key)}
  viewport();handles()
 }
 function modelList(){const el=$('#models');el.replaceChildren(new Option('星镜 · 精修版','default'));for(const [k,v] of Object.entries(library))el.add(new Option(v,k));el.value=model}
 async function load(key){
  if(busy)return
  busy=true
  try{
   if(key!=='default'&&!/^[a-f0-9]{64}$/.test(key))throw Error()
   const res=await fetch(key==='default'?'/default.mavatar':'/models/'+key)
   if(!res.ok)throw Error()
   const data=new Uint8Array(await res.arrayBuffer()),next=await openAvatar(data)
   await install(next,data,key)
  }finally{busy=false}
 }
 async function register(data,label){
  if(data.length>64*1024*1024)throw Error()
  const res=await fetch('/models/',{method:'POST',headers:{'Content-Type':'application/x-mavatar'},body:data})
  if(!res.ok)throw Error()
  const id=await res.text();library[id]=label;save('models',library);return id
 }
 const discard=()=>!dirty||confirm('切换后会丢失未保存的绑定和口型修改。继续切换？')
 $('#models').onchange=async e=>{let id=e.target.value;if(!busy&&discard())try{await load(id)}catch{toast('无法加载此角色，已保留当前角色。')}modelList()}
 $('#import').onclick=()=>{if(!busy&&discard())$('#file').click()}
 $('#file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||busy)return;busy=true
  try{
   if(f.size>64*1024*1024)throw Error()
   const data=new Uint8Array(await f.arrayBuffer()),next=await openAvatar(data)
   const key=await register(data,f.name.replace(/\.mavatar$/i,''))
   await install(next,data,key);toast('角色已加入本地角色库')
  }catch(err){console.warn(err);toast('导入失败，请选择完整的 .mavatar 文件（最大 64 MB）。')}finally{busy=false}
 }
 $('#export').onclick=async()=>{
  if(needsBuild)return toast('请先在编辑角色绑定中重建眼部图层。')
  if(!pkg||busy)return;busy=true
  try{
   const files=unpackAvatar(bytes);files['rig.json']=new TextEncoder().encode(JSON.stringify(pkg.rig,null,2))
   const name=(library[model]||'星镜')+'-副本',data=packAvatar(files,{manifest:{name,lipSync:{...lip,preset:'custom'}}})
   const key=await register(data,name);model=key;bytes=data;dirty=false;history=[];original=structuredClone(pkg.rig);modelList();save('current',key)
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name+'.mavatar';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000);toast('副本已保存到角色库并导出')
  }catch(err){console.warn(err);toast('导出失败，请检查绑定参数。')}finally{busy=false}
 }
 toggle('#auto',true,v=>auto=v)
 toggle('#vowels',true,v=>{state.vowels=v;if(!v)avatar?.setVoiceVowel(null)})
 toggle('#mirror',true,v=>{options.mirror=v;$('video').style.transform=v?'scaleX(-1)':''})
 $('video').style.transform='scaleX(-1)'
 toggle('#preview',false,v=>{$('video').hidden=!v;if(v&&!$('video').srcObject)toast('请在直播页开启摄像头')})
 toggle('#body',false,v=>{options.bodyTracking=v;camera.setBodyTracking(v);toast(v?'身体追踪已开启，请在直播页校准':'已关闭身体追踪')})
 slide('#track','灵敏度',options,'sensitivity',.25,2,.01)
 slide('#track','平滑度',options,'smoothing',0,1,.01)
 const phys={gain:1};slide('#track','发丝摆动',phys,'gain',0,2,.05,()=>{sway=phys.gain;avatar?.setSwayGain(sway)})
 for(const v of ['a','i','u','e','o','n'])button('#testLip',v==='n'?'闭嘴':v.toUpperCase(),()=>{
  if(!avatar)return;clearTimeout(lipTimer);testing=true;avatar.holdMouth(v)
  lipTimer=setTimeout(()=>{testing=false;avatar.stopLipSync()},1100)
 })

 const sample={eyeOpen:1,eyeOpenL:1,eyeSmile:0,blush:0,mouthOpen:0,mouthForm:0,gazeX:0,gazeY:0,pitch:0}
 for(const [k,label] of Object.entries({eyeOpen:'画面左眼',eyeOpenL:'画面右眼',eyeSmile:'笑眼',blush:'腮红',mouthOpen:'张嘴',mouthForm:'嘴型',gazeX:'左右视线',gazeY:'上下视线',pitch:'抬头'})){
  const angle=k==='pitch'
  slide('#poseControls',label,sample,k,angle?-30:['mouthForm','gazeX','gazeY'].includes(k)?-1:0,angle?30:1,angle?1:.01,null,angle?'°':'%')
 }
 state.preview=()=>tab===1&&$('#custom').open?{eyeROpen:sample.eyeOpen,eyeLOpen:sample.eyeOpenL,eyeSmile:sample.eyeSmile,eyeSmileL:sample.eyeSmile,blush:sample.blush,mouthOpen:sample.mouthOpen,mouthForm:sample.mouthForm,gazeX:sample.gazeX,gazeY:sample.gazeY,angleY:sample.pitch}:null
 $('#custom').ontoggle=()=>{if($('#custom').open)selectFace('neutral')}
 $('#addExpr').onclick=async()=>{
  if(!pkg||busy)return
  if(needsBuild)return toast('请先重建眼部图层')
  const label=$('#exprName').value.trim()
  if(!label)return toast('请填写表情名称')
  busy=true
  try{
   const id='pose_'+Date.now(),name=(library[model]||'星镜')+'·'+label
   const list=[...(pkg.manifest.customExpressions||[]),{name:id,label,parameters:{...sample,eyeSmileL:sample.eyeSmile}}]
   const data=archive(name,list),next=await openAvatar(data)
   await install(next,data,await register(data,name))
   $('#custom').open=false;$('#exprName').value='';selectFace(id);toast('已保存表情和角色副本')
  }catch(err){console.warn(err);toast('无法保存，请检查表情名称和数量。')}finally{busy=false}
 }
 const syncLight=[]
 function lighting(){
  avatar?.setLighting(light);press($('#lamp'),light.enabled);press($('#shadow'),light.shadow)
  for(const k of ['hue','ambientColor'])$('#'+k).value=colorHex(k==='hue'?light.color:light.ambientColor)
  $('#mode').value=light.mode
  const xy=light.x*100+'% '+light.y*100+'%'
  $('#pad').style.background='radial-gradient(circle at '+xy+','+colorHex(light.color)+',#52766a 35%,#183931)'
  $('#pad span').style.left=light.x*100+'%';$('#pad span').style.top=light.y*100+'%'
  syncLight.forEach(f=>f())
 }
 function illuminate(){light.enabled=true;lighting()}
 $('#lamp').onclick=()=>{light.enabled=!light.enabled;lighting()}
 $('#shadow').onclick=()=>{light.shadow=!light.shadow;illuminate()}
 $('#hue').oninput=e=>{light.color=parseInt(e.target.value.slice(1),16);illuminate()}
 $('#ambientColor').oninput=e=>{light.ambientColor=parseInt(e.target.value.slice(1),16);illuminate()}
 $('#mode').onchange=e=>{light.mode=e.target.value;illuminate()}
 const bound=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
 const pad=$('#pad');pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
 pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;const r=pad.getBoundingClientRect();light.x=bound((e.clientX-r.left)/r.width);light.y=bound((e.clientY-r.top)/r.height);illuminate()}
 for(const [i,[key,label,max=1,min=0]] of [['intensity','亮度',2],['ambient','环境光'],['softness','柔和度'],['rim','轮廓光'],['strength','混合强度'],['z','光源高度',2,.1],['reach','照射范围',3,.2],['detail','纹理细节'],['specular','高光']].entries())
  syncLight.push(slide(i<4?'#lights':'#fine',label,light,key,min,max,.01,illuminate))
 function slotsUI(){
  $('#slots').replaceChildren()
  for(let i=0;i<8;i++){const b=button('#slots',(i+1)+(slots[i]?' · 已存':' · 空'),()=>recall(i));press(b,i===activeLight)}
  $('#saveLight').textContent='保存到 '+(activeLight+1)
 }
 function recall(i){activeLight=i;if(slots[i]){Object.assign(light,slots[i]);lighting();toast('已应用灯光 '+(i+1))}else toast('已选择空预设 '+(i+1));slotsUI()}
 $('#saveLight').onclick=()=>{slots[activeLight]={...light};save('lights',slots);slotsUI();toast('已保存灯光 '+(activeLight+1))}
 $('#resetLight').onclick=()=>{Object.assign(light,DEFAULT_LIGHTING);lighting()}
 lighting();slotsUI()
 const syncSceneZoom=slide('#padOptions','整体缩放',view,'sceneZoom',.6,1.6,.05,()=>{save('sceneZoom',view.sceneZoom);viewport()},'%')
 const sceneZoomLine=$('#padOptions').lastElementChild,sceneZoomReset=document.createElement('button')
 sceneZoomLine.querySelector('input').id='sceneZoom';sceneZoomLine.querySelector('input').setAttribute('aria-label','人物和键鼠整体缩放')
 sceneZoomLine.querySelector('span').id='sceneZoomValue'
 sceneZoomLine.classList.add('scene-scale')
 sceneZoomReset.id='sceneZoomReset';sceneZoomReset.className='mini';sceneZoomReset.textContent='复位';sceneZoomReset.title='恢复 100%'
 sceneZoomReset.onclick=()=>{view.sceneZoom=1;syncSceneZoom();save('sceneZoom',view.sceneZoom);viewport()}
 sceneZoomLine.append(sceneZoomReset)
 const syncPadScale=slide('#padOptions','键鼠缩放',view,'padScale',.5,1.5,.05,()=>{save('padScale',view.padScale)},'%')
 const padScaleLine=$('#padOptions').lastElementChild,padScaleReset=document.createElement('button')
 padScaleLine.querySelector('input').id='padScale';padScaleLine.querySelector('input').setAttribute('aria-label','键盘和鼠标单独缩放')
 padScaleLine.querySelector('span').id='padScaleValue'
 padScaleLine.classList.add('scene-scale')
 padScaleReset.id='padScaleReset';padScaleReset.className='mini';padScaleReset.textContent='复位';padScaleReset.title='恢复默认 90%'
 padScaleReset.onclick=()=>{view.padScale=PAD_SCALE_DEFAULT;syncPadScale();save('padScale',view.padScale)}
 padScaleLine.append(padScaleReset)
 if(!output)addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
 if(!output)addEventListener('keydown',e=>{
  if(state.scene||e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey||e.repeat||!/^(Digit|Numpad)[1-8]$/.test(e.code))return
  const i=+e.code.slice(-1)-1;if(e.shiftKey)recall(i);else all('#faces button')[i]?.click()
 })
 const syncView=[]
 let original,history=[],drag=null,transform=null,needsBuild=false
 const part=$('#part')
 function guide(){
  const eye=['opening','roi'].includes(part.value)
  $('#rebuild').hidden=!eye&&!needsBuild
  $('#guide').textContent=eye?'拖动圆点后重建图层。需要原画及本机 uv 依赖，重建成功会生成独立角色。':'拖动画面上的圆点微调绑定，橙色点为转轴。导出副本保留调整。'
  $('#rigControls').hidden=part.value!=='hair'
  handles()
 }
 part.onchange=guide
 function archive(name,customExpressions=pkg.manifest.customExpressions){
  const files=unpackAvatar(bytes)
  files['rig.json']=new TextEncoder().encode(JSON.stringify(pkg.rig,null,2))
  return packAvatar(files,{manifest:{name,customExpressions,lipSync:{...lip,preset:'custom'}}})
 }
 $('#rebuild').onclick=async()=>{
  if(!pkg||busy)return
  if(!unpackAvatar(bytes)['source.png'])return toast('此角色未包含原画，无法重建。')
  busy=true;const btn=$('#rebuild');btn.disabled=true;btn.textContent='正在本机重建…'
  try{
   const name=(library[model]||'星镜')+'-重建'
   const res=await fetch('/rebuild',{method:'POST',headers:{'Content-Type':'application/x-mavatar'},body:archive(name)})
   if(res.status===503)return toast('缺少 uv 或离线依赖，请查看使用说明。')
   if(!res.ok)throw Error()
   const data=new Uint8Array(await res.arrayBuffer()),next=await openAvatar(data)
   await install(next,data,await register(data,name));toast('图层已重建并另存为新角色')
  }catch(e){console.warn(e);toast('重建失败，请检查轮廓及取样范围。原角色已保留。')}
  finally{busy=false;btn.disabled=false;btn.textContent='重建眼部图层'}
 }
 state.setScene=mode=>{if(mode!==state.scene){state.scene=mode;viewport()}}
 function viewport(){
  if(!pkg)return
  const {width:W,height:H}=pkg.rig.image,w=stage.clientWidth,h=stage.clientHeight
  if(state.scene){
   const s=clampSceneZoom(view.sceneZoom),k=Math.min(w/1120,h/1032)*s,scale=k*796/H*view.zoom
   transform={scale,x:W/2-(w/2+72*k+w*view.x*s)/scale,y:-(h/2-482*k+h*view.y*s)/scale}
   avatar.setViewport(transform);handles();return
  }
  const scale=Math.min(w/(W*(1+2*(pkg.rig.view.padSide||0))),h/(H*(1+(pkg.rig.view.padTop||0))))*view.zoom
  const x=W/2-w*(.5+view.x)/scale,y=H-h*(1+view.y)/scale
  transform={x,y,scale};avatar.setViewport(transform);handles()
 }
 const refreshView=()=>{syncView.forEach(f=>f());viewport()}
 for(const [key,label,min,max] of [['zoom','缩放',.5,2.8],['x','水平位置',-.75,.75],['y','垂直位置',-.75,.75]])syncView.push(slide('#framing',label,view,key,min,max,.01,viewport))
 $('#center').onclick=()=>{Object.assign(view,{x:0,y:0,zoom:1});refreshView()}
 new ResizeObserver(viewport).observe(stage)
 stage.addEventListener('wheel',e=>{if(document.body.classList.contains("clean")||tab!==3||output)return;e.preventDefault();view.zoom=bound(view.zoom*Math.exp(-e.deltaY*.001),.5,2.8);refreshView()},{passive:false})
 function handles(){
  const show=state.editing&&pkg&&transform;svg.toggleAttribute('hidden',!show);svg.replaceChildren()
  if(!show)return
  const {scale,x,y}=transform
  const draw=(tag,props)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(props))el.setAttribute(k,v);svg.append(el)}
  const rig=drag?.draft||pkg.rig
  const pos=([a,b])=>[(a-x)*scale,(b-y)*scale]
  function dot(point,id){const [cx,cy]=pos(point);draw('circle',{cx,cy,r:5,fill:'#21684e','data-node':id})}
  if(['roi','opening'].includes(part.value)){
   rig.eyes.forEach((eye,i)=>{const line=eye[part.value];draw('polygon',{points:line.map(v=>pos(v).join(',')).join(' '),stroke:'#eb8135',fill:'none','stroke-width':2});line.forEach((point,j)=>dot(point,'eye,'+i+','+j))});return
  }
  if(part.value==='cheeks'){rig.cheeks.forEach((point,i)=>dot(point,'cheek,'+i));return}
  if(part.value==='body'){[rig.body.chest,...rig.body.shoulders].forEach((o,i)=>dot([o.cx,o.cy],'body,'+i));return}
  if(part.value==='mouth'){dot([rig.mouth.cx,rig.mouth.cy],'mouth');return}
  for(const [i,s] of (rig.strands||[]).entries()){
   draw('polyline',{points:s.nodes.map(p=>pos(p).join(',')).join(' '),fill:'none',stroke:'#c4f691','stroke-width':2})
   s.nodes.forEach((p,j)=>{const [cx,cy]=pos(p);draw('circle',{cx,cy,r:5,fill:'#20654a','data-node':i+','+j})})
  }
  const [cx,cy]=pos([rig.head.pivotX,rig.head.pivotY]);draw('circle',{cx,cy,r:9,fill:'#e78930','data-node':'head'})
 }
 $('#rigBox').ontoggle=()=>{guide();if(state.editing)$('#rigBox').scrollIntoView({block:'nearest'})}
 stage.addEventListener('pointerdown',e=>{
  if(document.body.classList.contains("clean")||tab!==3||!pkg||busy||output||!['canvas','svg','circle','polyline'].includes(e.target.localName))return
  const node=e.target.dataset.node
  drag={a:e.clientX,b:e.clientY,...view,node,draft:node?structuredClone(pkg.rig):null}
  stage.setPointerCapture(e.pointerId)
 })
 stage.addEventListener('pointermove',e=>{
  if(!drag)return
  if(drag.node){
   const r=$('canvas').getBoundingClientRect(),{scale,x,y}=transform,rig=drag.draft
   const a=Math.round(bound(x+(e.clientX-r.left)/scale,0,rig.image.width)),b=Math.round(bound(y+(e.clientY-r.top)/scale,0,rig.image.height))
   const [type,i,j]=drag.node.split(',')
   if(type==='eye')rig.eyes[i][part.value][j]=[a,b]
   else if(type==='cheek')rig.cheeks[i]=[a,b]
   else if(type==='body')Object.assign([rig.body.chest,...rig.body.shoulders][i],{cx:a,cy:b})
   else if(type==='mouth'){let dx=a-rig.mouth.cx,dy=b-rig.mouth.cy;for(const o of [rig.mouth,rig.mouth.area,rig.face.mouth]){o.cx+=dx;o.cy+=dy}}
   else if(drag.node==='head')Object.assign(rig.head,{pivotX:a,pivotY:b})
   else{const [i,j]=drag.node.split(',');rig.strands[i].nodes[j]=[a,b]}
   handles()
  }else{view.x=bound(drag.x+(e.clientX-drag.a)/stage.clientWidth,-.75,.75);view.y=bound(drag.y+(e.clientY-drag.b)/stage.clientHeight,-.75,.75);refreshView()}
 })
 stage.addEventListener('pointerup',()=>{const next=drag?.draft;drag=null;if(next)edit(next)})
 stage.addEventListener('pointercancel',()=>{drag=null;handles()})
 async function edit(next,undo=false){
  if(busy||!next)return;busy=true
  const prev=pkg.rig
  try{await install(pkg,bytes,model,next,true);needsBuild=JSON.stringify(original.eyes)!==JSON.stringify(next.eyes);guide();if(!undo){history.push(prev);if(history.length>24)history.shift()}else history.pop();dirty=true}
  catch(e){console.warn(e);toast('绑定超出可用范围，已保留上一次设置。')}
  finally{busy=false;refreshRig();handles()}
 }
 function refreshRig(){
  $('#undo').disabled=!history.length;$('#rigControls').replaceChildren()
  const draft=structuredClone(pkg.rig)
  for(const [part,key,label,max] of [['head','shiftX','左右转动',180],['head','shiftY','俯仰幅度',180],['head','maxRoll','头部倾斜',.6],['body','maxRoll','身体倾斜',.3]]){
   slide('#rigControls',label,draft[part],key,0,Math.max(max,draft[part][key]),max>1?1:.01,null,max>1?'px':'')
   $('#rigControls').lastChild.querySelector('input').onchange=()=>edit(draft)
  }
 }
 $('#undo').onclick=()=>edit(history.at(-1),true)
 $('#resetRig').onclick=()=>edit(structuredClone(original))
 state.start=async()=>{try{await load(output?'default':read('current','default'))}catch{await load('default');toast('上次的角色无法读取，已打开内置角色。')}}
 state.packet=()=>({model,expression,overlays,light,view,sway})
 let retry=0
 state.receive=(msg)=>{
  if(msg.model!==model){if(!busy&&Date.now()>retry)load(msg.model).catch(()=>{retry=Date.now()+4000});return}
  const key=JSON.stringify([msg.expression,msg.overlays,msg.light,msg.view,msg.sway])
  if(key===latest)return;latest=key
  if(avatar.expressions.some(e=>e.id===msg.expression))selectFace(msg.expression)
  avatar.setOverlays(msg.overlays||[]);avatar.setSwayGain(msg.sway??1)
  if(parseLighting(msg.light))avatar.setLighting(msg.light)
  if(msg.view){Object.assign(view,msg.view);view.sceneZoom=clampSceneZoom(view.sceneZoom);view.padScale=clampPadScale(view.padScale);syncSceneZoom();syncPadScale();viewport()}
 }
 return state
}
