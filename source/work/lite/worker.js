// MediaPipe running locally in a dedicated worker. One frame in flight.
self.exports={}
importScripts('/mp/vision.js')
let tracker
onmessage=async({data:d})=>{
try{
if(d.type==='init'){
const {FaceLandmarker,FilesetResolver}=self.exports
tracker=await FaceLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('/mp'),{runningMode:'VIDEO',numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true,baseOptions:{modelAssetPath:'/mp/face_landmarker.task',delegate:'CPU'}})
postMessage({type:'ready',delegate:'CPU'})
setInterval(()=>postMessage({type:'tick'}),66)
}else if(d.type==='frame'){
const now=performance.now(),r=tracker.detectForVideo(d.frame,now)
postMessage({type:'result',elapsed:performance.now()-now,result:{faceLandmarks:r.faceLandmarks.length?[[]]:[],faceBlendshapes:r.faceBlendshapes,facialTransformationMatrixes:r.facialTransformationMatrixes}})
}
}catch(e){console.error(e);postMessage({type:'error'})}finally{if(d.frame){d.frame.close();postMessage({type:'consumed'})}}
}
