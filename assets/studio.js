'use strict';
const homepageTitle = document.title;
const $ = selector => document.querySelector(selector);
const pad = n => String(n).padStart(2,'0');
const home = $('#home'), reader = $('#reader'), light = $('#lightbox');
const caption = $('#caption'), prints = $('#prints');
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
// Use smaller prints for the original sample photos only. Uploaded photos keep their own URLs.
const printsPattern = /^photos\/(?:summer-[13]|cherry-[13]|tide-[13]|window-[12]|sunflowers-[14]|shore-[12])\.webp$/;
function picture(pic,lazy = true,preview = false) {
  const img = node('img');
  if (lazy) img.loading = 'lazy';
  img.alt = pic.alt;
  img.draggable = false;
  if (preview && printsPattern.test(pic.src)) {
    img.onerror = () => { img.onerror = null; img.src = pic.src; };
    img.src = pic.src.replace('photos/', 'assets/prints/');
  } else img.src = pic.src;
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
// Reveal each print only once. Items remain visible without IntersectionObserver.
const entrance = 'IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('arrived');
    entrance.unobserve(entry.target);
  }
}, {rootMargin:'0px 0px -3% 0px'}) : null;
function reveal(items) {
  if (!entrance) return;
  items.forEach((item,index)=>{
    item.classList.add('incoming');
    item.style.setProperty('--wait', (index%3)*65+'ms');
    entrance.observe(item);
  });
}
function select(i) {
  if (!featured.length) return;
  const previous = current;
  current = (i+featured.length) % featured.length;
  const p = featured[current];
  for (let k=0; k<featured.length; k++) {
    prints.children[k].setAttribute('aria-pressed',k===current);
  }
  const cover = $('#cover');
  const outgoing = cover.querySelector('.ready, .underlay')?.cloneNode();
  cover.dataset.direction = i < previous ? 'back' : 'next';
  const photo = p.images[0];
  const shot = focus(picture(photo,false),photo);
  shot.fetchPriority = 'high';
  cover.href = '#p/' + p.id;
  cover.setAttribute('aria-label','查看组照 · ' + p.title);
  cover.hidden = false;
  // Immediately show the cached thumbnail when a larger file is still loading.
  const print = prints.children[current].firstElementChild;
  cover.replaceChildren();
  const windowFrame = node('span',null,'image-window');
  cover.append(windowFrame);
  if (outgoing && previous!==current && !document.body.classList.contains('still')) {
    outgoing.className='outgoing';
    outgoing.alt='';
    const retire = () => outgoing.remove();
    outgoing.addEventListener('animationend',retire,{once:true});
    outgoing.addEventListener('animationcancel',retire,{once:true});
    windowFrame.append(outgoing);
    // A suppressed or interrupted animation may never fire an animation event.
    setTimeout(retire,900);
  }
  if (print.complete && print.naturalWidth && print.src !== shot.src) {
    const underlay = print.cloneNode();
    underlay.className = 'underlay';
    windowFrame.append(underlay);
  }
  shot.onload = () => shot.classList.add('ready');
  shot.onerror = () => { if (!windowFrame.querySelector(".underlay")) shot.alt=photo.alt; else shot.remove(); };
  windowFrame.append(shot);
  if (shot.complete && shot.naturalWidth) shot.classList.add('ready');
  const legend = node('span',null,'legend');
  if (p.location) legend.append(icon('map-pin'),node('span',p.location));
  legend.append(node('small',pad(p.images.length)+' 张'));
  cover.append(legend);
  const seal = node('span','雪見','seal');
  seal.setAttribute('aria-hidden','true');
  const panel = node('div',null,'label');
  const label = node('div',null,'description');
  const meta = node('div',null,'meta');
  meta.append(node('span',pad(current+1)+' / '+pad(featured.length),'count'),node('i'),node('span',p.category || '人像写真'),node('time',displayDate(p)));
  const size = Array.from(p.title).length;
  const title = node('h1',p.title,size>7?'extra':size>4?'long':'');
  if (size<=7 && /^[\u3040-\u30ff\u3400-\u9fff]+$/u.test(p.title)) {
    title.setAttribute('aria-label',p.title);
    title.replaceChildren(...Array.from(p.title,(ch,n)=>{
      const glyph = node('span',ch);
      glyph.style.setProperty('--order',n);
      glyph.setAttribute('aria-hidden','true');
      return glyph;
    }));
  }
  label.append(meta,title);
  if (p.subtitle) {
    const written = /^[A-Za-z .,\u0027-]{1,22}$/.test(p.subtitle);
    const subtitle = node('p',p.subtitle,written?'signature':'translation');
    if (written) subtitle.append(seal);
    label.append(subtitle);
  }
  const read = link(p,'open');
  read.append(node('span','查看组照'),icon('move-right'));
  panel.append(label,read);
  caption.replaceChildren(panel);
  drawIcons();
}
function focus(img,pic) {
  if (pic.focus) {
    const [x,y,mx,my] = pic.focus;
    img.style.setProperty('--x',x+'%');
    img.style.setProperty('--y',y+'%');
    img.style.setProperty('--mx',mx+'%');
    img.style.setProperty('--my',my+'%');
  }
  return img;
}
function showCollection(category) {
  const filtered = posts.filter(p => !category || p.category === category);
  for (const card of $('#albums').children) entrance?.unobserve(card);
  $('#albums').replaceChildren(...filtered.map(p => {
    const card = link(p,'card'), fig = node('figure'), row = node('figcaption');
    const thumbnail = focus(picture(p.images[0],true,true),p.images[0]);
    const index = node('span',pad(p.images.length),'frames');
    index.prepend(icon('images'));
    fig.append(thumbnail,index);
    row.append(node('strong',p.title), icon('arrow-up-right'));
    card.append(fig,row,node('small',[displayDate(p),p.category].filter(Boolean).join('　/　')));
    return card;
  }));
  reveal(document.querySelectorAll('.card'));
  for (const button of $('#filters').children) {
    button.setAttribute('aria-pressed',button.value === category);
  }
  drawIcons();
}
function render() {
  featured = posts.slice(0,5);
  if (!posts.length) {
    caption.textContent = '雪见樱的摄影小馆 · 暂无写真';
    return;
  }
  featured.forEach((p,i) => {
    const pic = p.images[0];
    const img = focus(picture(pic,false,true),pic);
    img.alt = '';
    const b = node('button',null,'print');
    b.setAttribute('aria-label','切换到' + p.title);
    b.onclick = () => { if (i !== current) select(i); else enterStory(p.id); };
    b.append(img);
    prints.append(b);
  });
  $('#controls').hidden = featured.length < 2;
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
  const preview = $('#journal-image');
  const wide = matchMedia('(min-width: 901px)');
  let lastPreview;
  function showPreview(post) {
    if (!wide.matches || !post || lastPreview === post) return;
    lastPreview = post;
    const photo = post.images.at(-1);
    const img = picture(photo, !preview.childElementCount, true);
    img.alt = '';
    const show = () => {
      if (lastPreview !== post) return;
      preview.append(img);
      while (preview.childElementCount>2) preview.firstChild.remove();
    };
    if (!preview.childElementCount) show();
    else img.decode().then(show,()=>{ if (lastPreview===post) lastPreview=null; });
  }
  showPreview(notes[0]);
  wide.addEventListener('change',()=>showPreview(notes[0]));
  for (const p of notes) {
    const row = link(p,'note');
    const text = node('div');
    text.append(node('h3',p.title),node('p',p.body.split('\n')[0]));
    row.addEventListener('pointerenter',()=>showPreview(p));
    row.addEventListener('focus',()=>showPreview(p));
    row.append(picture(p.images.at(-1),true,true),node('time',displayDate(p)),text,icon('arrow-up-right'));
    $('#notes').append(row);
  }
  $('#about-image').append(picture(posts[0].images.at(-1),true,posts[0].images.at(-1).src==='photos/summer-3.webp'));
  reveal(document.querySelectorAll('.page h2, .note, #about-image, #about p'));
  $('#year').textContent = new Date().getFullYear();
  drawIcons();
  route();
  const target = ['#home','#works','#journal','#about'].find(s=>s===location.hash);
  if (target) $(target).scrollIntoView({behavior:'instant'});
}

