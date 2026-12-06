import {VisionEngine,CalibratedClassifier,SessionTracker} from './index';
import type {FeatureVector,DetectedObject,Mode} from './types';
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const video=el<HTMLVideoElement>('video'),status=el<HTMLElement>('status'),detail=el<HTMLElement>('detail'),debug=el<HTMLElement>('debug'),metricsEl=el<HTMLElement>('metrics'),detectedEl=el<HTMLElement>('detected');
const startBtn=el<HTMLButtonElement>('start'),calBtn=el<HTMLButtonElement>('calibrate'),pauseBtn=el<HTMLButtonElement>('pause'),stopBtn=el<HTMLButtonElement>('stop'),exportBtn=el<HTMLButtonElement>('download'),modeSelect=el<HTMLSelectElement>('mode'),objectCheck=el<HTMLInputElement>('objects');
let vision:VisionEngine|null=null,stream:MediaStream|null=null,raf=0,run=false,calUntil=0,calibrating=false,calibrated=false,paused=false,lastFace=0,lastObject=0;
let classifier=new CalibratedClassifier('screen'),tracker=new SessionTracker(),lastObjects:DetectedObject[]=[],lastPrediction:unknown=null,summary:unknown=null;
const ms=(v:number)=>`${(v/1000).toFixed(1)}s`;
function draw(now:number){const m=tracker.metrics(now);metricsEl.innerHTML=[['Interruptions',m.interruptions],['Average completed',ms(m.averageInterruptionMs)],['Away time',ms(m.awayMs)],['On target',m.onTargetPercent===null?'—':m.onTargetPercent.toFixed(1)+'%'],['Unknown time',ms(m.unknownMs)],['Intentional break',ms(m.breakMs)]].map(([label,value])=>`<div class="metric"><small>${label}</small><strong>${value}</strong></div>`).join('');}
function loop(now:number){if(!run||!vision)return;
 if(video.readyState>=2&&!paused&&now-lastFace>=100){lastFace=now;
  const features=vision.detectFace(video,now);
  if(objectCheck.checked&&vision.objectDetectionEnabled&&now-lastObject>500){lastObject=now;lastObjects=vision.detectObjects(video,now);}
  if(calibrating){classifier.addSample(features);if(now>=calUntil){calibrating=false;try{classifier.finish();calibrated=true;tracker.startSession(now);status.textContent='Calibration complete — session active';pauseBtn.disabled=false;}catch(e){status.textContent=String(e);}}}
  else if(calibrated){const p=classifier.classify(features,lastObjects,now);tracker.update(p.state,now);lastPrediction=p;status.textContent=`${p.mode.toUpperCase()}: ${p.target}`;detail.textContent=p.note;debug.textContent=JSON.stringify(p,null,2);}
  else status.textContent=features?'Face found. Calibrate your study position.':'No face found';
  detectedEl.textContent=lastObjects.length?JSON.stringify(lastObjects,null,2):'No objects detected / object model disabled';
 }
 if(calibrated)draw(now);
 raf=requestAnimationFrame(loop);
}
startBtn.onclick=async()=>{startBtn.disabled=true;try{vision=await VisionEngine.create(objectCheck.checked?'/models/object_detector.tflite':undefined);stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});video.srcObject=stream;await video.play();run=true;calBtn.disabled=false;stopBtn.disabled=false;modeSelect.disabled=true;objectCheck.disabled=true;status.textContent='Camera ready. Calibrate next.';raf=requestAnimationFrame(loop);}catch(e){status.textContent=`Start failed: ${String(e)}`;vision?.close();vision=null;stream?.getTracks().forEach(t=>t.stop());startBtn.disabled=false;}};
calBtn.onclick=()=>{const mode=modeSelect.value as Mode;classifier.reset(mode);calibrated=false;paused=false;calibrating=true;calUntil=performance.now()+3000;tracker.reset();status.textContent=mode==='book'?'Look at the BOOK/READING AREA for 3 seconds':'Look at your SCREEN for 3 seconds';};
pauseBtn.onclick=()=>{const now=performance.now();if(!paused){tracker.pause(now);paused=true;pauseBtn.textContent='Resume study';status.textContent='Intentional break — monitoring paused';}else{tracker.resume(now);paused=false;pauseBtn.textContent='Take break';status.textContent='Monitoring resumed';}draw(now);};
stopBtn.onclick=()=>{const now=performance.now();if(calibrated){tracker.stop(now);summary={mode:classifier.mode,metrics:tracker.metrics(now),finalPrediction:lastPrediction};}run=false;cancelAnimationFrame(raf);vision?.close();vision=null;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;status.textContent='Stopped';debug.textContent=JSON.stringify(summary,null,2);startBtn.disabled=false;calBtn.disabled=true;pauseBtn.disabled=true;stopBtn.disabled=true;modeSelect.disabled=false;objectCheck.disabled=false;exportBtn.disabled=!summary;calibrated=false;};
exportBtn.onclick=()=>{if(!summary)return;const u=URL.createObjectURL(new Blob([JSON.stringify(summary,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='studyfocus-session.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
window.addEventListener('pagehide',()=>stream?.getTracks().forEach(t=>t.stop()));
