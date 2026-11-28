import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import simdLoader from '/node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js?url';
import simdBinary from '/node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm?url';
import basicLoader from '/node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.js?url';
import basicBinary from '/node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_nosimd_internal.wasm?url';
import { analyzeHand } from '/src/gestures/landmarks.js';

const simd = await FilesetResolver.isSimdSupported();
const fileset = await FilesetResolver.forVisionTasks('/node_modules/@mediapipe/tasks-vision/wasm');
const model = await HandLandmarker.createFromOptions(fileset, {
  baseOptions: {
    modelAssetPath: '/models/hand_landmarker.task',
    delegate: 'CPU',
    ...(simd ? { wasmLoaderPath: simdLoader, wasmBinaryPath: simdBinary } : { wasmLoaderPath: basicLoader, wasmBinaryPath: basicBinary }),
  },
  runningMode: 'IMAGE', numHands: 1,
});
const d=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y,x.z-y.z);
const ang=(x,y,z)=>{const u={x:x.x-y.x,y:x.y-y.y,z:x.z-y.z},v={x:z.x-y.x,y:z.y-y.y,z:z.z-y.z};const n1=Math.hypot(u.x,u.y,u.z)||1,n2=Math.hypot(v.x,v.y,v.z)||1;return Math.acos(Math.max(-1,Math.min(1,(u.x*v.x+u.y*v.y+u.z*v.z)/(n1*n2))));};
const crossing=(tb,tt,ib,it)=>{const tx=tt.x-tb.x,ty=tt.y-tb.y,ix=it.x-ib.x,iy=it.y-ib.y,dx=ib.x-tb.x,dy=ib.y-tb.y;const det=tx*iy-ty*ix;if(Math.abs(det)<1e-6)return null;return {thumb:(dx*iy-dy*ix)/det,index:(dx*ty-dy*tx)/det};};
window.__probe=[];
for (const name of ['live-heart','live-photo']) {
  const img = new Image();
  img.src = '/.qa/' + name + '.png';
  await img.decode();
  const res = model.detect(img);
  const a = analyzeHand(res, img.naturalWidth / img.naturalHeight);
  const p=res.worldLandmarks?.[0];
  let raw=null;
  if(p){
    const palm=(d(p[0],p[9])+d(p[5],p[17]))*.5;
    const s=res.landmarks[0].map(q=>({x:q.x*(img.naturalWidth/img.naturalHeight),y:q.y,z:q.z*(img.naturalWidth/img.naturalHeight)}));
    const pspan=(Math.hypot(s[0].x-s[9].x,s[0].y-s[9].y)+Math.hypot(s[5].x-s[17].x,s[5].y-s[17].y))*.5;
    const sep=(i,j)=>Math.hypot(s[i].x-s[j].x,s[i].y-s[j].y)/Math.max(.01,pspan);
    const ux=p[4].x-p[2].x, uy=p[4].y-p[2].y, uz=p[4].z-p[2].z;
    const vx=p[8].x-p[5].x, vy=p[8].y-p[5].y, vz=p[8].z-p[5].z;
    const un=Math.hypot(ux,uy,uz)||1, vn=Math.hypot(vx,vy,vz)||1;
    const thumbIndexAngle=Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy+uz*vz)/(un*vn))));
    raw={
      hands:res.landmarks?.length??0,
      screenPinch:+(Math.hypot(s[4].x-s[8].x,s[4].y-s[8].y)/pspan).toFixed(3),
      worldPinch:+(d(p[4],p[8])/palm).toFixed(3),
      thumbReach:+(d(p[4],p[5])/palm).toFixed(3),
      indexReach:+(d(p[5],p[8])/palm).toFixed(3),
      indexPip:+ang(p[5],p[6],p[7]).toFixed(2),
      indexDip:+ang(p[6],p[7],p[8]).toFixed(2),
      thumbBend:+ang(p[2],p[3],p[4]).toFixed(2),
      thumbAbove:+((p[4].y-p[5].y)/palm).toFixed(3),
      sep37:+sep(3,7).toFixed(3),
      sep36:+sep(3,6).toFixed(3),
      cross:crossing(s[2],s[4],s[6],s[8]),
      baseCross:crossing(s[2],s[4],s[5],s[6]),
      thumbIndexAngle:+thumbIndexAngle.toFixed(2),
      fingers:[5,9,13,17].map(m=>({
        pip:+ang(p[m],p[m+1],p[m+2]).toFixed(2),
        dip:+ang(p[m+1],p[m+2],p[m+3]).toFixed(2),
        reach:+(Math.hypot(p[m].x-p[m+3].x,p[m].y-p[m+3].y,p[m].z-p[m+3].z)/palm).toFixed(2),
      })),
    };
  }
  window.__probe.push({
    name, w:img.naturalWidth, h:img.naturalHeight, facing:a&&+a.facing.toFixed(2),
    heart:a?.heart, fist:a?.fist, open:a?.open,
    contact:a?.indexPinchContact, released:a?.indexPinchReleased,
    indexPinch:a&&+a.indexPinch.toFixed(3), raw,
  });
}
window.__done=true;
