'use strict';
const get = selector => document.querySelector(selector);
const choices = Array.from(document.querySelectorAll('.switch a'));
const gallery = get('section'), model=get('#model'), canvas=get('#viewer');
const poster=get('#poster'), attach=get('#attach'), reset=get('#reset'), freeze=get('#freeze');
const quiet=matchMedia('(prefers-reduced-motion: reduce)');
const stars=get('#stars'), sky=stars.getContext('2d');
let state, viewer, paused=quiet.matches, mounted=false;
let startTime=0, last=0, time=0, request=0, editing=false;
let angle=0, pitch=0, yawTarget=0, pitchTarget=0, dragging;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

const lamp=get('#lamp'), density=get('#density'), amount=density.querySelector('input');
let lit=false;
function updateControls(){
  attach.hidden=state!=='body'&&state!=='kit';
  lamp.hidden=state!=='flash'||!viewer;
  density.hidden=state!=='filter'||!viewer;
}
function display(){
  const previous=state;
  const tab=choices.find(item=>item.hash===location.hash)||choices[0];
  const view=tab.hash.slice(1);
  const index=choices.indexOf(tab);
  state=view==='body'&&mounted?'kit':view;
  gallery.dataset.view=view;
  gallery.style.setProperty('--tab',index);
  choices.forEach(item=>{
    if(item===tab)item.setAttribute('aria-current','true');
    else item.removeAttribute('aria-current');
  });
  const articles=document.querySelectorAll('article');
  articles.forEach((a,i)=>{a.hidden=i!==index});
  document.title=articles[index].querySelector('h2').textContent+' · 摄影器材 · 雪见樱的摄影小馆';
  const name={kit:'佳能 EOS R8 搭配 RF45mm F1.2 STM',body:'佳能 EOS R8 机身',lens:'佳能 RF45mm F1.2 STM 镜头',flash:'神牛 V1 mid C 圆头机顶闪光灯',filter:'卡色 67 mm ND + CPL 二合一滤镜'}[state];
  model.setAttribute('aria-label',name);
  poster.alt=name;
  poster.src='../assets/'+({body:'r8-orbit',kit:'r8-kit',lens:'lens-orbit',flash:'flash-orbit',filter:'filter-orbit'})[state]+'.webp?v=glass1';
  get('#attach span').textContent=mounted?'卸下镜头':'装上镜头';
  updateControls();
  if(previous!==state) {
    editing=false;angle=pitch=yawTarget=pitchTarget=0;
    startTime=time;
    paint();
    schedule();
  }
}
lamp.onclick=()=>{
  lit=!lit;
  lamp.setAttribute('aria-pressed',lit);
  lamp.querySelector('span').textContent=lit?'关闭造型灯':'开启造型灯';
  paint();
};
amount.oninput=()=>paint();
get('.switch').addEventListener('keydown',e=>{
  if (!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  const i=choices.findIndex(a=>a.hasAttribute('aria-current'));
  const next=choices[(i+(e.key==='ArrowRight'?1:-1)+choices.length)%choices.length];
  next.focus();next.click();
});
choices.forEach(item=>item.onclick=e=>{
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.replaceState(null,'',item.hash);display();
});
attach.onclick=()=>{mounted=!mounted;display()};
window.addEventListener('hashchange',display);

// Short, accelerated descent into the spiral, then gentle rotation.
// The model can be taken out of its automatic orbit for inspection.
function paint(){
  if (!viewer) return;
  const active=!paused&&!editing;
  const rise=active?Math.max(0,1-(time-startTime)/1.85):0;
  const travel=rise*rise;
  const phase=active?time:0;
  viewer.draw(state,{
    yaw:angle+Math.sin(phase*.68)*.133+travel*.56,
    pitch:pitch+Math.sin(phase*.59)*.07+travel*.20,
    roll:Math.sin(phase*.7)*.095+travel*.55,
    fall:Math.sin(phase*.94)*4.2-22*travel,
    shrink:-54*travel+Math.sin(phase*.84)*7,
    lamp:lit,density:Number(amount.value)/100,
    separation:state==='kit'?travel*22:0
  });
}
let w,h;
const sparks=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function dust(){
  if(!sky)return;
  sky.clearRect(0,0,w,h);
  const mobile=matchMedia('(max-width:680px), (max-aspect-ratio:4/5)').matches;
  const cx=w*(mobile ? .5 : .668),cy=h*.666;
  const span=Math.max(w,h)*.87;
  sky.save();
  sky.translate(cx,cy);sky.rotate(-.47);
  for (const [x,y,z,s] of sparks){
    const life=(x+time*(.023+s*.045))%1, r=span*(1-life)**1.66;
    const a=6.283*y+life*2.4;
    const px=Math.cos(a)*r, py=Math.sin(a)*r*(.26+z*.31);
    const alpha=Math.sin(life*Math.PI)*(.31+.58*z);
    sky.globalAlpha=alpha;
    sky.fillStyle=s>.74?'#ffdeac':z>.5?'#f6faff':'#a8ccff';
    sky.beginPath();sky.arc(px,py,.28+s*1.18,0,Math.PI*2);sky.fill();
    if(s>.88) {
      sky.globalAlpha=alpha*.22;
      sky.fillRect(px-4,py-.5,8,1);
      sky.fillRect(px-.5,py-4,1,8);
    }
  }
  sky.restore();
}
function resize(){
  const ratio=Math.max(1.28,Math.min(1.85,devicePixelRatio));
  w=stars.clientWidth;h=stars.clientHeight;
  stars.width=Math.round(w*ratio);stars.height=Math.round(h*ratio);
  if(sky)sky.setTransform(ratio,0,0,ratio,0,0);
  if(viewer){
    const width=Math.min(1440,Math.round(model.offsetWidth*ratio));
    viewer.resize(width,Math.round(width*.8));
  }
  paint();dust();
}
function frame(now){
  request=0;
  if(document.hidden||paused)return;
  if(last && now-last<30 && !dragging){schedule();return}
  const delta=last?Math.min((now-last)*.001,.09):.016;
  last=now;time+=delta;
  const ease=1-Math.exp(-delta*12);
  angle+=(yawTarget-angle)*ease;
  pitch+=(pitchTarget-pitch)*ease;
  dust();paint();schedule();
}
function schedule(){
  if(!paused&&!document.hidden&&!request)request=requestAnimationFrame(frame);
}
function setPause(stop){
  paused=stop;last=0;
  document.body.classList.toggle('paused',stop);
  freeze.title=stop?'播放动效':'暂停动效';
  freeze.setAttribute('aria-label',freeze.title);
  freeze.hidden=false;
  const i=document.createElement('i');
  i.dataset.lucide=stop?'play':'pause';
  freeze.replaceChildren(i);
  window.lucide?.createIcons({attrs:{'aria-hidden':'true'}});
  if(stop){angle=yawTarget;pitch=pitchTarget;paint();dust()}
  else schedule();
}
freeze.onclick=()=>setPause(!paused);
quiet.addEventListener('change',e=>setPause(e.matches));
document.addEventListener('visibilitychange',()=>{last=0;schedule()});
function rotate(y,p){
  editing=true;
  yawTarget=y;
  pitchTarget=clamp(p,-1.35,1.16);
  if(paused){angle=yawTarget;pitch=pitchTarget;paint()}
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  dragging={x:e.clientX,y:e.clientY,a:yawTarget,b:pitchTarget};
};
canvas.onpointermove=e=>{
  if(dragging) rotate(dragging.a+(e.clientX-dragging.x)*5.4/model.offsetWidth,dragging.b+(e.clientY-dragging.y)*2/model.offsetHeight);
  else if(!editing&&!paused&&e.pointerType==='mouse'){
    yawTarget=(e.offsetX/model.offsetWidth-.5)*.39;
    pitchTarget=(e.offsetY/model.offsetHeight-.5)*.21;
  }
};
canvas.onpointerleave=()=>{if(!editing)yawTarget=pitchTarget=0};
canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{dragging=null};
canvas.onkeydown=e=>{
  const axis={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
  if(!axis)return;
  e.preventDefault();rotate(yawTarget+axis[0],pitchTarget+axis[1]);
};
reset.onclick=()=>{
  editing=false;
  yawTarget=pitchTarget=0;
  if(paused){angle=pitch=0;paint()}
};
function fallback(){
  viewer=null;canvas.hidden=reset.hidden=true;
  model.classList.remove('ready');updateControls();
}
async function boot(){
  try{
    if(!window.WebGL2RenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))return;
    const {buildViewer}=await import('./renderer.js?v=glass1');
    viewer=buildViewer(canvas);
    canvas.tabIndex=0;canvas.hidden=reset.hidden=false;
    startTime=time;
    resize();
    model.classList.add('ready');updateControls();
  }catch(error){console.warn("三维预览不可用，使用静态渲染图。",error);fallback()}
}
canvas.addEventListener('webglcontextlost',fallback);
display();setPause(paused);resize();
new ResizeObserver(resize).observe(model);
window.addEventListener('resize',resize);
boot();