// One browser entry per layer. Paging within a layer replaces that entry.
function enterStory(id) {
  if (reader.open) history.replaceState(history.state,'','#p/'+id);
  else history.pushState({layer:'story'},'','#p/'+id);
  route();
}
document.addEventListener('click', e => {
  const item = e.target.closest('a[href^="#p/"]');
  if (!item || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  enterStory(item.hash.slice(3));
});
function route() {
  const [id,index] = location.hash.startsWith('#p/') ? location.hash.slice(3).split('/') : [];
  const p = posts.find(post => post.id === id);
  if (!p) {
    if (light.open) light.close();
    if (reader.open) reader.close();
    article = null;
    document.title = homepageTitle;
    return;
  }
  if (article !== p || !reader.open) renderArticle(p);
  if (index && /^[0-9]+$/.test(index) && p.images[index-1]) showPhoto(index-1);
  else if (light.open) light.close();
}
function renderArticle(p) {
  article = p;
  document.title = p.title+' · 雪见樱的摄影小馆';
  const story = $('#story');
  const title = node('h2',p.title);
  title.id = 'article-title';
  const meta = node('div',null,'story-meta');
  meta.textContent = [displayDate(p),p.location,p.category].filter(Boolean).join('　/　');
  story.replaceChildren(title,meta);
  if (p.subtitle) {
    const sub = node('div',p.subtitle,'byline');
    title.after(sub);
  }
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
function leaveLayer(layer) {
  if (history.state?.layer===layer) {
    history.back();
    return;
  }
  const url = layer==='photo' ? '#p/'+article.id : location.pathname+location.search;
  history.replaceState(null,'',url);
  route();
}
window.addEventListener('popstate',route);
reader.oncancel = e => {e.preventDefault();leaveLayer('story')};
$('#reader .close').onclick = () => leaveLayer('story');
function zoom(i) {
  const n = article.images.length;
  const index = (i+n)%n;
  const path = '#p/'+article.id+'/'+(index+1);
  if (light.open) history.replaceState(history.state,'',path);
  else history.pushState({layer:'photo'},'',path);
  showPhoto(index);
}
function showPhoto(index) {
  const photos = article.images;
  const direction = (index-selectedPhoto+photos.length)%photos.length===1 ? 1 : -1;
  selectedPhoto = index;
  const image = picture(photos[selectedPhoto],false);
  image.style.setProperty('--step',direction*24+'px');
  $('#lightbox figure').replaceChildren(image);
  $('#light-index').textContent = pad(selectedPhoto+1)+' / '+pad(photos.length);
  $('.light-prev').hidden = $('.light-next').hidden = photos.length < 2;
  if (!light.open) light.showModal();
}
light.oncancel = e => {e.preventDefault();leaveLayer('photo')};
$('#lightbox .close').onclick = () => leaveLayer('photo');
$('.light-prev').onclick = () => zoom(selectedPhoto-1);
$('.light-next').onclick = () => zoom(selectedPhoto+1);
function toggleMenu(open) {
  $('#nav').classList.toggle('visible',open);
  $('#toggle').setAttribute('aria-expanded',open);
  $('#toggle').replaceChildren(icon(open?'x':'menu'));
  drawIcons();
}
const toggle = $('#toggle');
const flipMenu = () => toggleMenu(!$('#nav').classList.contains('visible'));
let menuTouch;
toggle.addEventListener('touchstart', e => {
  menuTouch = e.touches.length===1 ? e.touches[0] : null;
},{passive:true});
// Some mobile browsers discard the synthesized click just after a quick swipe.
toggle.addEventListener('touchend', e => {
  const end = e.changedTouches[0];
  if (!menuTouch || !e.cancelable || e.touches.length ||
      Math.hypot(end.clientX-menuTouch.clientX,end.clientY-menuTouch.clientY)>12) return;
  e.preventDefault();
  menuTouch = null;
  flipMenu();
},{passive:false});
toggle.onclick = flipMenu;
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
  let start, blockClick=false;
  element.addEventListener('pointerdown',e => {
    blockClick=false;
    start=e.isPrimary && e.button===0 && !e.target.closest('button, nav, header, .open, .scroll') ? e : null;
    if (start && e.pointerType==='mouse') e.target.setPointerCapture(e.pointerId);
  });
  element.addEventListener('pointercancel',()=>{start=null});
  element.addEventListener('pointerup',e=>{
    if(!start || e.pointerId!==start.pointerId) return;
    const dx=e.clientX-start.clientX, dy=e.clientY-start.clientY;
    if (Math.abs(dx)>38 && Math.abs(dx)>1.3*Math.abs(dy)) {
      blockClick=true;
      move(dx<0 ? 1 : -1);
    }
    start=null;
  });
  element.addEventListener('click',e=>{
    if(blockClick && e.detail) {
      e.stopPropagation();
      e.preventDefault();
      blockClick=false;
    }
  },true);
}
swipe(home,dir=>select(current+dir));
swipe(light,dir=>zoom(selectedPhoto+dir));

const navLinks = [...$('#nav').querySelectorAll('a[href^="#"]')];
function currentSection() {
  if ($('#nav').classList.contains('visible')) toggleMenu(false);
  const last = window.scrollY+innerHeight >= document.documentElement.scrollHeight-4;
  const active = last ? navLinks.at(-1) : navLinks.filter(a=>!a.hidden && $(a.hash).getBoundingClientRect().top<=innerHeight*.32).at(-1);
  for (const link of navLinks) {
    if (link === active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',currentSection,{passive:true});
window.addEventListener('resize',currentSection);
$('#nav').addEventListener('focusout',e=>{
  if (e.relatedTarget && !$('#nav').contains(e.relatedTarget) && e.relatedTarget !== $('#toggle')) toggleMenu(false);
});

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

// The official embed owns playback and pause. Unmounting it stops the previous track.
const sound = $('#sound');
const musicPanel = $('#music-panel'), musicPlayer = $('#music-player');
const fold = $('#music-fold');
const tracks = [...document.querySelectorAll('#music-tracks button')];
let selectedTrack = tracks[0];
function loadTrack(button) {
  if (button === selectedTrack && musicPlayer.firstChild) return;
  selectedTrack = button;
  const {track, album, netease} = button.dataset;
  for (const item of tracks) item.setAttribute('aria-pressed',item === button);
  $('#music-title').textContent = track;
  $('#music-fold span').textContent = track;
  $('#music-link').href = 'https://music.163.com/song?id=' + netease;
  const frame = node('iframe');
  frame.title = 'Apple Music · RADWIMPS · ' + track;
  frame.allow = 'autoplay; encrypted-media; fullscreen; clipboard-write';
  frame.src = 'https://embed.music.apple.com/cn/album/' + album;
  musicPlayer.replaceChildren(frame);
}
function foldMusic(compact) {
  musicPanel.classList.toggle('compact',compact);
  fold.setAttribute('aria-expanded',!compact);
  fold.title = compact ? '展开播放器' : '收起播放器';
  fold.setAttribute('aria-label',compact ? fold.title + ' · ' + selectedTrack.dataset.track : fold.title);
}
fold.onclick = () => foldMusic(!musicPanel.classList.contains('compact'));
function toggleMusic(open) {
  foldMusic(false);
  musicPanel.hidden = !open;
  sound.setAttribute('aria-expanded',open);
  sound.title = open ? '停止并关闭背景音乐' : '打开背景音乐';
  sound.setAttribute('aria-label',sound.title);
  if (open) {
    loadTrack(selectedTrack);
    selectedTrack.focus({preventScroll:true});
  } else {
    musicPlayer.replaceChildren();
    sound.focus({preventScroll:true});
  }
}
sound.onclick = () => toggleMusic(musicPanel.hidden);
$('#music-close').onclick = () => toggleMusic(false);
for (const track of tracks) track.onclick = () => loadTrack(track);
musicPanel.addEventListener('keydown',e=>{
  if (e.key==='Escape') toggleMusic(false);
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') e.stopPropagation();
});
// The art is rendered in layers so changing the time of day never interrupts a portrait.
const timeButtons = [...document.querySelectorAll('#time button')];
async function setTime(next) {
  home.dataset.request = next;
  const layer = $('.sky-layer.'+next);
  if (!layer.src && layer.dataset.src) {
    const source = layer.closest('picture')?.querySelector('source');
    if(source) source.srcset = source.dataset.srcset;
    layer.src = layer.dataset.src;
  }
  try {
    await layer.decode();
  } catch {
    if (layer.dataset.src) layer.removeAttribute('src');
    if (home.dataset.request===next) {
      const error = $('#time-notice');
      error.textContent = '场景未能加载，请重试。';
      setTimeout(()=>{error.textContent=''},4000);
    }
    return;
  }
  if (home.dataset.request !== next) return;
  home.dataset.time = next;
  document.body.dataset.sky = next;
  document.querySelector('meta[name="theme-color"]').content = {night:'#080e32',day:'#115994',evening:'#442453'}[next];
  document.dispatchEvent(new Event('skychange'));
  $('#time-notice').textContent = '';
  const url = new URL(location.href);
  if (url.searchParams.has('sky') && url.searchParams.get('sky')!==next) {
    url.searchParams.set('sky',next);
    history.replaceState(history.state,'',url);
  }
  try { sessionStorage.setItem('haru-sky-v2',next) } catch { /* Continue without storage */ }
  for (const b of timeButtons) b.setAttribute('aria-pressed', b.dataset.time===next);
}
timeButtons.forEach(b=>b.onclick=()=>setTime(b.dataset.time));
const requestedSky = new URLSearchParams(location.search).get('sky');
if (['day','evening','night'].includes(requestedSky)) setTime(requestedSky);
else try {
  const preferred = sessionStorage.getItem('haru-sky-v2');
  if (['evening','day'].includes(preferred)) setTime(preferred);
} catch { /* Storage is optional */ }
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
