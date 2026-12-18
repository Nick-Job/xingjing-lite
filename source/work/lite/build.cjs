const es=require('esbuild'),fs=require('fs'),path=require('path'),D='../',dir='work/lite/'
const runtime=path.resolve('packages/runtime/src/index.ts')
;(async()=>{
if(process.platform==='darwin')require('child_process').execFileSync('clang',['-arch','arm64','-arch','x86_64','-O2',dir+'typing.c','-framework','CoreGraphics','-o',D+'typing-mac'])
for(let f of ['index.html','style.css','worker.js','clock.js'])fs.copyFileSync(dir+f,D+'web/'+f)
fs.copyFileSync('node_modules/ws/LICENSE',D+'ws-LICENSE')
await es.build({entryPoints:[dir+'server.cjs'],outfile:D+'server.cjs',platform:'node',bundle:true,external:['bufferutil','utf-8-validate']})
await es.build({entryPoints:[dir+'app.js'],outfile:D+'web/app.js',bundle:true,format:'esm',alias:{'mesh-avatar':runtime},plugins:[{name:'lite',setup(b){
b.onLoad({filter:/engine\/createMeshAvatar\.js$/},a=>({contents:require('./eyes.cjs').layers(fs.readFileSync(a.path,'utf8'))}))
b.onLoad({filter:/engine\/renderer\.js$/},a=>({contents:require('./eyes.cjs').outline(fs.readFileSync(a.path,'utf8')).replace('return texture(uTex, (p - uRect.xy) / uRect.zw);', 'vec2 uv=(p-uRect.xy)/uRect.zw; vec2 size=vec2(textureSize(uTex,0)); vec2 px=uv*size-0.5; vec2 f=fract(px); float amount=0.65*(1.0-smoothstep(0.5,1.05,max(fwidth(px.x),fwidth(px.y)))); uv+=amount*(smoothstep(vec2(0.0),vec2(1.0),f)-f)/size; return texture(uTex, uv, -0.38);').replace('preserveDrawingBuffer: true','preserveDrawingBuffer: false').replace('Math.min(window.devicePixelRatio || 1, 2)','Math.min(globalThis.cap ? 2 : Math.max(1,window.devicePixelRatio||1), (globalThis.cap||2160)/Math.max(1,c.clientHeight), (globalThis.cap?globalThis.cap*1.78:3840)/Math.max(1,c.clientWidth))')}))
b.onLoad({filter:/live\/media\.ts$/},a=>({loader:'ts',contents:fs.readFileSync(a.path,'utf8').replace('ideal: 30, max: 30','ideal: 60, max: 60')}))
}}]})
})()
