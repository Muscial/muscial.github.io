/** Godox V1 mid C. Dimensions in mm, head at the 0° detent. */
export function makeFlash(T) {
  const flash=new T.Group(), p=Math.PI, tau=p*2;
  function group(parent,x,y,z) {
    const g=new T.Group();
    parent.add(g); g.position.set(x,y,z); return g;
  }
  const head=group(flash,0,32,-21);
  const body=group(flash,0,-20,-22);
  body.rotation.x=.103;
  function mesh(g,geo,mat,x=0,y=0,z=0) {
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z); g.add(m); return m;
  }
  const box=(g,m,x,y,z,w,h,d,r=.24)=>mesh(g,new T.RoundedBoxGeometry(w,h,d,r>2?4:1,r),m,x,y,z);
  function disc(g,m,x,y,z,r,h,axis='z',n=48) {
    const a=mesh(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
    if(axis==='x') a.rotation.z=p/2;
    if(axis==='z') a.rotation.x=p/2;
    return a;
  }
  function lathe(g,m,contour,y=0,z=0,vertical=false) {
    const a=mesh(g,new T.LatheGeometry(contour.map(pt=>new T.Vector2(...pt)),112),m,0,y,z);
    if(!vertical) a.rotation.x=p/2;
    return a;
  }
  const finish=(color,roughness=.5,metalness=.14,opt={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opt});
  const ink=(map,transparent=false)=>new T.MeshBasicMaterial({map,transparent,depthWrite:!transparent,toneMapped:false});
  function texture(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);
    map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
    return map;
  }
  function decal(g,x,y,z,w,h,draw) {
    const map=texture(384,Math.round(384*h/w),draw);
    return mesh(g,new T.PlaneGeometry(w,h),ink(map,true),x,y,z);
  }
  function text(ctx,str,x,y,sz,c='#ebecf1',bold=600) {
    ctx.font=bold+' '+sz+'px Arial,sans-serif';
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=c;
    ctx.fillText(str,x,y);
  }
  let seed=672;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=texture(384,384,(ctx,w,h)=>{
    const b=ctx.createImageData(w,h);
    for(let i=0;i<b.data.length;i+=4) {
      const v=143+rand()*110;
      b.data[i]=b.data[i+1]=b.data[i+2]=v; b.data[i+3]=255;
    }
    ctx.putImageData(b,0,0);
  });
  grain.colorSpace=T.NoColorSpace;
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const shell=finish(0x222328,.51,.25,{bumpMap:grain,bumpScale:.065});
  const grip=finish(0x333439,.57,.09,{map:grain,bumpMap:grain,bumpScale:.41});
  const band=finish(0x18191d,.43,.33);
  const key=finish(0x313237,.52,.18);
  const slot=finish(0x08080a,.74,.05);
  const gunmetal=finish(0x424248,.31,.58);
  const silver=finish(0xc3c4c4,.28,.48);
  const gold=finish(0xe6b974,.26,.58);
  const piano=finish(0x111217,.21,.32);
  const rubber=finish(0x1b1c21,.63,.08);
  // Loft a stack of rounded sections. The hinge's short oval blends into
  // a round reflector. The control housing has a much softer lower edge.
  function loft(g,m,sections) {
    const pos=[],uv=[],idx=[],steps=18,n=4*(steps+1);
    sections.forEach(([z,w,h,r],j)=>{
      for(let q=0;q<4;q++) for(let i=0;i<=steps;i++) {
        const a=(q+i/steps)*p/2;
        pos.push((w-r)*(q===0||q===3?1:-1)+Math.cos(a)*r,(h-r)*(q<2?1:-1)+Math.sin(a)*r,z);
        uv.push(pos[pos.length-3]/45+pos[pos.length-2]/46,z/55);
        if(!j)continue;
        const k=pos.length/3-1, b=(k+1)%n?k+1:k-n+1;
        idx.push(k-n,b-n,k,k,b-n,b);
      }
    });
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(idx); geom.computeVertexNormals();
    return mesh(g,geom,m);
  }
  // Bounce mechanism and flared head.
  const profile=[
    [-17,.01,.01,.01],[-16.9,26,1,.9],[-16.5,29,4,3.9],[-15,30.8,8,5],[-12,31.6,12,6],
    [-8,32,15.3,6],[-4,32.2,17,6.2],[0,32.3,18.1,6.5],[8,32.8,19.8,7.4],[16,33.3,22.6,9.3],
    [25,33.8,26.4,13.6],[34,34.3,29.9,18.8],[43,34.8,32.8,25],[51,35.15,34.4,31],
    [56,35.3,35.1,34.3],[57.5,35.3,35.3,35.3],[58,34.85,34.85,34.85]
  ];
  loft(head,shell,profile);
  function flank(y,z) {
    const edge=([,w,h,r])=>w-r+Math.sqrt(Math.max(0,r*r-Math.max(0,Math.abs(y)-h+r)**2));
    const j=profile.findIndex(pt=>pt[0]>=z),a=profile[j-1],b=profile[j];
    return edge(a)+(edge(b)-edge(a))*(z-a[0])/(b[0]-a[0]);
  }
  const hinge=group(head,0,0,-1);
  disc(hinge,band,0,0,0,16.78,50,'x',96);
  disc(hinge,slot,0,0,0,16.86,.48,'x',96);
  for(const s of [-1,1]) {
    disc(hinge,slot,s*24.6,0,0,16.91,.73,'x',96);
    const side=group(head,s*32.3,0,0);
    side.rotation.y=s*p/2;
    // Extended D-section grip, with an inset pivot plug.
    for(const [mat,depth,r] of [[slot,.48,13.25],[grip,.79,12.5]]) {
      const panel=new T.PlaneGeometry(1,1,24,48);
      const {position:pos,uv}=panel.attributes;
      for(let i=0;i<pos.count;i++){
        const t=.5-s*pos.getX(i), a=pos.getY(i)*p;
        const y=r*Math.sin(a), z=56.9*t-r*Math.cos(a)*(1-t);
        const x=flank(y,z)-32.3;
        const bevel=Math.min(1,Math.cos(a)*4,t*25,(1-t)*25);
        const edge=(1-bevel)*(mat===slot?1.35:.32);
        pos.setXYZ(i,-s*z,y,x+depth-edge);
        uv.setXY(i,z/53,y/40);
      }
      panel.computeVertexNormals();
      mesh(side,panel,mat);
    }
    disc(side,slot,0,0,.69,10.49,.82).rotation.set(p/2,s*.057,0,'YXZ');
    disc(side,rubber,0,0,.96,10.18,.46).rotation.set(p/2,s*.057,0,'YXZ');
  }
  for(const [n,a] of [0,30,45,60,75,90,120].entries()){
    const tick=group(hinge,-21.2,0,0); tick.rotation.x=(a+2)*p/180;
    box(tick,slot,-1.4,0,-16.82,2.25,.35,.13,.03);
    decal(tick,1.16,0,-16.86,3.8,2.45,(c,w,h)=>text(c,a,w/2,h/2,h,'#88888c')).rotation.y=p;
  }
  // Silkscreen on the sloping upper shell.
  decal(head,0,21.91,13.2,17,7,(c,w,h)=>{
    c.transform(1,0,-.09,1,12,0);
    text(c,'V1',125,85,166);
    text(c,'mid',315,44,68); text(c,'Ⓒ',316,116,84);
  }).rotation.set(-p/2+.34,p,0,'YXZ');
  lathe(head,slot,[[0,57.45],[35,57.45],[35,58.4],[0,58.4]]);
  lathe(head,band,[[34.8,58.1],[35.57,58.2],[35.93,58.57],[36,59.2],[36,65.5],[35.89,66.24],[35.53,66.62],[35.21,66.73],[34.96,66.54],[34.98,65.72],[31,65.72],[31,57.9]]);
  lathe(head,grip,[[34.95,65.61],[34.83,66.32],[34.68,66.42],[31.46,66.42],[31.1,66.16],[31,65.46]]);
  lathe(head,gunmetal,[[31.23,65.35],[31.15,66.1],[30.9,66.16],[30.4,65.21],[30.1,64.2]]);
  for(let i=0;i<4;i++){
    const screw=group(head,0,0,0);
    screw.rotation.z=(i+.5)*p/2;
    disc(screw,slot,0,33.06,66.44,1.19,.09);
    disc(screw,band,0,33.06,66.49,.91,.12);
    for(const a of [0,p/2])box(screw,slot,0,33.06,66.57,1.3,.29,.09,.04).rotation.z=a+.24;
    if(i%2===0){
      const rim=group(head,0,0,0);rim.rotation.z=i*p/2;
      mesh(rim,new T.CylinderGeometry(36.05,36.05,2.87,40,1,true,-.43,.86),slot,0,0,61.93).rotation.x=-p/2;
      mesh(rim,new T.CylinderGeometry(36.08,36.08,1.77,40,1,true,-.413,.826),band,0,0,61.93).rotation.x=-p/2;
    }
  }
  // Lenticular face. A radial prism pattern modulates the fine concentric
  // ridges. A second height field responds to the studio lights on rotation.
  const optic=texture(768,768,(c,w,h)=>{
    const b=c.createImageData(w,h);
    for(let j=0,k=0;j<h;j++) for(let i=0;i<w;i++,k+=4) {
      const x=(i-w/2)/(w/2),y=(j-h/2)/(h/2),r=Math.hypot(x,y),a=Math.atan2(y,x);
      const edge=1-Math.pow(Math.min(1,r),9)*.27;
      const f=r*341, u=Math.cos(a*4+.52), v=Math.cos(a*8-.1);
      const facets=Math.sin(a*Math.round(36+125*r)+Math.floor(f/tau)*.5);
      const base=205+13*u+9*v-34*r+12*Math.cos(a*2+1.9)+13*Math.cos(r*8-1);
      const value=(base+18*Math.sin(f)+12*Math.sin(2*f)+18*facets+12*rand())*edge;
      b.data[k]=value+3; b.data[k+1]=value+1; b.data[k+2]=value-3; b.data[k+3]=255;
    }
    c.putImageData(b,0,0);
  });
  const ridges=texture(768,768,(c,w,h)=>{
    c.lineWidth=2.5; c.strokeStyle='white';
    for(let i=1;i<55;i++){c.beginPath();c.arc(w/2,h/2,i*7.07,0,tau);c.stroke();}
  });
  ridges.colorSpace=T.NoColorSpace;
  mesh(head,new T.CircleGeometry(31.06,128),finish(0xf9f9f9,.36,.06,{map:optic,bumpMap:ridges,bumpScale:.17,emissive:0x656364,emissiveMap:optic}),0,0,64.96);
  lathe(head,silver,[[3.5,64.93],[3.24,65.55],[2.89,65.63],[2.04,65.04],[0,65.04]],-26.37);
  const led=finish(0xfff6d9,.23,.07),die=finish(0xf4cb72,.3);
  disc(head,led,0,-26.37,65.26,1.67,.32);
  box(head,die,0,-26.37,65.51,1.53,1.41,.21);
  mesh(head,new T.SphereGeometry(2.15,32,18),finish(0xe7edfc,.13,.18,{transparent:true,opacity:.23}),0,-26.37,65.3).scale.z=.49;
  // Model the separate continuous LED. The falloff is bound to the lens,
  // so it disappears behind the head when viewed from the rear.
  const haloMap=texture(256,256,(c,w,h)=>{
    const glow=c.createRadialGradient(128,128,3,128,128,128);
    glow.addColorStop(0,'#fff9e9');
    glow.addColorStop(.11,'#ffebbaef');
    glow.addColorStop(.25,'#ffc76992');
    glow.addColorStop(.57,'#ffb04537');
    glow.addColorStop(1,'#ffa13e00');
    c.fillStyle=glow;c.fillRect(0,0,w,h);
  });
  const halo=mesh(head,new T.PlaneGeometry(31,31),new T.MeshBasicMaterial({
    map:haloMap,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false
  }),0,-26.37,66.8);
  halo.renderOrder=2;
  flash.userData.setLamp=on=>{
    halo.visible=!!on;
    led.emissive.setHex(on?0xffdc93:0);
    die.emissive.setHex(on?0xfff7e6:0);
  };
  flash.userData.setLamp(false);

  box(flash,slot,0,10.17,-20,46,2.4,29,1.14);
  box(flash,band,0,13.1,-20,46.5,5.2,29,2.35);
  // Main body and battery door.
  loft(body,shell,[
    [-30.5,.1,.1,.09],[-30.35,23,13,6],[-29.86,26,16,7],[-28,28.7,18.5,7.4],[-25,30.55,20,7.3],
    [-21,31.49,20.71,7],[-17,31.76,21,6.5],[-10,31.8,21,6],[26,31.8,21,5.8],
    [29.5,31.76,20.94,5.8],[29.97,31.48,20.6,5.63],[30.1,31.08,20.2,5.32],[30.18,.1,.1,.09]
  ]).rotation.x=-p/2;
  for(const s of [-1,1]){
    const side=group(body,31.76*s,0,0);
    side.rotation.y=s*p/2;
    box(side,slot,0,6.44,0,.45,46,.15,.07);
    if(s===-1){
      box(side,slot,0,-.6,0,29.38,44.9,.26,.11);
      box(side,rubber,0,-.6,.14,28.66,44.1,.42,.2);
      for(let u=-1;u<=1;u++)for(let v=-2;v<=2;v++)
        disc(side,grip,4.2*u,4.2*v-3.2,.33,.77,.36,'z',14);
    }else{
      disc(side,slot,8,13,0,2.59,.51);
      disc(side,gunmetal,8,13,.29,1.78,.21);
      disc(side,slot,8,13,.42,1.32,.21);
      box(side,slot,8,2,.09,3.86,10.4,.65,.32);
      box(side,gunmetal,8,2,.46,.77,7.6,.18,.08);
    }
  }
  box(body,grip,0,3.1,20.34,51.7,52,1.68,.81);
  box(body,rubber,0,-6,21.03,32,31,.53,.255);
  decal(body,0,2,21.36,27.4,8,(c,w,h)=>{
    c.strokeStyle='#e4e4e5';c.lineWidth=14;c.lineCap='square';
    for(const x of [122,196,270]) { c.beginPath();c.ellipse(x,64,28,29,0,0,tau);c.stroke(); }
    c.beginPath();c.moveTo(224,64);c.lineTo(224,13);c.moveTo(311,37);c.lineTo(358,92);c.moveTo(358,37);c.lineTo(311,92);c.stroke();
    c.save(); c.translate(47,64); c.rotate(-.91);
    c.beginPath(); c.moveTo(32,-29);c.lineTo(0,-29);c.arc(0,0,29,-p/2,-2*p,true);
    c.lineTo(29,-3); c.lineTo(1,-3); c.stroke();c.restore();
  });
  box(body,slot,0,-17,21.22,20.73,8.87,.81,.4);
  box(body,finish(0x43060a,.19,.3),0,-17,21.57,20.1,8.41,.96,.46);
  const rear=group(body,0,0,-21);rear.rotation.y=p;
  box(rear,band,0,8.06,-.22,56,40.5,1.71,.84);
  box(rear,piano,0,8.06,.32,55.48,39.87,1.24,.59);
  const lcd=texture(512,384,(c,w,h)=>{
    const bg=c.createLinearGradient(22,0,w,h);
    bg.addColorStop(0,'#222736');bg.addColorStop(1,'#080a11');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    text(c,'CH 12   ◩    ϟ H   ◖))',356,30,21,'#dce3ea');
    c.strokeStyle='white'; c.lineWidth=3;c.strokeRect(450,21,33,17);
    c.fillStyle='#edfff2';for(let i=0;i<3;i++) c.fillRect(453+i*10,24,6,11);
    text(c,'−',56,140,56);text(c,'+',455,140,50);
    text(c,'+0.3',256,140,96,'#74df8d');
    c.fillStyle='#eecb4b';c.fillRect(46,207,421,6);
    for(const [i,f] of ['0.5','1','2','4','9','18 m'].entries()) text(c,f,43+i*82,256,22,'#aeb8c2',400);
    c.fillStyle='#222735';c.fillRect(21,300,230,64);c.fillRect(259,300,230,64);
    text(c,'TTL',133,332,34,'#74df8d');text(c,'M  105 mm',371,332,32);
  });
  mesh(rear,new T.PlaneGeometry(40.7,30.53),ink(lcd),0,8.05,.98);
  const chin=new T.Shape();
  chin.moveTo(-26.3,-12.9);chin.lineTo(-26.3,-17.5);
  chin.bezierCurveTo(-26.3,-25.5,-22.3,-26.4,-12.7,-26.4);
  chin.quadraticCurveTo(0,-29.3,12.7,-26.4);
  chin.bezierCurveTo(22.3,-26.4,26.3,-25.5,26.3,-17.5);
  chin.lineTo(26.3,-12.9);chin.closePath();
  mesh(rear,new T.ExtrudeGeometry(chin,{depth:3.8,bevelThickness:.65,bevelSize:.72,bevelSegments:4}),key,0,0,-4.08);
  disc(rear,slot,0,-20.23,.45,8.26,.94);
  disc(rear,band,0,-20.23,1.23,7.74,1.59);
  disc(rear,key,0,-20.23,2,5.78,.56);
  disc(rear,slot,0,-20.23,2.31,2.9,.32);
  disc(rear,gunmetal,0,-20.23,2.5,2.56,.25);
  const wheel=new T.InstancedMesh(new T.RoundedBoxGeometry(.76,1.57,.84,1,.17),gunmetal,42);
  for(let i=0;i<42;i++) {
    const a=tau*i/42;
    wheel.setMatrixAt(i,new T.Matrix4().makeRotationZ(a).setPosition(-6.86*Math.sin(a),6.86*Math.cos(a)-20.23,2));
  }
  rear.add(wheel);
  for(const s of [-1,1]){
    disc(rear,slot,16.4*s,-17.69,.33,3.58,1.1);
    disc(rear,s===1?band:finish(0x47b278,.22,.12,{emissive:0x17ae58}),16.4*s,-17.69,1.07,2.99,1);
  }
  for(const [sym,x,y,z] of [['⌂',11.79,-22.18,.41],['ϟ',-11.79,-22.18,.41]])
    decal(rear,x,y,z,4.5,4.5,(c,w,h)=>text(c,sym,w/2,h/2,h*.86));
  decal(rear,16.4,-17.69,1.6,4.5,4.5,(c,w,h)=>{
    c.strokeStyle='#eeeff2';c.lineWidth=34;c.lineCap='round';
    c.beginPath();c.arc(192,211,136,-.89,p+.89);c.stroke();
    c.beginPath();c.moveTo(192,33);c.lineTo(192,208);c.stroke();
  });
  // Quick-release shoe, metal rails and Canon contacts.
  const shoe=group(flash,0,-50,-24);
  lathe(shoe,band,[[0,-12],[13.8,-12],[15,-11.5],[15.67,-10.9],[15.74,-10],[15.74,-4.23],[15.32,-3.53],[14.2,-3],[13.81,-2.86],[13.81,-1],[15,-.72],[15,.23],[14,1],[0,1]],0,0,true);
  box(shoe,rubber,0,-13.01,0,15.25,3.66,16.51,1);
  box(shoe,silver,0,-15.01,0,18.56,1.74,17.6,.44);
  box(shoe,slot,0,-15.94,0,12.74,1.45,16.65,.63);
  box(shoe,key,9.55,-7.45,-12.15,5.6,6.69,4.42,.7).rotation.y=-.63;
  for(let i=-2;i<=2;i++)box(shoe,silver,10.55-.69*i,-7.45,-14-.49*i,.42,5.4,1.16,.12).rotation.y=-.63;
  decal(shoe,-.88,-7.61,-15.9,10.5,3.5,(c,w,h)=>text(c,'LOCK ▶',w/2,h/2,h*.73,'#88898d')).rotation.y=p;
  for(const [x,z] of [[0,0],[-4,-3.4],[-1.35,-5],[1.35,-5],[4,-3.4]])disc(shoe,gold,x,-16.9,z,.83,1.38,'y',16);
  return flash;
}
