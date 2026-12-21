import {keyboardScene} from './pad.js'
import {studio} from './studio.js'
import {CameraCapture,MicrophoneCapture} from '../../src/live/media'
import {FacePose} from '../../src/live/tracking'
const $=s=>document.querySelector(s),stage=$('#stage'),cam=$('#cam'),mic=$('#mic'),cal=$('#cal'),help=$('#help'),status=$('#status'),meter=$('#meter b'),fps=$('#fps')
const output=new URLSearchParams(location.search).has('obs'),pose=new FacePose(),pressed=(b,v)=>b.setAttribute('aria-pressed',!!v)
if(output)document.body.className='stream'
let ws,count=0,lastPacket=0,remote=null,stopped=false
function connect(){
 ws=new WebSocket('ws://'+location.host+(output?'/view':'/control'))
 ws.onmessage=e=>{if(output){remote=JSON.parse(e.data);lastPacket=performance.now()}else{count=Number(e.data);$('#relay').textContent=count?'已连接输出窗口 × '+count:'本地预览'}}
 ws.onclose=()=>{count=0;if(!stopped)setTimeout(connect,1800)}
}
connect()
let quality=2,limit=60,camState='stopped',micState='micOff',frameCount=0,analyses=0,noticeUntil=0,calibrated=false
function note(msg,duration=4000){help.textContent=msg;noticeUntil=performance.now()+duration}
function qualityAt(i){
 quality=i;globalThis.cap=[720,1080,0][i]
 $('#spec').textContent='调整中'
 Array.from($('#quality').children).forEach((b,j)=>pressed(b,i===j))
}
Array.from($('#quality').children).forEach((b,i)=>b.onclick=()=>qualityAt(i));qualityAt(2)
function setRate(target){
 limit=target
 Array.from($('#rate').children).forEach((b,i)=>pressed(b,limit===30*(i+1)))
}
Array.from($('#rate').children).forEach((b,i)=>b.onclick=()=>setRate(30*(i+1)));setRate(60)
for(const [name,color] of Object.entries({'雾蓝':'#dce8fb','薄荷':'#d7eddb','白色':'#fff','深灰':'#282c33','绿幕':'#00ff00','透明':'transparent'})){
 const b=document.createElement('button');b.setAttribute('aria-label',name);b.title=name;b.style.background=color
 if(name==='透明')b.className='check'
 $('#colors').append(b);b.onclick=()=>{for(const btn of $('#colors').children)pressed(btn,btn===b);stage.style.background=color;stage.classList.toggle('check',name==='透明'&&!output);$('#label').textContent=name}
 if(name==='雾蓝'&&!output)b.click()
}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():stage.requestFullscreen()
onkeydown=e=>{if(e.target.matches('input,select,textarea')||e.repeat||e.ctrlKey||e.metaKey||output)return;if($('#scene').getAttribute('aria-pressed')==='true')return;if(e.code==='KeyF')$('#full').click();if(e.code==='KeyC')cal.click()}
$('#obs').onclick=async()=>{const link=location.origin+'/?obs';try{await navigator.clipboard.writeText(link);note('链接已复制。请在 OBS 添加浏览器源并粘贴，使用时保持此页打开。',8000)}catch{prompt('OBS 浏览器源',link)}}
const deviceStore=(key,value)=>{try{localStorage.setItem('xingjing:'+key,JSON.stringify(value??''))}catch{}},deviceRead=key=>{try{return JSON.parse(localStorage.getItem('xingjing:'+key))??''}catch{return ''}},
 preferredCameraName='HIK 2K Camera',preferredMicrophone=/HECATE|headset|headphone|earphone|耳机/i
