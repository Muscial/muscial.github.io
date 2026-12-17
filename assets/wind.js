// Camera motion and wind share the scene clock. The original poster remains
// underneath until the full sky, its cloud bank and foreground are decoded.
(() => {
  'use strict';
  if(navigator.connection?.saveData)return;
  const scenes=new Map(['day','night'].map(name=>[name,{
    view:document.querySelector('.sky-frame.'+name+' .cloud-view'),
    time:0, last:0, after:0, images:new Map()
  }]));
  async function prepare(s,name) {
    s.pending=true;
    try {
      const nodes=await Promise.all(['sky','cloud','shore'].map(async layer=>{
        if (s.images.has(layer))return s.images.get(layer);
        const img=new Image();
        img.alt='';
        img.className=layer==='cloud'?'main-cloud':layer==='shore'?'fixed-shore':'fixed-sky';
        img.decoding='async';
        img.src='assets/harbor/wind-'+name+'-'+layer+'.webp';
        await img.decode();
        s.images.set(layer,img);
        return img;
      }));
      const frame=document.createElement('div');
      frame.className='cloud-paint';
      frame.append(...nodes);
      s.view.replaceChildren(frame);
      s.cloud=nodes[1];
      s.view.classList.add('ready');
    }catch{
      s.after=performance.now()+15000;
    }finally{s.pending=false}
  }
  window.paintWind=(name,t)=>{
    const s=scenes.get(name);
    if(!s?.view)return;
    const dt=Math.min(.08,t-s.last);
    s.last=t;
    if(!s.cloud) {
      // Ignore very short visits while quickly switching scenes.
      if(dt===.08 || !s.entered)s.entered=t;
      if(!s.pending && t-s.entered>.14 && performance.now()>=s.after)prepare(s,name);
      return;
    }
    s.time+=dt;
    const phase=s.time*(name==='day'?.107:.089);
    const drift=(name==='day'?2.85:-2.75)*Math.sin(phase);
    const lift=1+.014*Math.sin(phase*1.32);
    const shear=1.18*Math.sin(phase*.79);
    s.cloud.style.transform='translate3d('+drift.toFixed(4)+'%,0,0) skewX('+shear.toFixed(3)+'deg) scaleY('+lift.toFixed(5)+')';
  };
})();
