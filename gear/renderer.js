import * as T from './engine.js';
import { makeBody } from './body.js?v=glass1';
import { makeLens } from './lens.js?v=glass1';
import { makeFlash } from './flash.js?v=glass1';
import { makeFilter } from './filter.js?v=glass1';

// Linear HDR studio panorama. Grazing reflections are rectangular silk
// panels, separated by dark flags so machined edges retain their shape.
function studio(gpu) {
  const width=512,height=256, pixels=new Float32Array(width*height*4);
  const panels=[
    [-.74,.83,.46,.76,.38,5.4,5.3,5.12],
    [.83,.18,.59,.13,.78,2.9,3.3,4.1],
    [-.97,.25,-.82,.22,.87,4.5,5.4,6.9],
    [.25,1,-.49,.88,.19,6.4,6.65,7.1],
    [.52,-.64,-.6,.71,.085,4.7,3.2,2.2],
    [-.63,-.1,1,.52,.048,.65,.74,.91],
    [1,.12,-.26,.04,.83,5.1,5.7,6.9]
  ].map(([x,y,z,w,h,r,g,b])=>{
    const n=new T.Vector3(x,y,z).normalize();
    const u=new T.Vector3(n.z,0,-n.x).normalize();
    const v=new T.Vector3().crossVectors(n,u);
    return {n,u,v,w,h,r,g,b};
  });
  const d=new T.Vector3();
  for(let y=0;y<height;y++){
    const el=((y+.5)/height-.5)*Math.PI, horizontal=Math.cos(el);
    for(let x=0;x<width;x++){
      const az=((x+.5)/width-.5)*Math.PI*2;
      d.set(horizontal*Math.cos(az),Math.sin(el),horizontal*Math.sin(az));
      const i=4*(y*width+x), fill=.035+.12*Math.max(0,d.y);
      let r=fill,g=fill,b=fill*1.09;
      for(const p of panels){
        const l=d.dot(p.n);
        if(l<.3)continue;
        const u=Math.abs(d.dot(p.u)/(l*p.w)),v=Math.abs(d.dot(p.v)/(l*p.h));
        if(u>1.05||v>1.05)continue;
        const a=Math.min(1,(1.05-Math.max(u,v))*14)*(1-.32*v*v);
        r+=a*p.r;g+=a*p.g;b+=a*p.b;
      }
      pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=1;
    }
  }
  const map=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.FloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  const pmrem=new T.PMREMGenerator(gpu);
  const env=pmrem.fromEquirectangular(map);
  map.dispose();pmrem.dispose();
  return env.texture;
}
export function buildViewer(canvas,snapshot=false) {
  const gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:snapshot});
  gpu.toneMapping=T.NeutralToneMapping;
  gpu.toneMappingExposure=1.28;
  const camera=new T.PerspectiveCamera(25,1,20,850);
  const world=new T.Scene();
  if(gpu.extensions.has('EXT_color_buffer_float')){
    world.environment=studio(gpu);
    world.environmentIntensity=.86;
  }
  const carrier=new T.Group(), mount=new T.Group(), kit=new T.Group();
  const body=makeBody(T), lens=makeLens(T);
  let flash,filter;
  kit.add(body,lens);mount.add(kit);carrier.add(mount);world.add(carrier);
  function light(c,i,x,y,z){
    const source=new T.DirectionalLight(c,i);
    source.position.set(x,y,z).multiplyScalar(48);
    world.add(source);
    return source;
  }
  world.add(new T.HemisphereLight(0xe3ecff,0xffdbc4,world.environment ? .69 : 1.6));
  const key=light(0xfff8ed,2.35,-4,6,5);
  light(0xd2e3ff,.76,5,1,4);
  light(0xa9caff,3.4,4,4,-4);
  light(0xe8eeff,2.1,-6,4,-5);
  light(0xffc28d,1.5,0,-3,-5);
  // Shadows from the front control rings, shoe and dials are cast in model space.
  if(snapshot||!matchMedia('(pointer: coarse)').matches){
    gpu.shadowMap.enabled=true;
    gpu.shadowMap.type=T.PCFSoftShadowMap;
    key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-113,right:113,top:113,bottom:-113,near:185,far:620});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias=.21;key.shadow.bias=-.00022;key.shadow.radius=2.5;
  }
  const finish=model=>{
    if(gpu.shadowMap.enabled)model.traverse(part=>{
      if(!part.isMesh||part.material?.transparent||part.material?.isMeshBasicMaterial)return;
      part.castShadow=part.receiveShadow=true;
    });
    return model;
  };
  finish(kit);
  function resize(width,height){
    gpu.setSize(Math.round(width),Math.round(height),false);
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
  }
  const center=new T.Vector3();
  function draw(state,{yaw=0,pitch=0,roll=0,fall=0,shrink=0,separation=0,density=.35,lamp=false}={}){
    const solo=state==='lens', fitted=state==='kit', bulb=state==='flash', ring=state==='filter';
    if(bulb&&!flash){
      flash=finish(makeFlash(T));
      new T.Box3().setFromObject(flash).getCenter(center);
      flash.position.sub(center);mount.add(flash);
    }
    if(ring&&!filter){
      filter=finish(makeFilter(T));
      mount.add(filter);
    }
    if(flash){flash.visible=bulb;if(bulb)flash.userData.setLamp?.(lamp)}
    if(filter){filter.visible=ring;if(ring)filter.userData.setDensity?.(density)}
    kit.visible=!bulb&&!ring;
    body.visible=!solo;
    lens.visible=solo||fitted;
    lens.position.z=separation;
    kit.position.set(solo?0:17,solo?0:-6,solo?-35:fitted?-7:14);
    const [rx,ry,rz,distance]=bulb?[.12,-.66,-.15,432]:ring?[.33,-.68,.24,222]:
      solo?[.21,-.78,.33,294]:fitted?[.305,-.41,-.245,424]:[.305,-.36,-.245,382];
    carrier.rotation.set(rx+pitch,ry+yaw,rz+roll,'ZXY');
    carrier.position.set(fitted?5:0,(bulb||ring?0:4)-fall*(ring ? .48 : 1),0);
    camera.position.z=distance+shrink*(ring ? .35 : bulb ? .25 : .55);
    gpu.render(world,camera);
  }
  return {resize,draw};
}
