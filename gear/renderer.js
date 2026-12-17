import * as T from './engine.js';
import { makeBody } from './body.js';
import { makeLens } from './lens.js';

// Optical centre is the origin. The complete assembly tumbles about its own centre.
export function buildViewer(canvas, snapshot=false) {
  const gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:snapshot});
  const camera=new T.PerspectiveCamera(25,1,20,800);
  const world=new T.Scene();
  const carrier=new T.Group();
  const kit=new T.Group();
  const body=makeBody(T), lens=makeLens(T);
  kit.add(body,lens);
  carrier.add(kit);world.add(carrier);
  const light=(c,i,x,y,z)=>{
    const source=new T.DirectionalLight(c,i);
    source.position.set(x,y,z);
    world.add(source);
  };
  world.add(new T.HemisphereLight(0xd9e7ff,0xd1a787,1.24));
  light(0xfffbf6,2.92,-4,7,5);
  light(0xb5d7ff,1.65,5,3,4);
  light(0x639eff,5.7,3,3,-3);
  light(0xa1d5ff,5.25,-5,5,-4);
  light(0xffb972,4.6,-1,-5,-4);
  function resize(width,height) {
    gpu.setSize(Math.round(width),Math.round(height),false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  function draw(state,{yaw=0,pitch=0,roll=0,fall=0,shrink=0,separation=0}={}) {
    const solo=state==='lens', fitted=state==='kit';
    body.visible=!solo;
    lens.visible=solo||fitted;
    lens.position.z=separation;
    kit.position.set(solo?0:17,solo?0:-6,solo?-35:fitted?-7:14);
    carrier.rotation.set((solo ? .21 : .305)+pitch,(solo?-.78:fitted?-.41:-.36)+yaw,(solo ? .33 : -.245)+roll,'ZXY');
    carrier.position.set(solo?0:fitted?5:0,4-fall,0);
    camera.position.z=(solo ? 294 : fitted ? 415 : 377)+shrink;
    gpu.render(world,camera);
  }
  return {resize,draw};
}
