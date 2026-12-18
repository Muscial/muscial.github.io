// Draw in the same coordinate space as the coast, before camera motion.
(() => {
  'use strict';
  const {sin,pow,PI,min,max} = Math;
  const tau=2*PI;
  const dimensions={night:[2880,1620],day:[3072,1728]};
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
  // A pair of luminous fragments share a path until the lower one separates.
  // Trails are sampled from the head's earlier positions so both forks join.
  const blueCore=haze('#479eff'), pinkCore=haze('#ff5389');
  const fit=(a,b,x)=>ease((x-a)/(b-a));
  function trajectory(s,fork){
    const u=s+.09*s*s,split=Math.max(0,s-.22);
    return [.692-.323*u+fork*(.165*split*split+.035*split),
            .119+.348*u+.062*u*u+fork*(.158*split+.072*split*split)];
  }
  function atmosphereGlow(c,x,y,rx,ry,col,opacity){
    if(opacity<.001)return;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,col+'b0');g.addColorStop(.38,col+'5b');g.addColorStop(1,col+'00');
    c.save();c.globalAlpha=opacity;c.translate(x,y);c.scale(rx,ry);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function fragment(c,s,t,w,h,scale,strength,fork) {
    if(strength<.004)return;
    const [u,v]=trajectory(s,fork);
    const x=u*w,y=v*h;
    const seed=trajectory(s-.008,fork);
    const angle=Math.atan2(h*(seed[1]-v),w*(seed[0]-u));
    const acrossX=-Math.sin(angle),acrossY=Math.cos(angle);
    const k=scale*(fork?.74:1);
    const heat=fork?pinkCore:blueCore;
    const wave=1+.031*sin(t*4.32)+.018*sin(t*7.37);
    const extent=fork?min(.79,s-.216):1.57;
    const end=trajectory(s-extent,fork);
    const colors=fork?['#fff9ee','#ffadd7','#f34e96','#ae3abc']:['#f5feff','#7ffaff','#18adff','#575bff'];
    function ink(alpha,palette=colors) {
      const g=c.createLinearGradient(x,y,end[0]*w,end[1]*h);
      g.addColorStop(0,palette[0]);g.addColorStop(.088,palette[1]);
      g.addColorStop(.33,palette[2]);g.addColorStop(.62,palette[3]+'88');g.addColorStop(1,palette[3]+'00');
      c.globalAlpha=strength*alpha;return g;
    }
    const N=46;
    const pts=[];
    for(let i=0;i<=N;i++){
      const p=i/N,dt=p*extent,[a,b]=trajectory(s-dt,fork);
      // Perpendicular turbulent motion increases as the wake disperses.
      const ripple=sin(28*dt-2*t)+.64*sin(dt*56+1.6*t)+.34*sin(dt*127-1.42*t);
      pts.push([a*w,b*h,k*(1-Math.exp(-dt*12)),ripple]);
    }
    function trail(width,offset,roughness,alpha,palette){
      c.fillStyle=ink(alpha,palette);
      c.beginPath();
      for(const sign of [-1,1]){
        for(let i=0;i<=N;i++){
          const [px,py,r,ripple]=pts[sign<0?i:N-i];
          const distance=sign<0?i/N:1-i/N;
          const thickness=width*k*(.19+min(1,distance*6)*.91)*(1-.55*distance);
          const d=sign*thickness+r*(offset+roughness*ripple);
          c.lineTo(px+d*acrossX,py+d*acrossY);
        }
      }
      c.closePath();c.fill();
    }
    trail(24,0,.84,.025);
    trail(15,0,.58,.033);
    trail(9,0,.44,.066);
    trail(5.4,0,.36,.105);
    trail(2.4,0,.28,.23);
    trail(1.16,0,.21,.6);
    trail(.53,0,.13,.98,fork?['#fffde5','#fff5e3','#ffad9e','#ed5174']:['#ffffff','#ffffff','#bcf5ff','#b98aff']);
    trail(.31,3.8,.89,.73,['#fffef1','#ffbc9b','#fa6bad','#8a59ff']);
    trail(.36,-3.15,.66,.68);
    trail(.17,-6.8,1.18,.38);
    // Seeds are stable across frames. The first few particles are noticeably
    // heavier, leaving short detached incandescent threads in the wake.
    c.lineCap='round';
    const count=fork?35:84;
    for(let i=0;i<count;i++){
      const q=(i*.618034+t*(.15+.04*sin(i*19)))%1;
      const dt=q*min(extent,.94),[a,b]=trajectory(s-dt,fork);
      const spread=(sin(i*71.8)+.38*sin(i*531.2+t))*(5+19*q)*k;
      const tx=a*w+spread*.55,ty=b*h+spread;
      const len=(i%11===0?8:1.75)*k*(1-q*.75);
      c.globalAlpha=strength*min(1,q*26)*pow(1-q,1.25)*(.64+.36*sin(i+t*4));
      c.strokeStyle=i%4===0?'#ff8b79':i%3===0?'#fff5b4':fork?'#ffa0cd':'#ccfcff';
      c.lineWidth=k*(i%11===0?1:.59);
      c.beginPath();c.moveTo(tx,ty);c.lineTo(tx+len*acrossY,ty-len*acrossX);c.stroke();
    }
    c.save();
    c.translate(x,y);
    c.globalAlpha=strength*.32;
    shine(c,heat,0,0,146*k*wave);
    c.globalAlpha=strength*.74;
    shine(c,heat,0,0,59*k*wave);
    shine(c,heat,0,0,25*k);
    c.globalAlpha=strength*.78;
    shine(c,heat,0,0,102*k,.012);
    shine(c,heat,0,0,1.5*k,34);
    c.rotate(angle);
    c.globalAlpha=strength;
    shine(c,heat,6*k,0,32*k,.24);
    c.fillStyle='#fffbec';
    c.beginPath();c.ellipse(1.6*k,0,5.2*k*wave,2.14*k,0,0,tau);c.fill();
    c.restore();
  }
  let passage=0,previousTime;
  function comets(c,t,x,w,h,opacity,vertical){
    if(t===0){passage=0;previousTime=0}
    if(previousTime!==undefined&&t>=previousTime&&t-previousTime<.16)passage+=t-previousTime;
    previousTime=t;
    const phase=(passage+6.05)%11.5/11.5;
    const s=.032+.957*phase;
    const a=opacity*fit(0,.15,phase)*(1-fit(.827,1,phase));
    const k=min(2.2,max(vertical?1.09:.94,min(w/840,h/534)));
    const [u,v]=trajectory(s,0);
    c.save();
    c.translate(x,0);
    c.globalCompositeOperation='lighter';
    const split=fit(.22,.42,s)*(1-fit(.77,.94,s));
    const altitude=vertical?.679:.643;
    const reflection=fit(.30,.64,s)*a;
    atmosphereGlow(c,u*w,altitude*h,w*.19,h*.086,'#377bff',reflection*.4);
    atmosphereGlow(c,(u+.061)*w,altitude*h,w*.117,h*.077,'#ff577b',reflection*.54*split);
    // The fragments dissolve above the skyline, even on narrow viewports.
    fragment(c,s,t,w,h,k,a*split,1);
    fragment(c,s,t,w,h,k,a,0);
    const flash=1-fit(.001,.065,Math.abs(s-.275));
    if(flash>0)atmosphereGlow(c,u*w,v*h,k*65,k*45,'#ffd7bc',.19*a*flash);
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
    if(sky==='evening')return;
    const a=c.globalAlpha;
    c.save();
    if(sky==='night'){
      // In the portrait crop the caption occupies the left side. Keep the
      // split between the text and the vertical scene switcher.
      const screen=vertical?(left+.53*span)/.60:span;
      comets(c,t,vertical?.244*screen:left,vertical?.91*screen:span,vertical?.54*h:h,a,vertical);
      bridge(c,t,left,span,h,a,vertical);
    }
    town(c,sky,t,left,span,h,vertical,a);
    crossing(c,t,left,span,h,sky,a,vertical);
    c.restore();
  };
})();