function deviceChoice(el,saved,kind){
 const options=Array.from(el.options).filter(o=>o.value&&o.value!=='default')
 if(saved&&options.some(o=>o.value===saved))return saved
 const preferred=kind==='videoinput'
  ?options.find(o=>o.textContent.includes(preferredCameraName))
  :options.find(o=>preferredMicrophone.test(o.textContent))
 return (preferred||options[0])?.value||''
}
let deviceJob=0,deviceTimer=0,deviceDelay=600
async function devices(){
 if(output)return
 const job=++deviceJob,media=navigator.mediaDevices
 clearTimeout(deviceTimer)
 // Device discovery can block on a system camera/microphone provider. Never leave
 // the selects stuck on a placeholder: retry until the real device list arrives.
 const probing=media?.enumerateDevices?.()
 const list=await Promise.race([probing?probing.catch(()=>null):Promise.resolve(null),new Promise(r=>setTimeout(()=>r(null),1200))])
 if(job!==deviceJob)return
 if(!Array.isArray(list)){
  deviceDelay=Math.min(3000,Math.round(deviceDelay*1.5))
  clearTimeout(deviceTimer)
  deviceTimer=setTimeout(devices,deviceDelay)
  return
 }
 deviceDelay=600
 for(const [sel,kind] of [['#device','videoinput'],['#audio','audioinput']]){
  const el=$(sel),v=el.value
  const found=list.filter(d=>d.kind===kind&&d.deviceId&&d.deviceId!=='default')
  // Real devices supersede the loading option; a disappeared saved device falls
  // back to the preferred HIK camera / headset mic, never implicitly to "default".
  if(!found.length)continue
  el.length=0
  for(const d of found)el.add(new Option(d.label||'设备 '+el.length,d.deviceId))
  const saved=kind==='videoinput'?deviceRead('camera'):deviceRead('audio')
  const keep=v&&Array.from(el.options).some(o=>o.value===v)
  el.value=keep?v:deviceChoice(el,saved,kind)
 }
}
$('#device').addEventListener('change',e=>deviceStore('camera',e.target.value||null))
$('#audio').addEventListener('change',e=>deviceStore('audio',e.target.value||null))
const problems={cameraBlocked:'无法访问摄像头，请在系统隐私设置中允许星镜访问摄像头后重试。',cameraUnavailable:'摄像头无法启动，请检查设备或切换摄像头。',modelError:'面捕加载失败，请重启星镜。',micBlocked:'无法访问麦克风，请在系统隐私设置中允许星镜访问麦克风后重试。',micUnavailable:'麦克风未连接或无法使用，请检查输入设备。'}
const camera=new CameraCapture($('video'),(r,now)=>{pose.update(r,now);analyses++},s=>{
 camState=s;pressed(cam,s==='starting'||s==='running')
 if(s!=='running'){pose.reset();calibrated=false;cal.disabled=true}else devices()
 if(problems[s])note(problems[s],9000)
},'/worker.js')
const voice=new MicrophoneCapture(s=>{micState=s;$('#gainrow').hidden=s!=='micOn';pressed(mic,s==='micStarting'||s==='micOn');if(s==='micOn')devices();if(problems[s])note(problems[s],9000)})
cam.onclick=()=>{noticeUntil=0;if(['starting','running'].includes(camState))camera.stop();else camera.start($('#device').value)}
mic.onclick=()=>{noticeUntil=0;if(['micStarting','micOn'].includes(micState))voice.stop();else voice.start($('#audio').value)}
$('#device').onchange=e=>{if(camState==='running')camera.start(e.target.value)}
$('#audio').onchange=e=>{if(micState==='micOn')voice.start(e.target.value)}
cal.onclick=()=>{calibrated=pose.calibrate(performance.now());note(calibrated?'已校准。现在可以自然说话、眨眼和转头。':'请正视镜头后再试。')}
if(!output){devices();navigator.mediaDevices?.addEventListener('devicechange',devices)}
let av,last=0,next=0,statsAt=0,prevStatus='',prevHelp='',lastUI=0
const ui=studio(output,camera,v=>av=v)
const pad=keyboardScene(output,ui)
function update(now,paint=true){
 if(!av||now<next-1)return
 const dt=Math.min(.08,Math.max(.001,(now-last)/1000));last=now
 const interval=1000/limit
 next=next&&now-next<interval?next+interval:now+interval
 if(output){
  if(remote&&now-lastPacket<750){
   ui.receive(remote);if(quality!==remote.q)qualityAt(remote.q);if(remote.rate&&limit!==remote.rate)setRate(remote.rate)
   av.setAutoIdle(false);av.setAutoMotion(false);av.setParameters(remote.p,1)
  }else{av.setParameters({},0);av.setAutoIdle(true);av.setAutoMotion(true)}
 }else{
 const r=pose.sample(now,dt,ui.options)
 const custom=ui.preview()
 const usingMic=!custom&&micState==='micOn'&&!ui.testing,v=usingMic?voice.sample(+$('#gain').value,now,ui.vowels):null
 av.setAutoIdle(ui.auto&&!r.tracking&&!ui.editing);av.setAutoMotion(ui.auto&&!r.tracking&&!usingMic&&!ui.editing)
 if(usingMic)r.params.mouthOpen=0
 if(custom)av.setParameters(custom,1);else av.setParameters(r.params,ui.manual||ui.editing?0:r.weight,r.parameterWeights)
 av.setSpeaking(!!v?.speaking);av.setVoiceLevel(v?.level||0)
 if(v?.vowel)av.setVoiceVowel(v.vowel,v.confidence);else if(!usingMic)av.setVoiceVowel(null)
 if(now-lastUI>75){
 $('#vowel').textContent=ui.vowels&&v?.vowel?'元音 '+v.vowel.toUpperCase():''
 lastUI=now;meter.style.transform='scaleX('+Math.min(1,(v?.level||0)*2.4)+')'
 const tracking=r.tracking,live=tracking||usingMic
 if(cal.disabled===tracking)cal.disabled=!tracking
 const msg=camState==='starting'?'正在启动面捕':micState==='micStarting'?'正在启动麦克风':tracking?(usingMic?'面捕 + 麦克风':'面捕中'):camState==='running'?(usingMic?'麦克风开启 · 寻找人脸':'寻找人脸'):usingMic?'麦克风口型':'待机'
 if(msg!==prevStatus){status.textContent=prevStatus=msg;status.style.setProperty('--dot',live?'#29955d':'#d49736')}
 const tip=tracking&&!calibrated?'正视镜头，放松表情并闭上嘴，点击「校准」。':camState==='running'&&!tracking?'请正对镜头，保持面部光线充足。':usingMic?(tracking?'摄像头捕捉表情和头部动作，麦克风控制口型。':'麦克风根据音量和元音控制口型。无需开启摄像头。'):tracking?'摄像头正在捕捉表情和嘴型。打开麦克风可用声音控制口型。':'可单独开启麦克风说话，也可以同时使用摄像头捕捉表情。'
 if(now>noticeUntil&&help.textContent!==tip)help.textContent=tip
 }}
 const game=pad.tick(now,dt,output&&now-lastPacket<750?remote?.game:undefined)
 if(paint){av.advance(dt,1/dt);frameCount++;pad.paint(now)
 const c=$('canvas'),res=c.width+' × '+c.height
 if($('#spec').textContent!==res)$('#spec').textContent=res
 }else av.advanceParameters(dt)
 if(!output&&count&&ws.readyState===1&&ws.bufferedAmount<12000)ws.send(JSON.stringify({game,q:quality,rate:limit,p:av.getParameters(),...ui.packet()}))
 if(now-statsAt>=1000){
 const d=1000/(now-statsAt)
 fps.textContent=Math.round(frameCount*d)+' FPS'+(camState==='running'?'  ·  面捕 '+Math.round(analyses*d)+' 帧/秒':'')
 meter.dataset.open=String(av.getParameters().mouthOpen)
 statsAt=now;frameCount=analyses=0
 }}
