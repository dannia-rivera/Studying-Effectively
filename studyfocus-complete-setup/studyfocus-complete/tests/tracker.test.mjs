// Tests use TypeScript's built-in syntax stripping in Node 22+.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {SessionTracker} from '../src/tracker.ts';
test('counts one completed interruption after screen-away-screen',()=>{
 const t=new SessionTracker();t.startSession(0);
 for(let x=100;x<=800;x+=100)t.update('ON_TARGET',x);
 for(let x=900;x<=2800;x+=100)t.update('AWAY',x);
 for(let x=2900;x<=3700;x+=100)t.update('ON_TARGET',x);
 t.stop(3700);const m=t.metrics(3700);
 assert.equal(m.interruptions,1);assert.equal(m.events[0].completed,true);assert.ok(m.averageInterruptionMs>=1500);
});
test('intentional breaks excluded',()=>{
 const t=new SessionTracker();t.startSession(0);t.update('ON_TARGET',100);t.pause(200);t.resume(5200);t.update('ON_TARGET',5300);t.stop(5400);
 assert.equal(t.metrics(5400).breakMs,5000);
});
test('unknown does not create interruption',()=>{
 const t=new SessionTracker();t.startSession(0);
 for(let x=100;x<=1000;x+=100)t.update('ON_TARGET',x);
 for(let x=1100;x<=2200;x+=100)t.update('UNKNOWN',x);
 t.stop(2200);assert.equal(t.metrics(2200).interruptions,0);
});
