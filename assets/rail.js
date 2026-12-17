// All five layers belong to one perspective drawing. Move the original
// cloud bank behind the mountains and keep the train between the two ribs.
(() => {
  'use strict';
  const scene=document.querySelector('.rail-scene');
  const poster=document.querySelector('.sky-layer.evening');
  if(!scene || !poster || navigator.connection?.saveData)return;
  let pending=false, cloud, train, time=0, last, retryAt=0, attempts=0;
  async function prepare(){
    pending=true;
    try {
      const images=await Promise.all(['sky','cloud','far','train','near'].map(async name=>{
        const image=new Image();
        image.alt='';
        image.className='rail-'+name;
        image.decoding='async';
        image.src='assets/harbor/rail-'+name+'.webp';
        try {
          await image.decode();
        } catch {
          // Retry only this layer once on a transient connection failure.
          image.src+='?retry=1';
          await image.decode();
        }
        return image;
      }));
      scene.replaceChildren(...images);
      cloud=images[1];
      train=images[3];
      scene.classList.add('ready');
      if(document.body.dataset.sky==='evening')document.querySelector('#time-notice').textContent='';
    } catch {
      // A failed layer must never leave a hole in the still painting.
      attempts++;
      retryAt=performance.now()+Math.min(30000,3000*2**attempts);
    } finally {pending=false}
  }
  window.paintRail=t=>{
    if (!train){
      // The mini preview already covers the frame. A stalled or failed
      // desktop poster must not block the independent animation layers.
      if(!pending && attempts<3 && performance.now()>=retryAt)prepare();
      return;
    }
    // Use the shared animation clock so pause, hidden tabs and open
    // galleries suspend the crossing. Reset only while both ends are hidden.
    if(last!==undefined)time+=Math.min(.08,t-last);
    last=t;
    const phase=(time+4)%15.5-4;
    const s=Math.exp(-.147*phase);
    train.style.transform='scale('+s.toFixed(6)+')';
    const drift=3.65*Math.sin(.092*time), rise=.74*Math.sin(.157*time);
    cloud.style.transform='translate3d('+drift.toFixed(3)+'%,'+rise.toFixed(3)+'%,0) scale('+(1.015-.015*Math.cos(.17*time)).toFixed(5)+')';
  };
})();
