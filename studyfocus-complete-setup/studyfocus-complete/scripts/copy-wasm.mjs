import {cpSync,existsSync,mkdirSync} from 'node:fs';
const source='node_modules/@mediapipe/tasks-vision/wasm';
const target='public/mediapipe/wasm';
if(existsSync(source)) {mkdirSync(target,{recursive:true});cpSync(source,target,{recursive:true,force:true});console.log('Copied MediaPipe WASM locally');}
else console.warn('Missing WASM package; npm install first');