function frame(t){update(t);requestAnimationFrame(frame)}
async function init(){
 await ui.start()
 cam.disabled=mic.disabled=false;statsAt=performance.now();requestAnimationFrame(frame)
 if(!output){const timer=new Worker('/clock.js');timer.onmessage=()=>{if(count&&(document.hidden||performance.now()-last>75))update(performance.now(),false)}}
}
onpagehide=()=>{stopped=true;camera.stop();voice.stop();ws.close()}
onpageshow=e=>{if(e.persisted)location.reload()}
init().catch(e=>{console.error(e);status.textContent='加载失败';note('请用支持 WebGL 2 的 Chrome 打开，检查硬件加速是否开启。',Infinity)})
$('#gain').oninput=e=>$('output').textContent=Number(e.target.value).toFixed(2)+'×'

if(!output){
 const clean=$('#clean')
 let timer
 function setClean(hide){
  document.body.classList.toggle('clean',hide)
  clean.blur()
  clean.classList.remove('reveal')
  clean.setAttribute('aria-expanded',String(!hide))
  clean.title=hide?'显示设置 (Esc)':'隐藏设置 · Esc 恢复'
  clean.setAttribute('aria-label',hide?'显示设置':'隐藏设置')
 }
 clean.onclick=()=>setClean(!document.body.classList.contains('clean'))
 addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('clean'))setClean(false)
 })
 addEventListener('pointermove',e=>{
  if(!document.body.classList.contains('clean'))return
  const near=e.clientX>innerWidth-70&&e.clientY<70
  clean.classList.toggle('reveal',near)
  clearTimeout(timer)
  if(near)timer=setTimeout(()=>clean.classList.remove('reveal'),1400)
 })
}
