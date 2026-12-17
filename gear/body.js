import { addDials } from './dials.js';

// Dimensions in millimetres. The RF flange is the XY plane at z=0.
export function makeBody(T) {
  const body = new T.Group();
  const pi=Math.PI, tau=2*pi;
  const surface=(color,roughness=.5,metalness=.15,options={})=>
    new T.MeshStandardMaterial({color,roughness,metalness,...options});
  const add=(geo,mat,x=0,y=0,z=0,parent=body)=>{
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  };
  const box=(x,y,z,w,h,d,r,mat,parent)=>add(new T.RoundedBoxGeometry(w,h,d,3,r),mat,x,y,z,parent);
  function disk(x,y,z,r,d,mat,parent) {
    const m=add(new T.CylinderGeometry(r,r,d,r>20?112:40),mat,x,y,z,parent);
    m.rotation.x=pi/2;
    return m;
  }
  function ring(r,R,z,mat,x=0,y=0,parent) {
    return add(new T.RingGeometry(r,R,112),mat,x,y,z,parent);
  }
  function torus(r,t,z,mat,x=0,y=0,parent) {
    return add(new T.TorusGeometry(r,t,8,r>20?112:36),mat,x,y,z,parent);
  }
  function canvas(w,h,draw){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return map;
  }
  function mark(x,y,z,w,h,paint,angle=0,parent=body) {
    const map=canvas(512,Math.max(96,Math.round(512*h/w)),paint);
    const m=add(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z,parent);
    m.rotation.x=angle;
    return m;
  }
  const label=(s,colour='#f2f3f6')=>(c,w,h)=>{
    c.fillStyle=colour;
    c.font='bold '+(1.12*h)+'px Arial';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(s,w/2,h*.54,w*.96);
  };

  // Seamless, pebbled elastomer. Derivatives in the bump map keep the grain
  // tied to the grip as it rotates in the key light.
  let seed=8874;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=canvas(512,512,(c,W,H)=>{
    const img=c.createImageData(W,H);
    const n=55, grid=Array.from({length:n*n},()=>[.1+.8*rand(),.12+.76*rand(),rand()]);
    for(let j=0;j<H;j++) for(let i=0;i<W;i++){
      const u=i*n/W,v=j*n/H;
      let a=8,b=8,r=0;
      for(let yy=Math.floor(v)-1;yy<=Math.floor(v)+1;yy++)for(let xx=Math.floor(u)-1;xx<=Math.floor(u)+1;xx++){
        const p=grid[(yy+n)%n*n+(xx+n)%n];
        const d=(xx+p[0]-u)**2+(yy+p[1]-v)**2;
        if(d<a){b=a;a=d;r=p[2]}else if(d<b)b=d;
      }
      const value=60+Math.min(1,(b-a)*6)*80+rand()*24+32*r-24*a;
      const k=(j*W+i)*4;
      img.data[k]=img.data[k+1]=img.data[k+2]=value;img.data[k+3]=255;
    }
    c.putImageData(img,0,0);
  });
  grain.colorSpace=T.NoColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const rough=surface(0x303136,.58,.12,{map:grain,bumpMap:grain,bumpScale:.73});
  const shell=surface(0x2c2d31,.47,.26);
  const base=surface(0x17181b,.53);
  const gasket=surface(0x0e0f12,.69);
  const band=surface(0x404247,.32,.65);
  const nickel=surface(0xd4d4d3,.32,.35);
  nickel.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', `
       #include <color_fragment>
       vec2 uvFace=gl_FragCoord.xy;
       float brush=fract(sin(dot(uvFace,vec2(25.8,14.17)))*429.31);
       diffuseColor.rgb*=.9+.15*brush;
    `);
  };
  const trim=surface(0x909399,.24,.64);
  const black=surface(0x17181c,.31,.37);
  const red=surface(0xb9181f,.32);
  const rubber=surface(0x1d1d22,.72);

  // Loft closed hand-drawn horizontal sections with shared normals.
  function loft(rings,mat,perimeter=320,N=156) {
    const vertices=[],uv=[],indices=[];
    rings.forEach((points,k)=>{
      const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),true,'centripetal');
      for(let j=0;j<=N;j++){
        const p=curve.getPoint(j/N);
        vertices.push(p.x,p.y,p.z);
        uv.push(j/N*perimeter/44,p.y/44);
        if(k>0 && j>0) {
          const i=k*(N+1)+j;
          indices.push(i-N-2,i-N-1,i, i,i-1,i-N-2);
        }
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    // Rings run clockwise in the XZ plan. Use end caps with separate normals.
    for(const idx of [0,rings.length-1]){
      const polygon=Array.from({length:N},(_,j)=>{
        const a=(idx*(N+1)+j)*3;return new T.Vector2(vertices[a],vertices[a+2]);
      });
      const faces=T.ShapeUtils.triangulateShape(polygon,[]);
      const cap=new T.BufferGeometry();
      const start=idx*(N+1)*3;
      cap.setAttribute('position',new T.Float32BufferAttribute(vertices.slice(start,start+N*3),3));
      cap.setAttribute('uv',new T.Float32BufferAttribute(uv.slice(idx*(N+1)*2,idx*(N+1)*2+N*2),2));
      cap.setIndex(faces.flatMap(f=>idx?[f[0],f[2],f[1]]:f));
      cap.computeVertexNormals();
      add(cap,mat);
    }
    return add(geo,mat);
  }
  // Front rim, shutter shoulder, side walls and rear taper. Gripping recess
  // follows the varying depth of the casting under the index finger.
  function hull(y,inset=0,grip=0,crown=0) {
    const a=-84.3+inset,b=48.2-inset, f=-9.1-inset,back=-42.5+inset;
    const g=15.85-grip-inset;
    const path=[
      [a,-18],[a,-4],[a+.5,g-9],[a+3,g-3],[a+9,g-.4],[-69,g],[-64,g-.4],
      [-59-inset,g-2],[-55.5-inset,g-6],[-52-inset,f+7],[-49-inset,f+2],[-45,f+.2],
      [-39,f],[-28,f-.1],[-20,f+.6],[0,f+1],[21,f+.6],[28,f-.1],[38,f-1.3],
      [b-4,f-2.7],[b-1,f-4],[b,f-8],[b,-24],[b-.4,back+5],[b-2,back+1],[b-7,back],
      [29,back],[0,back],[-23,back],[-48,back],[-67,back-.6],[-77,back-1],
      [a+2,back+1],[a,back+8],[a,-27]
    ];
    return path.map(([x,z])=>{
      let h=y;
      if(crown){
        const q=Math.max(0,Math.min(1,(z+7)/19));
        const fall=q*10+Math.max(0,Math.abs(x+18)-54)*.21;
        h-=crown*fall;
      }
      return [x,h,z];
    });
  }
  loft([hull(-35.04,1.5),hull(-34.9,.68),hull(-34.35,.25),hull(-32.5,.21)],base);
  loft([hull(-32.64,.55),hull(-32.2,.06),hull(-31.6),hull(-18),hull(3,0,.65),hull(14,0,1.62),
    hull(19,0,1.85),hull(22,0,1.2),hull(24,0,.16),hull(24.2,.2,.12)],rough);
  loft([hull(24.08,.3,.1),hull(24.36,.05,0),hull(25.8,.04,.1,.02),hull(30,.27,1.3,.24),
    hull(34,1,3.2,.56),hull(36,1.7,5,.72),hull(37.15,2.55,8,.92),hull(37.4,3.5,9,1)],shell);
  // Flat upper plates below the control wheels.
  box(-42.4,35.7,-27.8,59,3.4,24,1.65,shell);
  box(27.7,35.7,-28.9,27.5,3.4,23,1.6,shell);
  box(-13,-4.1,-43.75,105,58,5.8,2.2,base);
  box(-13,-4.4,-46.3,98,53,2.1,1.02,rubber);

  // Viewfinder housing narrows toward the flash shoe.
  function finder(y,w,z) {
    return [[-w,-19],[-w,z-5],[-w+1,z-2],[-w+4,z-.68],[-10,z-.2],[0,z],[10,z-.2],[w-4,z-.68],
      [w-1,z-2],[w,z-5],[w,-19],[w,-37],[w-1,-42],[w-4,-45],[0,-45],[-w+4,-45],[-w+1,-42],[-w,-37]].map(([x,d])=>[x,y,d]);
  }
  loft([finder(27,21,-2),finder(34,20.8,-1.85),finder(38.3,19.7,-2.6),finder(45,16.5,-6.4),finder(47.3,14,-8.6),finder(48.03,12.3,-10.8)],shell,155,92);
  box(0,31,-46.7,41,30,12.7,5,rubber);
  box(0,31,-52,34,23,4.15,1.95,gasket);
  const logo=new Path2D('M53 3L49 18Q38 5 32 4C23 3 16 11 18 24C20 37 33 44 43 39Q48 37 53 31L56 34Q49 48 32 49C15 50 2 41 1 27C0 11 15 0 32 0Q43 0 53 3ZM55 17C66 10 78 10 85 13Q92 15 94 22L100 47H84L83 43C75 50 59 51 56 42Q52 30 79 26L78 22C76 13 64 16 58 21ZM80 30C69 33 69 42 76 42Q80 42 82 39ZM99 17L115 12L116 16Q127 9 135 12Q142 13 144 22L150 47H134L128 23Q126 16 117 21L123 47H107L101 19ZM167 11C181 11 191 19 192 29C193 40 184 49 170 49C156 49 146 41 146 30C146 19 156 11 167 11ZM165 15C159 15 161 25 163 32Q166 45 173 45C179 45 177 35 175 28Q171 15 165 15ZM190 17L206 12L207 16Q218 9 226 12Q233 13 235 22L241 47H225L219 23Q217 16 208 21L214 47H198L192 19Z');
  mark(0,41.67,-3.78,24.4,4.96,(c,w,h)=>{
    c.scale(w/241,h/49);c.fillStyle='#fafafa';c.fill(logo,'evenodd');
  },-.51);
  // Markings and controls on the front.
  mark(33.8,29.2,-8.85,11.5,4.85,(c,w,h)=>{
    c.lineWidth=18;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#e7ebf2';
    c.scale(w/512,h/198);
    c.stroke(new Path2D('M155 16 H52 Q18 16 18 51V145Q18 180 52 180H155 M18 97H140 M197 56Q197 16 237 16H298Q336 16 336 56V142Q336 180 298 180H237Q197 180 197 142Z M491 16H408Q375 16 375 53V62Q375 96 408 96H463Q496 96 496 130V146Q496 179 463 179H375'));
  },-.17).rotation.y=.13;
  box(37.7,17.1,-10.25,7.8,7.7,2.1,1,black).rotation.y=.14;
  mark(37.7,17.1,-9.13,6.55,4.92,label('R8')).rotation.y=.14;
  box(37.5,.1,-9.4,14,16.5,3.4,1.6,gasket);
  box(37.5,.1,-8.2,12,14.5,3.2,1.57,black);
  disk(-38.8,32.1,-9.04,2.6,.82,gasket);
  disk(-38.8,32.1,-8.55,2.15,.3,surface(0x59493d,.18,.3));
  torus(2.23,.24,-8.4,black,-38.8,32.1);
  for(const x of [-25,25])disk(x,33.5,-9.16,.64,1.45,gasket);

  // Shutter socket and the front control dial.
  const shutter=new T.Group();
  shutter.position.set(-63,32.2,10.4);shutter.rotation.x=-.66;
  body.add(shutter);
  disk(0,0,-1.6,6.35,3.9,shell,shutter);
  disk(0,0,.5,5.6,.63,gasket,shutter);
  disk(0,0,.85,4.94,.72,black,shutter);
  torus(5.74,.28,.74,band,0,0,shutter);
  add(new T.SphereGeometry(1,32,14),black,0,0,1.05,shutter).scale.set(4.89,4.89,.95);
  const top=(x,y,z,r,d,m)=>{
    const a=disk(x,y,z,r,d,m);a.rotation.x=0;return a;
  };
  top(-49.2,37.5,-14.8,4.45,1.12,base);
  top(-49.2,38.14,-14.8,3.38,.72,black);
  top(-49.2,38.56,-14.8,1.26,.3,red);
  top(-56.9,35.95,1.2,2.56,2.5,base);
  top(-56.9,37.22,1.2,2.06,.67,black);
  mark(-63.7,37.68,1.4,6.2,2.1,label('M-Fn'),-pi/2);
  box(-66,36.6,-4.6,18.1,2.4,6.4,1.18,base);
  disk(-66,32.64,-4.6,8.65,4.05,black);
  for(let k=-11;k<=11;k++){
    const a=k*.095;
    box(-66+8.61*Math.sin(a),32.64+8.61*Math.cos(a),-4.6,.33,.5,4,.12,band).rotation.z=-a;
  }
  for(const side of [-1,1]){
    const x=side===1?46.6:-82.7;
    box(x,34.8,-26.8,4.6,5.4,17.5,2,gasket);
    box(x+side*1.46,34.82,-26.8,2.83,2.75,15.5,1.28,band);
    box(x+side*1.9,34.8,-26.8,2.1,1.89,12.8,.92,base);
  }
  // Flexible port covers on the exposed side.
  for(const [z,y,d,h,text] of [[-17,13,9,15,''],[-17,-16,10,28,'MIC'],[-28,-6,10,39,'HDMI']]){
    box(48.03,y,z,1.16,h+.55,d+.66,.55,gasket);
    box(48.36,y,z,1.03,h,d,.5,rubber);
    if(text){
      const m=mark(48.92,y,z,7,2.2,label(text,'#07080a'));
      m.rotation.y=pi/2;
      if(text==='HDMI')m.rotateZ(-pi/2);
    }
  }
  for(const y of [-17,17])disk(-78,y,-42,1.42,1.7,black);
  addDials(T,body);

  // Machined flange, lens lock, contacts and full-frame sensor.

  const radial=(a,b,c,d,m)=>add(new T.CylinderGeometry(a,b,d-c,128,1,true),m,0,0,(c+d)*.5).rotateX(pi/2);
  const cavity=surface(0x0b0b10,.65,.16,{side:T.DoubleSide});
  radial(34.38,34.28,-10,-3.4,shell);
  ring(26.3,34.38,-3.4,black);
  radial(33.52,33.57,-3.4,-2,band);
  radial(33.34,33.38,-2,0,nickel);
  radial(26.38,24.67,-7.38,-.4,cavity);
  for(let i=0;i<9;i++)torus(25.79+i*.05,.29,-6.5+i*.65,cavity);
  disk(0,0,-7.18,26.5,.54,cavity);
  for(const [start,arc] of [[.26,.59],[1.97,.83],[3.18,.63],[5.43,.61]]) {
    add(new T.RingGeometry(25.5,26.95,42,1,start,arc),trim,0,0,-.19);
  }
  ring(26.82,33.35,0,nickel);
  ring(26.48,26.82,.07,trim);
  radial(26.55,25.3,-.71,0,trim);
  torus(33.23,.125,.015,trim);
  torus(32.84,.072,.02,band);
  torus(26.7,.105,.07,trim);
  torus(32.44,.035,.05,trim);
  box(0,0,-6.34,39.4,26.05,.36,.17,trim);
  box(0,0,-6.01,37.6,25,.26,.12,black);
  const sensor=new T.ShaderMaterial({
    vertexShader:'varying vec2 tex; varying vec3 eye; void main(){tex=uv; eye=normalize(normalMatrix*vec3(0.,0.,1.)); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 tex;varying vec3 eye;
      void main(){
        vec2 uv=tex-.5;
        float angle=dot(uv,vec2(.57,.36))+eye.x*.39+eye.y*.38;
        vec3 c=vec3(.012,.077,.105)+vec3(.01,.20,.19)*exp(-7.*pow(abs(angle+.23),2.));
        c+=vec3(.11,.17,.32)*smoothstep(-.19,-.13,angle)*exp(-5.*abs(angle+.13));
        c+=vec3(.20,.05,.15)*smoothstep(.08,.48,angle);
        c+=vec3(.14,.11,.27)*exp(-35.*abs(angle+.09));
        c+=vec3(.012,.045,.07)*(1.-uv.y);
        c*=1.-.69*length(uv);
        c*=.56+.44*smoothstep(0.,.083,.5-max(abs(uv.x),abs(uv.y)));
        gl_FragColor=vec4(c,1.);
      }`
  });
  add(new T.PlaneGeometry(35.9,23.9),sensor,0,0,-5.86);
  box(0,29.86,.13,1.45,3.3,.54,.23,red);
  for(const a of [38,142,212,270,328]){
    const x=Math.cos(a*pi/180)*29.92,y=Math.sin(a*pi/180)*29.92;
    disk(x,y,.03,1.73,.18,base);
    disk(x,y,.145,1.42,.19,trim);
    for(const turn of [0,pi/2])box(x,y,.291,2.08,.46,.11,.043,base).rotation.z=a*.12+turn;
  }
  disk(29.7,0,.07,1.32,.35,band);
  disk(29.7,0,.31,.97,.29,nickel);
  const gold=surface(0xe6b45e,.25,.54);
  for(let j=0;j<12;j++){
    const a=(j-5.5)*.104;
    disk(Math.sin(a)*22.7,-Math.cos(a)*22.7,-4.77,.57,4.32,gold);
  }
  return body;
}
