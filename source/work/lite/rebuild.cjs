const {unpackAvatar,packAvatar}=require('../../packages/runtime/src/format/zip.ts')
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const run=require('node:util').promisify(require('node:child_process').execFile)
let active=false
module.exports=async function(req,res,host){
 const done=(status,data)=>{res.writeHead(status,{'Content-Type':'application/octet-stream','Cache-Control':'no-store'});res.end(data)}
 if(req.method!=='POST'||req.headers.host!==host||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/x-mavatar')return done(403)
 if(active)return done(409)
 active=true
 let dir
 try{
  let size=0;const chunks=[]
  for await(const part of req){size+=part.length;if(size>64*1024*1024)return done(413);chunks.push(part)}
  const files=unpackAvatar(new Uint8Array(Buffer.concat(chunks)))
  const image=Buffer.from(files['source.png'])
  if(image.readUInt32BE(16)*image.readUInt32BE(20)>18000000)return done(413)
  dir=await fs.mkdtemp(path.join(os.tmpdir(),'xingjing-'))
  for(const name of ['source.png','rig.json'])await fs.writeFile(path.join(dir,name),files[name])
  const script=path.join(__dirname,'source/tools/build-layers.py')
  await run('uv',['run','--offline','--no-project','--with','numpy','--with','pillow','--with','opencv-python-headless',script,dir],{cwd:dir,timeout:90000,env:{...process.env,PATH:process.env.PATH+':'+path.join(os.homedir(),'.local/bin')}})
  files['rig.json']=await fs.readFile(path.join(dir,'rig.json'))
  for(const name of await fs.readdir(path.join(dir,'built'))){
   if(name==='hairmask.png'&&files['built/hairmask.png'])continue
   files['built/'+name]=await fs.readFile(path.join(dir,'built',name))
  }
  return done(200,packAvatar(files))
 }catch(err){console.warn('Layer build failed',String(err.message).slice(0,380));return done(err.code==='ENOENT'||/offline|No solution|not found in the cache/i.test(err.message)?503:422)}
 finally{active=false;if(dir)await fs.rm(dir,{recursive:true,force:true}).catch(()=>{})}
}
