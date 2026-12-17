'use strict';
const choices = Array.from(document.querySelectorAll('.switch a'));
const gallery = document.querySelector('section');
function display() {
  const view = location.hash === '#lens' ? 1 : 0;
  gallery.dataset.view = view ? 'lens' : 'body';
  document.querySelectorAll('article').forEach((item,i)=>{item.hidden = i!==view});
  document.querySelectorAll('#model img').forEach((item,i)=>{item.hidden = i!==view});
  choices.forEach((item,i)=>{
    if (i===view) item.setAttribute('aria-current','true');
    else item.removeAttribute('aria-current');
  });
  document.title = (view ? 'RF45mm F1.2 STM' : 'EOS R8')+' · 摄影器材 · 雪见樱的摄影小馆';
}
document.querySelector('.switch').addEventListener('keydown',e=>{
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const next=choices.find(a=>!a.hasAttribute('aria-current'));
  next.focus();
  next.click();
});
choices.forEach(item=>item.onclick=e=>{
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  history.replaceState(null,'',item.hash);
  display();
});
window.addEventListener('hashchange',display);
window.lucide?.createIcons({attrs:{'aria-hidden':'true'}});
display();
