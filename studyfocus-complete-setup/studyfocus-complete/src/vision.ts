import { FaceLandmarker, FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';
import type {FeatureVector,DetectedObject} from './types';
const horizontal = (iris:number, a:number, b:number):number|null => Math.abs(a-b)>1e-5 ? (iris-a)/(b-a) : null;
export class VisionEngine {
 private constructor(private face:FaceLandmarker,private objects:ObjectDetector|null){}
 static async create(objectModelUrl?:string) {
  const files=await FilesetResolver.forVisionTasks('/mediapipe/wasm');
  const face=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/models/face_landmarker.task',delegate:'CPU'},runningMode:'VIDEO',numFaces:1});
  let objects:ObjectDetector|null=null;
  if(objectModelUrl){try{objects=await ObjectDetector.createFromOptions(files,{baseOptions:{modelAssetPath:objectModelUrl,delegate:'CPU'},runningMode:'VIDEO',scoreThreshold:0.4,maxResults:8});}catch(err){console.warn('Optional object detector unavailable',err);}}
  return new VisionEngine(face,objects);
 }
 detectFace(video:HTMLVideoElement,time:number):FeatureVector|null {
  const r=this.face.detectForVideo(video,time);const a=r.faceLandmarks[0];if(!a)return null;
  const l=a[33],rr=a[263],nose=a[1];const distance=Math.hypot(rr.x-l.x,rr.y-l.y);
  if(distance<0.015)return null;
  // Unitless screen-coordinate ratios, NOT degrees and NOT calibrated eye-gaze.
  const irisLeft=a[468],irisRight=a[473];
  return {yawProxy:(nose.x-(l.x+rr.x)/2)/distance,pitchProxy:(nose.y-(l.y+rr.y)/2)/distance,
   leftIrisX:irisLeft?horizontal(irisLeft.x,a[33].x,a[133].x):null,
   rightIrisX:irisRight?horizontal(irisRight.x,a[362].x,a[263].x):null,
   irisY:irisLeft ? horizontal(irisLeft.y,a[159].y,a[145].y):null};
 }
 detectObjects(video:HTMLVideoElement,time:number):DetectedObject[] {
  if(!this.objects)return [];
  return this.objects.detectForVideo(video,time).detections.flatMap(d=>{
   const b=d.boundingBox, c=d.categories[0];if(!b||!c)return [];
   const label=c.categoryName.toLowerCase();
   return [{label:label==='book'||label==='cell phone'||label==='laptop'?label:'other',score:c.score,x:b.originX,y:b.originY,width:b.width,height:b.height} as DetectedObject];
  });
 }
 get objectDetectionEnabled(){return this.objects!==null;}
 close(){this.face.close();this.objects?.close();}
}
