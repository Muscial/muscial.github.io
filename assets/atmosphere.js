// Camera, reflections and airborne detail share a single clock.
(() => {
  'use strict';
  const scene = document.querySelector('.scene');
  const view = scene.querySelector('.view');
  const air = scene.querySelector('.air');
  const sea = scene.querySelector('.water');
  const veil = scene.querySelector('.veil');
  const cover = document.querySelector('#cover');
  const toggle = document.querySelector('#motion');
  const ctx = air.getContext('2d');
  const water = sea.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(x, 1));
  const tau = Math.PI * 2;
  const {sin,cos,exp,pow,abs} = Math;
  const weather = {
    night: {line:.748, sun:.506, tint:'152,213,255', light:'#d9faff'},
    evening: {line:.704, sun:.52, tint:'255,146,77', light:'#ffeabb'},
    day: {line:.647, sun:.49, tint:'192,241,255', light:'#f1ffff'}
  };
  const layers = Object.keys(weather).map(name=>scene.querySelector('.sky-layer.'+name));
  const geometry = new Map();
  let width=0, height=innerHeight, left, span, waterHeight;
  let portraitSky = false;
  let frame = 0, previous = 0, elapsed = 0, changed = -2;
  let lastPaint = -Infinity, moveCover = true;
  let sky, layer, palette, busy = !!document.querySelector('dialog[open]');
  let targetX=.5, targetY=.5, x=.5, y=.5, depth=0, targetDepth=0;
  let paused = reduced.matches;
  let inside = false, scale = 1, dx=0, dy=0;
  const ripples=[];
  const motes=Array.from({length:140},()=>{
    const u=Math.random(), v=Math.random(), seed=Math.random()*tau, z=Math.random();
    return {u,v,seed,z,distance:.01+pow(v,1.6),size:1.4+pow(z,4)*6};
  });
  const canRun = () => width && height && !paused && !document.hidden && !busy;
  function scrollDepth() {
    targetDepth = clamp(scrollY / Math.max(1,height*.85));
    // Keep the photographs legible even with all motion turned off.
    veil.style.opacity = (.88*targetDepth).toFixed(3);
  }
  window.addEventListener('scroll',scrollDepth,{passive:true});
  if (!ctx || !water) {
    height=innerHeight;
    scrollDepth();
    return;
  }

  function sizeCanvas(canvas,context,w,h,ratio) {
    const pw=Math.round(w*ratio), ph=Math.round(h*ratio);
    if (canvas.width!==pw) canvas.width=pw;
    if (canvas.height!==ph) canvas.height=ph;
    context.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  }
  function fit() {
    width=scene.clientWidth;
    height=scene.clientHeight;
    waterHeight=sea.clientHeight;
    if (!width || !height || !waterHeight) return;
    // Each layer has its own mobile crop. Measure them together on resize
    // so a switch never forces layout or reallocates either drawing buffer.
    const box=view.getBoundingClientRect();
    for (const img of layers) {
      const bounds=img.getBoundingClientRect();
      geometry.set(img,{
        left:(bounds.left-box.left)*width/box.width,
        span:bounds.width*width/box.width,
        portraitSky:img.classList.contains('evening') && matchMedia(img.previousElementSibling.media).matches
      });
    }
    ({left,span,portraitSky}=geometry.get(layer));
    const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2000000/(width*height)));
    sizeCanvas(air,ctx,width,height,ratio);
    sizeCanvas(sea,water,width,waterHeight,Math.min(ratio,1.25));
    scrollDepth();
    sync();
  }
  function skyChange() {
    if(sky===document.body.dataset.sky) return;
    sky=document.body.dataset.sky;
    layer=scene.querySelector('.sky-layer.'+sky);
    palette=weather[sky];
    if (geometry.has(layer)) ({left,span,portraitSky}=geometry.get(layer));
    lastPaint=-Infinity;
    changed=elapsed;
    ripples.length=0;
    sea.classList.remove('live');
    if (paused && width) still();
  }

  // The image underneath remains intact. Short moving facets catch the sun,
  // with smaller spacing and slower travel near the horizon.
  function reflections(t) {
    if (t-changed<.95 || !layer.complete || !layer.naturalWidth) return;
    if (!sea.classList.contains('live')) sea.classList.add('live');
    const horizon=height*(portraitSky ? .456:palette.line)-(height-waterHeight);
    const sun=left+span*(portraitSky ? .602:palette.sun);
    water.clearRect(0,0,width,waterHeight);
    water.fillStyle=palette.light;
    const maxD=waterHeight-horizon;
    // Travelling bands of reflected colour within the open-water area.
    // Source coordinates are tied to the art, independent of screen aspect ratio.
    if (layer.naturalHeight) {
      const sx=layer.naturalWidth/span, sy=layer.naturalHeight/height;
      const last=sky==='day' ? .29:sky==='night'?1:.91;
      const band=Math.max(1.5,maxD/(width<760 ? 48:68));
      const px=sky==='evening'?(portraitSky ? .565:.49):.03;
      const startX=Math.max(0,left+px*span);
      for (let i=0;i<maxD*last;i+=band) {
        const d=i/maxD, v=i+horizon;
        const wind=sin(i*.29-2.1*t)+.62*cos(i*.66+2.78*t);
        const end=sky==='evening'?(portraitSky ? .778:.82):sky==='day' ? .75-d:.97;
        const endX=Math.min(width,left+end*span);
        if (endX<=startX) continue;
        const length=endX-startX;
        water.globalAlpha=.61*clamp(i/15)*clamp((last-d)*12);
        water.drawImage(layer,(startX-left+wind*(2+d*7))*sx,(height-waterHeight+v+wind*(.41+.66*d))*sy,
          length*sx,(band+.2)*sy,startX,v,length,band+.2);
      }
      water.globalAlpha=1;
    }
    for (const m of motes) {
      const distance=m.distance;
      const py=horizon+(maxD-4)*distance+sin(t*1.16+m.seed)*distance*3;
      const center=m.z<.62;
      const px=(center?sun+(m.u-.5)*width*(.19+distance*.35):width*m.u)
        +sin(t*.86+m.seed)*5*distance+12*(x-.5)*distance;
      const u=(px-left)/span;
      if (sky==='day' && (distance>.5 || distance>.67-.57*u)) continue;
      if (sky==='evening' && (u<(portraitSky ? .565:.49) || u>(portraitSky ? .81:.91))) continue;
      const wave=sin(m.seed+t*(1.25+m.z*1.4)+distance*19);
      const glint=pow(Math.max(0,wave),4);
      if(glint<.015) continue;
      const len=(.35+distance)*(.45+glint)*(2+m.z*19);
      water.globalAlpha=glint*(center ? .74:.37);
      water.beginPath();
      water.ellipse(px,py,len,.36+.62*distance,0,0,tau);
      water.fill();
      if (m.z<.18 && wave>.91) flare(water,px,py,6*glint,glint);
    }
    water.globalAlpha=1;
    for (let i=ripples.length-1;i>=0;i--) {
      const r=ripples[i], age=t-r.start;
      if (age>1.65){ripples.splice(i,1);continue}
      const radius=9+Math.sqrt(age)*104;
      water.strokeStyle=palette.light;
      for(let k=0;k<3;k++) {
        water.globalAlpha=pow(1-age/1.65,2)*(.67-.18*k);
        water.beginPath();
        water.ellipse(r.x,r.y,radius*(1-.13*k),radius*.21*(1-.13*k),0,0,tau);
        water.stroke();
      }
    }
    water.globalAlpha=1;
  }
  function flare(c,x,y,size,alpha) {
    c.save();
    c.translate(x,y);
    c.globalAlpha=alpha;
    c.fillStyle=palette.light;
    c.beginPath();
    c.moveTo(-size,0);
    c.quadraticCurveTo(0,-.48,0,-size);
    c.quadraticCurveTo(.48,0,size,0);
    c.quadraticCurveTo(0,.48,0,size);
    c.quadraticCurveTo(-.48,0,-size,0);
    c.fill();
    c.restore();
  }
  function glow(px,py,r,brightness) {
    const gradient=ctx.createRadialGradient(px,py,0,px,py,r);
    gradient.addColorStop(0,'rgba('+palette.tint+','+brightness+')');
    gradient.addColorStop(1,'rgba('+palette.tint+',0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(px-r,py-r,2*r,2*r);
  }
  function meteor(t) {
    const k=t%7.8;
    if(k>1.55)return;
    const path=Math.floor(t/7.8)%3;
    const headX=width*([.59,.97,.43][path]-.27*k),headY=height*(.045+.19*k);
    ctx.save();
    ctx.translate(headX,headY);
    ctx.rotate(-Math.atan2(height*.19,width*.27));
    const length=Math.min(width*.22,320);
    const grad=ctx.createLinearGradient(0,0,length,0);
    grad.addColorStop(0,'#fff');
    grad.addColorStop(.18,'#8fe8ffba');
    grad.addColorStop(1,'#68aaff00');
    ctx.globalAlpha=sin(k*tau/3.1)*.92;
    ctx.fillStyle=grad;
    ctx.fillRect(0,0,length,1.5);
    glow(0,0,15,.9);
    flare(ctx,0,0,4,ctx.globalAlpha);
    ctx.restore();
  }
  function atmosphere(t,staticView=false) {
    ctx.clearRect(0,0,width,height);
    if(sky==='day'){
      ctx.save();
      window.drawGulls?.(ctx,width,height,t,x,y);
      ctx.restore();
    }
    if(staticView)return;
    if(sky==='night')meteor(t);
    if(inside)glow(x*width,y*height,Math.min(width*.23,295),sky==='night' ? .18:.15);
    if (sky==='evening') {
      glow((left+span*(portraitSky ? .494:.438)-width/2)*scale+width/2+dx,(height*(portraitSky ? .376:.574)-height/2)*scale+height/2+dy,32+11*sin(t*2),.28+.2*sin(t*2));
    }
    const count=sky==='night'?105:sky==='evening'?62:22;
    for(let i=0;i<count;i++) {
      const m=motes[i], speed=.5+m.z;
      const u=m.u*width+(x-.5)*(12+35*speed)+10*sin(t*.31+m.seed);
      const v=sky==='night' ? m.v*height*.55+(y-.5)*28*speed:
        ((m.v+1-t*.017*speed%1)%1)*height*.81;
      const a=pow(.5+.5*sin(m.seed+t*speed*2.3),4);
      if(a<.04)continue;
      if(m.z>.85)glow(u,v,8*speed,a*.31);
      flare(ctx,u,v,m.size,a*.87);
    }
  }
  function render(now) {
    frame=0;
    if (!canRun())return;
    const moving=abs(x-targetX)+abs(y-targetY)>.002;
    const active=moving || abs(depth-targetDepth)>.002;
    // Follow input smoothly, but don't redraw the sea and sky at the
    // pointer's refresh rate, especially on 90/120 Hz screens.
    const paint=now-lastPaint>=(width<760 ? 39:31);
    const delta=previous ? Math.min(.065,(now-previous)/1000) : .016;
    if(paint || (active && delta>=.015)) {
      previous=now;
      elapsed+=delta;
      const ease=1-exp(-delta*6.2);
      x+=(targetX-x)*ease;
      y+=(targetY-y)*ease;
      depth+=(targetDepth-depth)*ease;
      dx=width*((.5-x)*.043+sin(elapsed*.19)*.003);
      dy=height*((.5-y)*.024-depth*.017+.003*cos(elapsed*.22));
      scale=1.068+depth*.055;
      view.style.transform='translate3d('+dx.toFixed(2)+'px,'+dy.toFixed(2)+'px,0) scale('+scale.toFixed(4)+')';
      if (moving || moveCover) {
        cover.style.translate=((x-.5)*13).toFixed(2)+'px '+((y-.5)*10).toFixed(2)+'px';
        cover.style.setProperty('--angle',((x-.5)*.7).toFixed(3)+'deg');
        cover.style.setProperty('--turn',((x-.5)*6).toFixed(2)+'deg');
        cover.style.setProperty('--tilt',((.5-y)*5).toFixed(2)+'deg');
        moveCover=moving;
      }
    }
    if (paint) {
      lastPaint=now;
      reflections(elapsed);
      ctx.save();
      ctx.globalAlpha=clamp((elapsed-changed)*1.85);
      atmosphere(elapsed);
      ctx.restore();
    }
    frame=requestAnimationFrame(render);
  }
  function still() {
    view.style.transform='none';
    cover.style.translate='none';
    cover.style.removeProperty('--angle');
    cover.style.removeProperty('--turn');
    cover.style.removeProperty('--tilt');
    sea.classList.remove('live');
    atmosphere(0,true);
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous=0;
    if (!width || !height || !waterHeight) return;
    lastPaint=-Infinity;
    moveCover=true;
    if (canRun()) frame=requestAnimationFrame(render);
    else if(paused) still();
  }
  function setMotion(off) {
    paused=off;
    if (off) cover.querySelector('.outgoing')?.remove();
    document.body.classList.toggle('still',off);
    toggle.hidden=false;
    toggle.title=off?'播放场景动效':'暂停场景动效';
    toggle.setAttribute('aria-label',toggle.title);
    const icon=document.createElement('i');
    icon.dataset.lucide=off?'play':'pause';
    toggle.replaceChildren(icon);
    window.lucide?.createIcons({attrs:{'aria-hidden':'true'}});
    sync();
  }
  let lastRipple=-1;
  function point(e) {
    if (!canRun() || !(e.target instanceof Element)) return;
    inside=true;
    targetX=clamp(e.clientX/width);
    targetY=clamp(e.clientY/height);
    const w=(e.clientX-width/2-dx)/scale+width/2;
    const h=(e.clientY-height/2-dy)/scale+height/2;
    const u=(w-left)/span;
    if(h<height*(portraitSky ? .456:palette.line)+3 || (sky==='day' && h>height*(.898-.217*u)))return;
    if(sky==='evening' && u<(portraitSky ? .565:.49))return;
    if(elapsed-lastRipple<.19 || e.target.closest('button, a'))return;
    ripples.push({x:w,y:h-height+waterHeight,start:elapsed});
    lastRipple=elapsed;
  }
  function reset() {inside=false;targetX=targetY=.5}
  window.addEventListener('pointermove',point,{passive:true});
  window.addEventListener('pointerdown',point,{passive:true});
  document.documentElement.addEventListener('pointerleave',reset);
  window.addEventListener('pointercancel',reset);
  window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')reset()});
  window.addEventListener('blur',reset);
  document.addEventListener('visibilitychange',sync);
  const observeDialogs=new MutationObserver(()=>{
    busy=!!document.querySelector('dialog[open]');
    reset();
    sync();
  });
  document.querySelectorAll('dialog').forEach(d=>observeDialogs.observe(d,{attributeFilter:['open']}));
  document.addEventListener('skychange',skyChange);
  reduced.addEventListener('change',e=>setMotion(e.matches));
  toggle.onclick=()=>setMotion(!paused);
  new ResizeObserver(fit).observe(scene);
  skyChange();
  changed=-2;
  setMotion(paused);
})();
