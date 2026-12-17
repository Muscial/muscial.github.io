'use strict';
const $ = selector => document.querySelector(selector);
const pad = n => String(n).padStart(2,'0');
const home = $('#home'), reader = $('#reader'), light = $('#lightbox');
const number = $('#number'), caption = $('#caption'), frames = $('#frames'), prints = $('#prints');
let posts = [], featured = [], current = 0, article, selectedPhoto = 0;
const node = (tag,text,cls) => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function icon(name) {
  const el = node('i');
  el.dataset.lucide = name;
  return el;
}
function drawIcons() {
  window.lucide?.createIcons({attrs:{'aria-hidden':'true'}});
}
function picture(pic,lazy = true) {
  const img = node('img');
  if (lazy) img.loading = 'lazy';
  img.alt = pic.alt;
  img.draggable = false;
  img.src = pic.src;
  return img;
}
function link(post,cls) {
  const a = node('a',null,cls);
  a.href = '#p/' + post.id;
  return a;
}
function displayDate(post) {
  return post.date.replaceAll('-', '.');
}
function select(i) {
  current = (i+featured.length) % featured.length;
  const p = featured[current];
  if (!p) return;
  for (let k = 0; k < featured.length; k++) {
    const on = k === current;
    const frame = frames.children[k];
    frame.classList.toggle('active', on);
    frame.setAttribute('aria-hidden', !on);
    prints.children[k].setAttribute('aria-pressed', on);
  }
  home.toggleAttribute('data-darken',p.images[0].src !== 'photos/summer-1.webp');
  const panel = node('div'), meta = node('div',null,'meta');
  meta.append(node('span',p.category || '人像写真'),node('i'),node('time',displayDate(p)));
  const size = Array.from(p.title).length;
  const title = node('h1',p.title,size>7?'extra':size>4?'long':'');
  panel.append(meta,title);
  if (p.subtitle) {
    const written = /^[a-z .,'-]{1,22}$/i.test(p.subtitle);
    panel.append(node('p',p.subtitle,'signature'+(written?'':' sub')));
  }
  const read = link(p,'open');
  read.append(node('span','查看组照'),icon('move-right'));
  panel.append(read);
  caption.replaceChildren(panel);
  number.textContent = pad(current + 1);
  $('#meter').style.setProperty('--progress',(current+1)/featured.length);
  drawIcons();
}
function showCollection(category) {
  const filtered = posts.filter(p => !category || p.category === category);
  $('#albums').replaceChildren(...filtered.map(p => {
    const card = link(p,'card'), fig = node('figure'), row = node('figcaption');
    fig.append(picture(p.images[0]));
    row.append(node('strong',p.title), icon('arrow-up-right'));
    card.append(fig,row,node('small',[displayDate(p),p.category].filter(Boolean).join('　/　')));
    return card;
  }));
  for (const button of $('#filters').children) {
    button.setAttribute('aria-pressed',button.value === category);
  }
  drawIcons();
}
function render() {
  featured = posts.slice(0,5);
  if (!posts.length) {
    caption.textContent = '晴日照相馆 · 暂无写真';
    return;
  }
  featured.forEach((p,i) => {
    const pic = p.images[0];
    const frame = node('div',null,'frame');
    if (pic.focus) {
      const [x,y,mx,my] = pic.focus;
      frame.style.setProperty('--x',x+'%');
      frame.style.setProperty('--y',y+'%');
      frame.style.setProperty('--mobile-x',mx+'%');
      frame.style.setProperty('--mobile-y',my+'%');
    } else {
      frame.dataset.cover = pic.src.split('/').pop().split('.')[0];
    }
    const img = picture(pic,false);
    img.fetchPriority = i ? 'low' : 'high';
    frame.append(img);
    frames.append(frame);
    const b = node('button',null,'print');
    b.setAttribute('aria-label','切换到' + p.title);
    b.onclick = () => { if (i !== current) select(i); };
    b.append(picture(pic,false));
    prints.append(b);
  });
  $('#controls').hidden = featured.length < 2;
  $('#total').textContent = pad(featured.length);
  $('#prev').onclick = () => select(current-1);
  $('#next').onclick = () => select(current+1);
  select(0);
  const categories = [...new Set(posts.map(p => p.category).filter(Boolean))];
  if (categories.length > 1) for (const cat of ['',...categories]) {
    const b = node('button',cat || '全部');
    b.value = cat;
    b.onclick = () => showCollection(cat);
    $('#filters').append(b);
  }
  showCollection('');
  const notes = posts.filter(p=>p.body.trim()).sort((a,b)=>b.date.localeCompare(a.date));
  $('#journal').hidden = !notes.length;
  $('nav [href="#journal"]').hidden = !notes.length;
  for (const p of notes) {
    const row = link(p,'note');
    const text = node('div');
    text.append(node('h3',p.title),node('p',p.body.split('\n')[0]));
    row.append(picture(p.images.at(-1)),node('time',displayDate(p)),text,icon('arrow-up-right'));
    $('#notes').append(row);
  }
  $('#about-image').append(picture(posts[0].images.at(-1)));
  $('#year').textContent = new Date().getFullYear();
  drawIcons();
  route();
  const target = ['#home','#works','#journal','#about'].find(s=>s===location.hash);
  if (target) $(target).scrollIntoView({behavior:'instant'});
}

function route() {
  const id = location.hash.split('#p/')[1];
  const p = posts.find(post => post.id === id);
  if (light.open) light.close();
  if (!p) {
    if (reader.open) reader.close();
    document.title = '晴日照相馆 · Haru Photo Studio';
    return;
  }
  article = p;
  document.title = p.title+' · 晴日照相馆';
  const story = $('#story');
  const title = node('h2',p.title);
  title.id = 'article-title';
  const meta = node('div',null,'story-meta');
  meta.textContent = [displayDate(p),p.location,p.category].filter(Boolean).join('　/　');
  story.replaceChildren(title,meta);
  const body = p.body.split(/\n\s*\n/).map(t=>t.trim()).filter(Boolean);
  p.images.forEach((pic,i) => {
    const b = node('button',null,'plate');
    b.setAttribute('aria-label','放大查看第'+(i+1)+'张照片');
    b.append(picture(pic,i>0));
    b.onclick = () => zoom(i);
    story.append(b);
    if (body[i]) story.append(node('p',body[i]));
  });
  for (const text of body.slice(p.images.length)) story.append(node('p',text));
  if (p.images.some(pic=>/^photos\/(summer|cherry|tide|window|sunflowers|shore)-\d+\.webp$/.test(pic.src))) {
    const credits = $('#credits').cloneNode(false);
    credits.removeAttribute('id');
    credits.textContent = '示例写真 · Unsplash 摄影师署名';
    credits.className = 'source';
    story.append(credits);
  }
  if (posts.length>1) {
    const next = posts[(posts.indexOf(p)+1)%posts.length];
    const a = link(next,'text-link');
    a.append('下一组　'+next.title,icon('arrow-right'));
    story.append(a);
  }
  if (!reader.open) reader.showModal();
  reader.scrollTop = 0;
  drawIcons();
}
function closeArticle() {
  history.replaceState(null,'',location.pathname+location.search);
  route();
}
window.addEventListener('hashchange',route);
reader.oncancel = e => {e.preventDefault();closeArticle()};
$('#reader .close').onclick = closeArticle;
function zoom(i) {
  const photos = article.images;
  selectedPhoto = (i + photos.length) % photos.length;
  $('#lightbox figure').replaceChildren(picture(photos[selectedPhoto],false));
  $('#light-index').textContent = pad(selectedPhoto+1)+' / '+pad(photos.length);
  $('.light-prev').hidden = $('.light-next').hidden = photos.length < 2;
  if (!light.open) light.showModal();
}
$('#lightbox .close').onclick = () => light.close();
$('.light-prev').onclick = () => zoom(selectedPhoto-1);
$('.light-next').onclick = () => zoom(selectedPhoto+1);
function toggleMenu(open) {
  $('#nav').classList.toggle('visible',open);
  $('#toggle').setAttribute('aria-expanded',open);
  $('#toggle').replaceChildren(icon(open?'x':'menu'));
  drawIcons();
}
$('#toggle').onclick = () => toggleMenu(!$('#nav').classList.contains('visible'));
document.addEventListener('click',e => {
  if ($('#nav').classList.contains('visible') && !e.composedPath().includes($('#toggle'))) toggleMenu(false);
});
document.addEventListener('keydown',e => {
  if(e.key==='Escape' && $('#nav').classList.contains('visible')) toggleMenu(false);
  if (e.altKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  const dir = e.key === 'ArrowLeft'?-1:1;
  if(light.open) zoom(selectedPhoto+dir);
  else if (!reader.open && home.getBoundingClientRect().bottom > innerHeight*.4) select(current+dir);
});
function swipe(element,move) {
  let start;
  element.addEventListener('pointerdown',e => {
    start = !e.target.closest('button,a') && e.isPrimary ? e : null;
  });
  element.addEventListener('pointercancel',()=>{start=null});
  element.addEventListener('pointerup',e=>{
    if(!start || e.pointerId !== start.pointerId) return;
    const dx = e.clientX-start.clientX, dy = e.clientY-start.clientY;
    if (Math.abs(dx)>44 && Math.abs(dx)>1.3*Math.abs(dy)) move(dx<0 ? 1:-1);
    start = null;
  });
}
swipe(home,dir=>select(current+dir));
swipe(light,dir=>zoom(selectedPhoto+dir));

// Damped movement follows the pointer and stops when the photo settles.
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches) {
  let x=0,y=0,vx=0,vy=0,tx=0,ty=0,raf;
  function move() {
    vx = (vx+(tx-x)*.054)*.78;
    vy = (vy+(ty-y)*.054)*.78;
    x+=vx;y+=vy;
    frames.style.setProperty('--mx',x+'px');
    frames.style.setProperty('--my',y+'px');
    raf = (Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(vx)+Math.abs(vy)>.04) ? requestAnimationFrame(move) : null;
  }
  home.addEventListener('pointermove',e => {
    tx=(.5-e.clientX/innerWidth)*14;
    ty=(.5-e.clientY/innerHeight)*9;
    if(!raf) move();
  });
  home.addEventListener('pointerleave',()=>{tx=ty=0;if(!raf)move()});
}

const expand = $('#expand');
expand.hidden = !document.fullscreenEnabled;
expand.onclick = async () => {
  if(document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener('fullscreenchange',()=>{
  const on = !!document.fullscreenElement;
  expand.title = on?'退出全屏':'全屏浏览';
  expand.setAttribute('aria-label',expand.title);
  expand.replaceChildren(icon(on?'minimize':'maximize'));
  drawIcons();
});

// Sparse, original bell notes. No audio runs until the listener opts in.
let audio, timer, beat=0;
const sound = $('#sound');
function chime() {
  const notes = [62,69,73,76,74,69,64,66,59,66,69,73,76,69,64,61];
  const n = notes[beat++ % notes.length];
  const t=audio.currentTime;
  for(const harmonic of [1,2,3]) {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = 440 * 2**((n-69)/12) * harmonic;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.052/harmonic**2,t+.085);
    gain.gain.exponentialRampToValueAtTime(.00005,t+4.6/harmonic);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t+5);
  }
}
sound.hidden = !window.AudioContext;
sound.onclick = async () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    await audio.suspend();
  } else {
    audio ||= new AudioContext();
    await audio.resume();
    chime();
    timer = setInterval(chime,1200);
  }
  sound.setAttribute('aria-pressed',!!timer);
  sound.title = timer?'关闭背景音乐':'开启背景音乐';
  sound.setAttribute('aria-label',sound.title);
  $('#sound b').textContent = timer?'On':'Off';
};
drawIcons();
fetch('content.json').then(r=>{
  if (!r.ok) throw Error(r.status);
  return r.json();
}).then(doc=>{
  posts = doc.posts.filter(p => p.images.length);
  render();
}).catch(err=>{
  console.error(err);
  const retry = node('button','相册加载失败，点此重试');
  retry.onclick = ()=>location.reload();
  caption.replaceChildren(retry);
});
