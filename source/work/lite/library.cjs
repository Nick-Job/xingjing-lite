const fs=require('fs'),path=require('path'),crypto=require('crypto')
const dir=process.env.XINGJING_MODEL_DIR||path.join(__dirname,'models')
module.exports=async function library(req,res,host){
 const finish=(code,data='')=>{res.writeHead(code,{'Cache-Control':'no-store','Content-Type':'application/octet-stream','Cross-Origin-Resource-Policy':'same-origin'});res.end(data)}
 try{
 if(req.headers.host!==host)return finish(403)
 const key=req.url.slice(8)
 if(req.method==='GET'&&/^[a-f0-9]{64}$/.test(key))return finish(200,await fs.promises.readFile(path.join(dir,key+'.mavatar')))
 if(req.method!=='POST'||key||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/x-mavatar')return finish(403)
 const chunks=[];let length=0
 for await(const part of req){length+=part.length;if(length>64*1024*1024)return finish(413);chunks.push(part)}
 const data=Buffer.concat(chunks)
 if(data.readUInt32LE(0)!==0x04034b50)return finish(400)
 const id=crypto.createHash('sha256').update(data).digest('hex')
 await fs.promises.mkdir(dir,{recursive:true})
 try{await fs.promises.writeFile(path.join(dir,id+'.mavatar'),data,{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}
 finish(200,id)
 }catch(e){finish(e.code==='ENOENT'?404:500)}
}
