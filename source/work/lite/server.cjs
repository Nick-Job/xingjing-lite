const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),root=path.resolve(__dirname,'web')
const port=Number(process.env.XINGJING_PORT||5216),host='127.0.0.1:'+port
const server=http.createServer((req,res)=>{
if(req.url==="/rebuild")return require("./rebuild.cjs")(req,res,host)
if(req.url.startsWith("/models/"))return require("./library.cjs")(req,res,host)
const file=decode(req.url)
if(req.headers.host!==host||!file||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.png':'image/png'})[path.extname(file)]||'application/octet-stream')
res.setHeader('Cache-Control','no-cache');res.setHeader('Cross-Origin-Resource-Policy','same-origin');res.setHeader('X-Frame-Options','SAMEORIGIN')
fs.createReadStream(file).pipe(res)
})
function decode(url){try{const p=decodeURIComponent(url.split('?')[0]);if(p.includes('\0'))return;return path.resolve(root,'.'+(p==='/'?'/index.html':p))}catch{}}
const ws=new WebSocketServer({server,maxPayload:12000,verifyClient:i=>i.origin==='http://'+host&&i.req.headers.host===host})
function report(){const n=[...ws.clients].filter(c=>c.out).length;for(const c of ws.clients)if(!c.out&&!c.typing)c.send(String(n))}
ws.on('connection',(c,req)=>{if(req.url==='/typing'){c.typing=true;return activity(c)}c.out=req.url==='/view';report();c.on('close',report);c.on('message',buf=>{if(!c.out)for(const v of ws.clients)if(v.out&&v.readyState===1&&v.bufferedAmount<12000)v.send(buf.toString())})})
server.listen(port,'127.0.0.1',()=>console.log('星镜工作室 http://'+host))

function activity(c){
 if(process.platform!=='darwin'){c.close();return}
 const child=require('child_process').spawn(path.join(__dirname,'typing-mac'),[],{stdio:['ignore','pipe','ignore']})
 c.once('close',()=>child.kill())
 child.on('error',()=>c.close());child.on('exit',()=>c.close())
 require('readline').createInterface({input:child.stdout}).on('line',line=>{
  if(c.readyState===1&&!c.bufferedAmount&&(line==='ready'||line==='pulse'))c.send(line)
 })
}
