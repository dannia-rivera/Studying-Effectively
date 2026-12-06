import type {FeatureVector, Mode,Prediction,DetectedObject} from './types';
export class CalibratedClassifier {
 private samples:FeatureVector[]=[];
 private baseline:FeatureVector|null=null;
 // Experimental thresholds on unitless pose features. Not validated gaze angles.
 yawThreshold=0.18;pitchThreshold=0.22;
 constructor(public mode:Mode='screen'){}
 addSample(sample:FeatureVector|null){if(sample)this.samples.push(sample);}
 finish(){if(this.samples.length<10)throw new Error('Need >= 10 visible-face calibration samples');
  const mean=(key:'yawProxy'|'pitchProxy')=>this.samples.reduce((n,s)=>n+s[key],0)/this.samples.length;
  this.baseline={yawProxy:mean('yawProxy'),pitchProxy:mean('pitchProxy'),leftIrisX:null,rightIrisX:null,irisY:null};this.samples=[];
 }
 reset(mode:Mode=this.mode){this.mode=mode;this.baseline=null;this.samples=[];}
 get calibrated(){return !!this.baseline;}
 classify(features:FeatureVector|null,objects:DetectedObject[],timestampMs:number):Prediction{
  const delta=features&&this.baseline?{
   yaw:Math.abs(features.yawProxy-this.baseline.yawProxy),pitch:Math.abs(features.pitchProxy-this.baseline.pitchProxy)
  }:null;
  const on=!!delta && delta.yaw<=this.yawThreshold && delta.pitch<=this.pitchThreshold;
  const target=delta ? on ? (this.mode==='screen'?'SCREEN':'BOOK_AREA') : 'AWAY' : 'UNKNOWN';
  return {timestampMs,mode:this.mode,target,state:!delta?'UNKNOWN':on?'ON_TARGET':'AWAY',features,objects,confidence:null,
   note:this.mode==='book'?'BOOK_AREA means pose resembles calibrated reading posture; book/phone visibility does not prove gaze at an object.':'Head-pose proxy only, not true screen gaze.'};
 }
}
