import type {State,Metrics,Event} from './types';
// Epoch timestamps are performance.now() milliseconds. All time uses samples, never frame counts.
export class SessionTracker {
 minAwayMs=1500;awayConfirmMs=700;returnConfirmMs=400;maxSampleGapMs=750;
 private active=false; private last:number|null=null;private stable:State='UNKNOWN';
 private candidate:{state:State;since:number}|null=null;private changeAt=0;
 private on=0;private away=0;private unknown=0;private breaks=0;
 private breakStart:number|null=null;private start:number|null=null;
 private events:Event[]=[];private openAway:number|null=null;
 startSession(now:number){this.reset();this.active=true;this.start=now;this.last=now;this.changeAt=now;}
 reset(){this.active=false;this.last=null;this.stable='UNKNOWN';this.candidate=null;this.changeAt=0;this.on=0;this.away=0;this.unknown=0;this.breaks=0;this.breakStart=null;this.start=null;this.events=[];this.openAway=null;}
 private accrue(dt:number){if(this.stable==='ON_TARGET')this.on+=dt;else if(this.stable==='AWAY')this.away+=dt;else this.unknown+=dt;}
 private closeAway(at:number,completed:boolean){if(this.openAway!==null){const d=at-this.openAway;if(d>=this.minAwayMs)this.events.push({startMs:this.openAway,endMs:at,durationMs:d,completed});this.openAway=null;}}
 private change(to:State,at:number){if(to===this.stable)return;
  if(this.stable==='AWAY')this.closeAway(at,to==='ON_TARGET');
  if(to==='AWAY' && this.stable==='ON_TARGET')this.openAway=at;
  this.stable=to;this.changeAt=at;
 }
 update(raw:State,now:number){if(!this.active||this.breakStart!==null)return;
  if(this.last===null){this.last=now;return;}if(now<this.last)throw new Error('Nonmonotonic time');
  const dt=now-this.last;
  if(dt>this.maxSampleGapMs){this.closeAway(this.last,false);this.stable='UNKNOWN';this.candidate=null;this.unknown+=dt;this.last=now;return;}
  this.accrue(dt);this.last=now;
  if(raw==='UNKNOWN'){this.change('UNKNOWN',now);this.candidate=null;return;}
  if(raw===this.stable){this.candidate=null;return;}
  if(!this.candidate||this.candidate.state!==raw)this.candidate={state:raw,since:now};
  if(now-this.candidate.since >= (raw==='AWAY'?this.awayConfirmMs:this.returnConfirmMs)){
   // Transition at confirmation, rather than backdating unallocated intervals.
   this.change(raw,now);this.candidate=null;
  }
 }
 pause(now:number){if(!this.active||this.breakStart!==null)return;this.update(this.stable,now);this.closeAway(now,false);this.stable='UNKNOWN';this.candidate=null;this.breakStart=now;}
 resume(now:number){if(this.breakStart===null)return;this.breaks+=Math.max(0,now-this.breakStart);this.breakStart=null;this.last=now;this.stable='UNKNOWN';this.candidate=null;}
 stop(now:number){if(!this.active)return;if(this.breakStart!==null){this.resume(now);}else if(this.last!==null){this.update(this.stable,now);}this.closeAway(now,false);this.active=false;}
 metrics(now:number):Metrics{
  let on=this.on,away=this.away,unknown=this.unknown,breaks=this.breaks;
  if(this.active&&this.breakStart!==null)breaks+=Math.max(0,now-this.breakStart);
  else if(this.active&&this.last!==null){const gap=Math.max(0,now-this.last);if(gap<=this.maxSampleGapMs){if(this.stable==='ON_TARGET')on+=gap;else if(this.stable==='AWAY')away+=gap;else unknown+=gap;}else unknown+=gap;}
  const events=[...this.events];
  if(this.active&&this.openAway!==null&&this.breakStart===null){const until=Math.min(now,(this.last??now)+this.maxSampleGapMs);const dur=until-this.openAway;
   if(dur>=this.minAwayMs)events.push({startMs:this.openAway,endMs:until,durationMs:dur,completed:false});}
  const completed=events.filter(e=>e.completed);
  const length=completed.reduce((s,e)=>s+e.durationMs,0);
  return {sessionMs:this.start===null?0:Math.max(0,now-this.start),onTargetMs:on,awayMs:away,unknownMs:unknown,breakMs:breaks,
   interruptions:events.length,averageInterruptionMs:completed.length?length/completed.length:0,longestInterruptionMs:events.length?Math.max(...events.map(e=>e.durationMs)):0,
   onTargetPercent:on+away>0?100*on/(on+away):null,events};
 }
}
