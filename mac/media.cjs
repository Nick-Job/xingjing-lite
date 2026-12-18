const {ipcMain,systemPreferences:sys,shell}=require('electron')
module.exports=(win,test)=>{
 const types=['camera','microphone']
 if(process.platform!=='darwin'){
  ipcMain.handle('media-status',()=>({camera:'granted',microphone:'granted'}))
  ipcMain.handle('allow-media',(event,t)=>types.includes(t)&&event.sender===win.webContents)
  return
 }
 ipcMain.handle('media-status',()=>Object.fromEntries(types.map(t=>[t,sys.getMediaAccessStatus(t)])))
 ipcMain.handle('allow-media',async(event,t)=>{
  if(!types.includes(t)||event.sender!==win.webContents)return false
  if(test)return true
  let state=sys.getMediaAccessStatus(t)
  if(state==='not-determined'&&await sys.askForMediaAccess(t))return true
  if(sys.getMediaAccessStatus(t)==='granted')return true
  const panel=t==='camera'?'Camera':'Microphone'
  await shell.openExternal('x-apple.systempreferences:com.apple.preference.security?Privacy_'+panel)
  return false
 })
}
