// Draw in the same coordinate space as the coast, before camera motion.
(() => {
  'use strict';
  const {sin,cos,pow,PI,min,max,abs} = Math;
  const tau=2*PI;
  const clouds=new Image();
  clouds.decoding='async';
  clouds.fetchPriority='low';
  clouds.onload=()=>document.dispatchEvent(new Event('cloudready'));
  // Leave the first network requests to the portrait, fonts and skyline.
  window.addEventListener('load',()=>{clouds.src='assets/harbor/clouds.webp'},{once:true});
  const dimensions={night:[2880,1620],day:[3072,1728],evening:[2560,1440]};
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function haze(color) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const brush=canvas.getContext('2d');
    const g=brush.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff');
    g.addColorStop(.08,color+'eb');
    g.addColorStop(.28,color+'60');
    g.addColorStop(.58,color+'20');
    g.addColorStop(1,color+'00');
    brush.fillStyle=g;
    brush.fillRect(0,0,128,128);
    return canvas;
  }
  const amber=haze('#ff963d'), ice=haze('#53caff'), rose=haze('#ff6eaa');
  function shine(c,stamp,x,y,r,k=1) {
    c.drawImage(stamp,x-r,y-r*k,2*r,2*r*k);
  }
  const cloudBanks={
    day:[[.385,.228,.248,.75,98],[.177,.388,.326,.65,136],[.613,.472,.23,.42,84],[.828,.15,.32,.45,111]],
    evening:[[.275,.248,.302,.52,116],[.595,.414,.256,.42,132],[.669,.294,.212,.51,95],[.946,.19,.31,.52,76]],
    night:[[.137,.46,.26,.59,128],[.354,.556,.207,.61,111],[.632,.531,.192,.55,140],[.883,.49,.285,.62,118]]
  };
  function drift(c,sky,t,left,span,h,vertical,alpha){
    if (!clouds.naturalWidth)return;
    const row=sky==='day'?0:sky==='evening'?1:2;
    let i=0;
    for (const [x,y,size,strength,period] of cloudBanks[sky]){
      const travel=(x+1.46*t/period+.23)%1.46-.23;
      const w=size*span*(vertical?1.31:1);
      const height=w*[.21,.123,.16,.264][i];
      const px=left+travel*span;
      const py=h*(y*(vertical?.63:1)+.005*sin(t*.18+i));
      c.globalAlpha=alpha*strength*(sky==='day'?.76:.65);
      c.save();
      c.translate(px,py);
      if (i++%2)c.scale(-1,1);
      c.drawImage(clouds,0,row*186+1,672,184,-w/2,-height/2,w,height);
      c.restore();
    }
    c.globalAlpha=alpha;
  }
  // Two curved ion trails separate into blue and coral filaments.
  function streak(c,x,y,length,angle,size,opacity,warm,t) {
    if(opacity<=.002)return;
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=opacity;
    const flare=warm?rose:ice;
    const colors=warm?['#fff5d4','#ff865d','#ff356b']:['#d9ffff','#36d8ff','#5886ff'];
    const bend=length*(warm?.094:-.079);
    c.lineCap='round';
    const gradient=c.createLinearGradient(0,0,length,0);
    gradient.addColorStop(0,colors[0]);
    gradient.addColorStop(.24,colors[1]);
    gradient.addColorStop(.63,colors[2]+'a8');
    gradient.addColorStop(1,colors[2]+'00');
    c.strokeStyle=gradient;
    c.beginPath();
    c.moveTo(0,0);
    c.quadraticCurveTo(.48*length,0,length,bend);
    for (const [w,a] of [[19,.049],[6,.125],[1.6,.74],[.55,1]]){
      c.globalAlpha=opacity*a;
      c.lineWidth=max(.55,w*size);
      c.stroke();
    }
    if(size>.7){
      c.beginPath();
      c.moveTo(0,0);
      c.quadraticCurveTo(.4*length,4.6*size,length,bend+13*size);
      const strand=c.createLinearGradient(0,0,length,0);
      strand.addColorStop(0,'#fff2c3');
      strand.addColorStop(.48,warm?'#f7a47f':'#ff60b6');
      strand.addColorStop(1,'#cc5aff00');
      c.lineWidth=size;
      c.strokeStyle=strand;
      c.globalAlpha=.82*opacity;
      c.stroke();
      for(let i=0;i<42;i++){
        const s=(i*.618+t*.32)%1;
        c.globalAlpha=opacity*pow(1-s,1.6)*(.47+.46*sin(i*2.37+t*6));
        c.fillStyle=i%2?'#ffb3a0':'#dffbff';
        const r=(.6+.43*sin(i*728))*size;
        c.fillRect(s*length,bend*s*s+sin(i*37.2)*size*(4+26*s),r*1.9,r);
      }
    }
    c.globalAlpha=.69*opacity;
    shine(c,flare,0,0,size*95);
    shine(c,flare,0,0,size*42);
    shine(c,flare,0,0,size*120,.014);
    shine(c,flare,0,0,size*15);
    c.rotate(-angle);
    c.globalAlpha=opacity;
    shine(c,flare,0,0,size*52,.027);
    shine(c,flare,0,0,size*1.2,25);
    c.fillStyle='#fff';
    c.beginPath();
    c.arc(0,0,size*1.86,0,tau);
    c.fill();
    c.restore();
  }
  function comets(c,t,x,w,h,opacity){
    const s=min(w*.00119,h*.00275);
    const phase=(t+6)%13/13;
    const a=opacity*ease(phase/.18)*ease((1-phase)/.22);
    const leadX=x+w*(.62-.244*phase);
    const leadY=h*(.245+.338*phase);
    const angle=-Math.atan2(h*.338,w*.244);
    streak(c,leadX,leadY,w*.471,angle,s,a,false,t);
    const split=phase*phase;
    streak(c,leadX-w*.059*split,leadY+h*(.017+.238*split),w*.206,angle-.23,s*.61,a,true,t);
    for(let i=0;i<4;i++){
      const k=((t+i*3.98)%12.6)/2.85;
      if(k>1)continue;
      const ax=[.52,.87,.691,.327][i];
      const ay=[.014,.111,.092,.087][i];
      streak(c,x+w*(ax-.209*k),h*(ay+.266*k),w*.162,angle-.048*i,s*.286,opacity*sin(PI*k)*.93,i===1,t);
    }
  }
  function lantern(c,t,x,y,w,h,a){
    const angle=t*.55+.3;
    const extent=w*.42*cos(angle);
    const near=(1+sin(angle))*.5;
    const radius=h*(.008+.014*near);
    c.save();
    c.translate(x,y);
    c.globalCompositeOperation='lighter';
    c.globalAlpha=a*(.24+.55*near);
    if(abs(extent)>3) {
      const ray=c.createLinearGradient(0,0,extent,0);
      ray.addColorStop(0,'#ffedb776');
      ray.addColorStop(.48,'#ffc76a27');
      ray.addColorStop(1,'#ffad4400');
      c.fillStyle=ray;
      c.beginPath();
      c.moveTo(0,-1);
      c.lineTo(extent,h*(.035*near-.078));
      c.lineTo(extent,h*(.035*near+.055));
      c.lineTo(0,1);
      c.fill();
    }
    c.globalAlpha=a*(.5+.44*near);
    shine(c,amber,0,0,radius*2.5);
    shine(c,amber,0,0,radius*5,.039);
    c.restore();
  }
  function town(c,sky,t,left,span,h,vertical,a){
    const points=window.harborLights?.[sky];
    if(!points)return;
    const [w0,h0]=dimensions[sky];
    const kx=span/(vertical?1960:w0), ky=h/(vertical?2200:h0);
    const day=sky==='day';
    c.save();
    c.globalCompositeOperation='lighter';
    for(let i=0;i<points.length;i++){
      const [u,v,r,q]=points[i];
      const x=left+(u-(vertical?(day?0:sky==='night'?282:154):0))*kx;
      const y=(v-(vertical?(day?112:sky==='night'?206:0):0))*ky;
      const cycle=(i*.75488+t/(day?11+i%6:14+i%13))%1;
      const level=day?pow(max(0,sin(cycle*tau)),38):ease(cycle*14)*ease((.44-cycle)*17);
      if(level<.024)continue;
      const glow=level*(.85+.15*sin(t*1.24+i*13));
      c.globalAlpha=a*.81*glow;
      const dx=max(1,r*kx),dy=max(1,q*ky);
      c.fillStyle=day?'#fff9d5':i%7?'#ffaf65':'#85cfff';
      c.fillRect(x-dx/2,y-dy/2,dx,dy);
      shine(c,day||i%7===0?ice:amber,x,y,2.6*dx+3);
      if(day){
        shine(c,amber,x,y,dx*5,.086);
        continue;
      }
      if(sky!=='night'||i%4!==0) continue;
      const shore=h*(vertical?.465:.762);
      for(let j=0;j<9;j++){
        const ripple=sin(j*15+i+t*2.1);
        c.globalAlpha=a*.53*level*(1-j/9)*(.53+.46*ripple);
        c.fillRect(x-1.5+5*ripple,shore+j*h*.004,3+j*.48,1);
      }
    }
    c.restore();
  }
  // The hull rocks around its waterline. The wake is left in world space.
  function crossing(c,t,left,w,h,sky,a,vertical){
    const day=sky==='day',night=sky==='night';
    const u=(t/(night?85:66)+(night?.31:.61))%1;
    const x=left+w*(day?(vertical?.26+.54*u:.204+.504*u):.15+.73*u);
    const y=h*(vertical?(day?.476:.49):day?.669:.807);
    const fade=ease(u*9)*ease((1-u)*9);
    const k=min(w/(vertical?1100:1740),h/910);
    c.save();
    c.translate(x,y);
    c.scale(k,k);
    c.fillStyle=day?'#eefeff':'#ffdca7';
    for(let j=0;j<30;j++){
      const v=(j*.618+t*.36)%1;
      c.globalAlpha=a*fade*(1-v)*.66;
      c.fillRect(-20-v*91,1+sin(32*v+t)*.8+v*(j%2?4:-3),1.4+6*(1-v),.93);
    }
    c.globalAlpha=a*fade;
    c.translate(0,sin(t*2)*.66);
    c.rotate(.032*sin(t*1.79));
    c.fillStyle=day?'#215078':'#141e44';
    c.beginPath();
    c.moveTo(-26,-5);
    c.lineTo(26,-7);
    c.lineTo(18,0);
    c.lineTo(-21,0);
    c.fill();
    c.fillStyle=day?'#fff9dd':'#384467';
    c.fillRect(-17,-12,29,6);
    c.fillRect(-10,-16,13,5);
    c.fillRect(-13,-17,18,1);
    c.fillRect(-4,-24,.9,8);
    c.fillRect(-8,-21,8,.8);
    c.fillStyle=day?'#316480':'#ffc67c';
    for(let j=0;j<7;j++)c.fillRect(-15+j*3.9,-10,2.4,2);
    if(!day){
      shine(c,amber,8,-8,11);
      shine(c,amber,-4,-24,5);
      for(let i=0;i<9;i++){
        c.globalAlpha=a*fade*(.45+.35*sin(i+t*2))*(1-i/9);
        c.fillRect(1+sin(i*54+t)*6,3+i*2,8,1.1);
      }
    }
    c.restore();
  }
  function bridge(c,t,left,w,h,a,vertical){
    const y=h*(vertical?978/2200:1184/1620);
    c.save();
    c.globalCompositeOperation='lighter';
    for (let i=0;i<7;i++) {
      const p=(t/(12+i*.7)+i*.382)%1;
      const x=left+w*((vertical?748:1030)+415*(i%2?p:1-p))/(vertical?1960:2880);
      const dy=i%2?-1:1;
      c.globalAlpha=a*ease(p*12)*ease((1-p)*12);
      shine(c,i%2?ice:rose,x,y+dy,7,.47);
      c.fillStyle=i%2?'#e3f9ff':'#ff7041';
      c.fillRect(x-1,y+dy-1,2.6,1.2);
    }
    c.restore();
  }
  window.paintHarbor=(c,sky,t,left,span,h,vertical)=>{
    const a=c.globalAlpha;
    c.save();
    drift(c,sky,t,left,span,h,vertical,a);
    if(sky==='night'){
      comets(c,t,left+(vertical?.044*span:0),span,vertical?.635*h:h,a);
      bridge(c,t,left,span,h,a,vertical);
    }
    if(sky==='evening'){
      const x=left+span*(vertical?967/1960:1121/2560);
      lantern(c,t,x,h*(vertical?826/2200:826/1440),span,h,a);
    }
    town(c,sky,t,left,span,h,vertical,a);
    if(sky!=='evening')crossing(c,t,left,span,h,sky,a,vertical);
    c.restore();
  };
})();
