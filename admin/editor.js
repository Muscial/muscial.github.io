'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const fields = [...document.querySelectorAll('[data-field]')];
  const sliders = [...document.querySelectorAll('#adjust input[type=range]')];
  const icons = () => window.lucide?.createIcons();
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
  const today = () => {
    const now = new Date();
    return new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const pad = n => String(n).padStart(2, '0');
  let doc, base, selected = 0, files = new Map();
  let revision = 0, saved = 0, timer, pending = Promise.resolve();
  const current = () => doc.posts[selected];
  const urls = new Map();
  const status = text => { $('status').textContent = text; };
  function notice(text = '') {
    $('notice').textContent = text;
    $('notice').hidden = !text;
  }
  function node(tag, text = '', className = '') {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }
  function icon(name) {
    const item = node('i');
    item.dataset.lucide = name;
    return item;
  }
  function button(name, label, action, disabled = false, showText = false) {
    const b = node('button', '', 'quiet');
    b.title = label;
    b.append(icon(name));
    if (showText) b.append(label);
    else b.setAttribute('aria-label', label);
    b.disabled = disabled;
    b.onclick = action;
    return b;
  }
  function url(src) {
    if (!files.has(src)) return '../' + src;
    if (!urls.has(src)) urls.set(src, URL.createObjectURL(files.get(src)));
    return urls.get(src);
  }
  function picture(image, size = 'preview') {
    const img = node('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = image.alt;
    const src = image[size] || image.preview || image.src;
    if (src !== image.src) img.onerror = () => {
      img.onerror = null;
      img.src = url(image.src);
    };
    img.src = url(src);
    return img;
  }
  function prune() {
    const used = Albums.sources(doc);
    for (const src of files.keys()) if (!used.has(src)) files.delete(src);
    for (const [src, value] of urls) {
      if (!files.has(src)) {
        URL.revokeObjectURL(value);
        urls.delete(src);
      }
    }
  }

  function save() {
    clearTimeout(timer);
    const version = revision;
    const snapshot = structuredClone({ doc, base, files, selected });
    status('正在保存…');
    pending = pending.then(() => Albums.draft(snapshot)).then(() => {
      saved = version;
      if (revision === version) status('本机草稿已保存');
    }).catch(() => {
      status('草稿保存失败');
      notice('请检查浏览器的本地存储权限和可用空间。关闭此页可能会丢失改动。');
    });
    return pending;
  }
  function changed() {
    revision++;
    $('publish').disabled = !current() || Albums.equal(doc, base);
    status('有未保存的改动');
    clearTimeout(timer);
    timer = setTimeout(save, 650);
  }
  window.addEventListener('beforeunload', event => {
    if (revision !== saved) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && revision !== saved) save();
  });

  function renderList() {
    $('count').textContent = pad(doc.posts.length);
    $('posts').replaceChildren(...doc.posts.map((post, i) => {
      const b = node('button', '', 'post');
      b.setAttribute('aria-current', String(i === selected));
      b.onclick = () => { selected = i; render(); };
      const thumb = node('span', '', 'thumb');
      thumb.append(icon('image'));
      const text = node('span');
      text.append(node('strong', post.title || '未命名作品'), node('small', [i === 0 && '首页', post.date, post.images.length + ' 张'].filter(Boolean).join(' · ')));
      b.append(post.images.length ? picture(post.images[0], 'thumb') : thumb, text);
      return b;
    }));
    icons();
  }

  function move(items, index, delta) {
    items.splice(index + delta, 0, items.splice(index, 1)[0]);
    if (items === doc.posts) selected += delta;
    update();
  }

  function renderPhotos() {
    const images = current().images;
    $('photo-count').textContent = pad(images.length);
    $('photos').replaceChildren(...images.map((image, i) => {
      const box = node('figure', '', 'photo');
      const view = node('button', '', 'picture');
      view.title = '调整照片';
      view.append(picture(image), node('span', i ? pad(i + 1) : '封面'));
      view.onclick = () => adjust(image);
      const row = node('div', '', 'row');
      const actions = node('div', '', 'actions');
      const remove = button('trash-2', '移除照片', () => {
        if (!confirm('从作品中移除这张照片？')) return;
        images.splice(i, 1);
        update();
      });
      remove.classList.add('danger');
      actions.append(
        button('arrow-left', '前移照片', () => move(images, i, -1), i === 0),
        button('arrow-right', '后移照片', () => move(images, i, 1), i === images.length - 1),
        remove
      );
      row.append(button('sliders-horizontal', '调整', view.onclick, false, true), actions);
      const alt = node('input');
      alt.value = image.alt;
      alt.placeholder = '简述画面，供屏幕阅读器使用';
      alt.setAttribute('aria-label', '第 ' + (i + 1) + ' 张照片的替代文字');
      alt.oninput = () => {
        image.alt = alt.value;
        view.querySelector('img').alt = alt.value;
        changed();
      };
      box.append(view, row, alt);
      if (i === 0) box.append(button('scan', '封面取景', () => setFocus(image), false, true));
      return box;
    }));
    if (!images.length) {
      const drop = button('image-plus', '点击选择或拖入照片', () => $('files').click(), false, true);
      drop.id = 'drop';
      $('photos').append(drop);
    }
    icons();
  }

  function setFocus(photo) {
    const dialog = $('framing');
    const positions = [...dialog.querySelectorAll('input')];
    const thumbs = [...dialog.querySelectorAll('img')];
    function show() {
      thumbs.forEach((img,i) => {
        img.style.objectPosition = positions[i*2].value+'% '+positions[i*2+1].value+'%';
      });
    }
    positions.forEach((s,i) => {
      s.value = photo.focus?.[i] ?? s.defaultValue;
      s.oninput = show;
    });
    thumbs.forEach(img => {
      img.src = url(photo.src);
      img.nextElementSibling.hidden = true;
    });
    $('keep-focus').onclick = () => {
      photo.focus = positions.map(s=>Number(s.value));
      dialog.close();
      changed();
    };
    show();
    dialog.showModal();
  }

  function render() {
    const post = current();
    $('empty').hidden = !!post;
    $('article').hidden = !post;
    $('preview').disabled = !post;
    $('publish').disabled = !post || Albums.equal(doc, base);
    $('save').disabled = false;
    renderList();
    if (!post) return;
    $('index').textContent = '作品 ' + pad(selected + 1) + (selected ? '' : '　/　首页首屏');
    $('up').disabled = selected === 0;
    $('down').disabled = selected === doc.posts.length - 1;
    for (const field of fields) field.value = post[field.dataset.field];
    $('categories').replaceChildren(...[...new Set(doc.posts.map(p => p.category).filter(Boolean))].map(value => new Option(value, value)));
    renderPhotos();
  }
  function update() {
    prune();
    render();
    changed();
  }
  for (const field of fields) {
    field.oninput = () => {
      const key = field.dataset.field;
      current()[key] = field.value;
      if (key === 'title' || key === 'date') renderList();
      changed();
    };
  }
  $('add').onclick = $('start').onclick = () => {
    doc.posts.unshift({ id: 'post-' + uid(), title: '', subtitle: '', date: today(), location: '', category: '', body: '', images: [] });
    selected = 0;
    update();
    $('posts').scrollTo(0, 0);
    $('title').focus();
  };
  $('up').onclick = () => move(doc.posts, selected, -1);
  $('down').onclick = () => move(doc.posts, selected, 1);
  $('delete').onclick = () => {
    if (!confirm('删除「' + (current().title || '未命名作品') + '」及其草稿照片？已提交的照片文件将保留在仓库中。')) return;
    doc.posts.splice(selected, 1);
    selected = Math.max(0, Math.min(selected, doc.posts.length - 1));
    update();
  };
  $('save').onclick = save;
  $('restore').onclick = async () => {
    if (!confirm('用网站当前显示的作品替换本机草稿？未发布的照片和文字将丢失。')) return;
    $('work').textContent = '正在读取网站内容…';
    $('busy').showModal();
    try {
      base = await Albums.fromSite();
      doc = structuredClone(base);
      selected = 0;
      files.clear();
      notice();
      update();
      await save();
    } catch {
      notice('无法读取网站内容，已保留当前草稿。请检查网络或稍后再试。');
    } finally { $('busy').close(); }
  };

  for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
  $('busy').oncancel = e => e.preventDefault();
  $('preview').onclick = () => {
    const p = current();
    $('proof-content').replaceChildren(
      node('span', [p.date, p.location, p.category].filter(Boolean).join('　·　'), 'kicker'),
      node('h1', p.title || '未命名作品'), node('h3', p.subtitle),
      ...p.body.split(/\n\s*\n/).filter(Boolean).map(t => node('p', t)),
      ...p.images.map(image => picture(image, 'src'))
    );
    $('proof').showModal();
    $('proof').scrollTop = 0;
  };
  $('proof').onclose = () => $('proof-content').replaceChildren();

  // Work in oriented source pixels. The same geometry is used for preview and export.
  let source, target, rotation = 0, drag;
  const canvas = $('canvas');
  const val = name => Number($(name).value);
  function crop() {
    const width = rotation % 2 ? source.naturalHeight : source.naturalWidth;
    const height = rotation % 2 ? source.naturalWidth : source.naturalHeight;
    const ratio = val('ratio') || width / height;
    const w = Math.min(width, height * ratio) * 100 / val('zoom');
    const h = w / ratio;
    return { width, height, w, h, dx: width - w, dy: height - h };
  }

  // Match the preview and final pixels across browsers without Canvas filters.
  function tint(ctx, w, h, brightness, contrast, saturation) {
    const pixels = ctx.getImageData(0, 0, w, h);
    const data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const y = data[i] * .213 + data[i + 1] * .715 + data[i + 2] * .072;
      for (let j = i; j < i + 3; j++) {
        const v = y + (data[j] - y) * saturation;
        data[j] = (v * brightness - 127.5) * contrast + 127.5;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  function draw(dest, limit) {
    const { width, height, w, h, dx, dy } = crop();
    const scale = Math.min(1, limit / Math.max(w, h));
    dest.width = Math.max(1, Math.round(w * scale));
    dest.height = Math.max(1, Math.round(h * scale));
    const ctx = dest.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, dest.width, dest.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.save();
    ctx.scale(dest.width / w, dest.height / h);
    ctx.translate(width / 2 - dx * val('x') / 100, height / 2 - dy * val('y') / 100);
    ctx.rotate(rotation * Math.PI / 2);
    ctx.drawImage(source, -source.naturalWidth / 2, -source.naturalHeight / 2);
    ctx.restore();
    const levels = ['brightness', 'contrast', 'saturation'].map(k => val(k) / 100);
    if (levels.some(n => n !== 1)) tint(ctx, dest.width, dest.height, ...levels);
  }
  function paint() {
    const { dx, dy } = crop();
    $('x').disabled = dx < .001;
    $('y').disabled = dy < .001;
    for (const s of sliders) s.previousElementSibling.textContent = s.value + '%';
    draw(canvas, 1050);
  }
  function reset() {
    rotation = 0;
    $('ratio').value = '0';
    for (const s of sliders) s.value = s.defaultValue;
  }
  function encode(out, quality) {
    const as = type => new Promise(resolve => out.toBlob(resolve, type, quality));
    return as('image/webp').then(blob => blob?.type === 'image/webp' ? blob : as('image/jpeg'));
  }
  function stage(blob) {
    if (!blob) throw new Error('图片编码失败');
    const src = 'photos/p-' + uid() + (blob.type === 'image/webp' ? '.webp' : '.jpg');
    files.set(src, blob);
    return src;
  }
  async function exportPhoto() {
    // Downsample the finished edit so all sizes have the same crop and colour.
    const out = node('canvas');
    draw(out, 2560);
    const longest = Math.max(out.width, out.height);
    async function resize(limit, quality, fallback) {
      if (longest <= limit) return fallback;
      const small = node('canvas');
      small.width = Math.max(1, Math.round(out.width * limit / longest));
      small.height = Math.max(1, Math.round(out.height * limit / longest));
      const ctx = small.getContext('2d', { alpha: false });
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(out, 0, 0, small.width, small.height);
      const blob = await encode(small, quality);
      return blob && blob.size < fallback.size ? blob : fallback;
    }
    const original = await encode(out, .9);
    if (!original) throw new Error('图片编码失败');
    const medium = await resize(1024, .83, original);
    const tiny = await resize(200, .75, medium);
    const src = stage(original);
    const preview = medium === original ? src : stage(medium);
    const thumb = tiny === medium ? preview : stage(tiny);
    return { src, preview, thumb };
  }

  async function adjust(image) {
    $('work').textContent = '正在读取照片…';
    $('busy').showModal();
    try {
      target = image;
      source = new Image();
      source.src = url(image.src);
      await source.decode();
      reset();
      paint();
      $('busy').close();
      $('adjust').showModal();
      $('adjust').scrollTop = 0;
    } catch {
      $('busy').close();
      alert('照片无法读取，请检查网络或重新选择文件。');
    }
  }

  $('rotate').onclick = () => {
    rotation = (rotation + 1) % 4;
    const x = val('x');
    $('x').value = 100 - val('y');
    $('y').value = x;
    paint();
  };
  $('reset').onclick = () => { reset(); paint(); };
  for (const input of [...sliders, $('ratio')]) input.oninput = paint;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, startX: val('x'), startY: val('y') };
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onpointermove = e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    const { w, h, dx, dy } = crop();
    if (dx > .001) $('x').value = drag.startX - 100 * (e.clientX - drag.x) * w / (canvas.clientWidth * dx);
    if (dy > .001) $('y').value = drag.startY - 100 * (e.clientY - drag.y) * h / (canvas.clientHeight * dy);
    paint();
  };
  $('adjust').onclose = () => { source = target = drag = null; canvas.width = 1; };
  $('apply').onclick = async () => {
    $('work').textContent = '正在生成调整后的照片…';
    $('busy').showModal();
    try {
      Object.assign(target, await exportPhoto());
      $('adjust').close();
      update();
    } catch { alert('无法导出照片，请重试。'); }
    finally { $('busy').close(); }
  };

  async function upload(list) {
    if (!list.length) return;
    const skipped = [];
    $('busy').showModal();
    reset();
    try {
      for (const [index, file] of list.entries()) {
        $('work').textContent = '正在处理照片 ' + (index + 1) + ' / ' + list.length;
        const link = URL.createObjectURL(file);
        try {
          if (!/^image\/(?:jpeg|png|webp|avif)$/.test(file.type)) throw new Error();
          source = new Image();
          source.src = link;
          await source.decode();
          current().images.push({ ...await exportPhoto(), alt: '' });
        } catch { skipped.push(file.name); }
        finally { URL.revokeObjectURL(link); source = null; }
      }
      update();
    } finally { $('busy').close(); }
    if (skipped.length) alert('以下文件无法读取，请转换为 JPEG、PNG 或 WebP 后重试。\n' + skipped.join('\n'));
  }

  $('upload').onclick = () => $('files').click();
  $('files').onchange = e => {
    const list = Array.from(e.target.files);
    e.target.value = '';
    upload(list);
  };
  const article = $('article');
  article.ondragover = event => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    article.classList.add('drag');
  };
  article.ondragleave = e => { if (!article.contains(e.relatedTarget)) article.classList.remove('drag'); };
  article.ondrop = e => {
    e.preventDefault();
    article.classList.remove('drag');
    upload(Array.from(e.dataTransfer.files));
  };

  let sending = false;
  const progress = (text, error = false) => {
    $('progress').textContent = text;
    $('progress').classList.toggle('error', error);
  };
  $('publish').onclick = () => {
    const incomplete = doc.posts.findIndex(p => !p.title.trim() || !p.date || !p.images.length);
    if (incomplete !== -1) {
      selected = incomplete;
      render();
      alert('请先为第 ' + (selected + 1) + ' 篇作品填写标题、日期并添加至少一张照片。');
      return;
    }
    const additions = new Set(Albums.additions(doc, base));
    const photos = new Set(doc.posts.flatMap(p => p.images.map(image => image.src)).filter(src => additions.has(src)));
    $('summary').textContent = '将发布 ' + doc.posts.length + ' 篇作品，上传 ' + photos.size + ' 张新照片及配套预览图。首篇为「' + doc.posts[0].title + '」。';
    $('token-label').hidden = $('confirm').hidden = false;
    $('cancel').textContent = '取消';
    progress('');
    $('send').showModal();
    $('token').focus();
  };
  $('send').onclose = () => { $('token').value = ''; };
  $('send').oncancel = e => { if (sending) e.preventDefault(); };
  window.addEventListener('pagehide', () => { $('token').value = ''; });
  $('confirm').onclick = async () => {
    const token = $('token').value.trim();
    $('token').value = '';
    if (!token) { progress('请填写 GitHub 访问令牌。', true); return; }
    sending = true;
    const buttons = $('send').querySelectorAll('button,input');
    buttons.forEach(b => { b.disabled = true; });
    try {
      const sha = await Albums.publish({ doc, base, files }, token, progress);
      base = structuredClone(doc);
      $('publish').disabled = true;
      $('token-label').hidden = $('confirm').hidden = true;
      $('cancel').textContent = '完成';
      progress('已提交 ' + sha.slice(0, 7) + '。GitHub Pages 部署后，刷新网站即可查看。');
      notice();
      revision++;
      await save();
    } catch (error) { progress(error.message, true); }
    finally {
      sending = false;
      buttons.forEach(b => { b.disabled = false; });
    }
  };

  async function start() {
    icons();
    const [site, local] = await Promise.allSettled([Albums.fromSite(), Albums.draft()]);
    const draft = local.value;
    if (draft) {
      if (!(draft.files instanceof Map)) throw new Error('草稿照片格式异常');
      const content = Albums.normalize(draft.doc);
      const original = Albums.normalize(draft.base);
      if (!site.value || !Albums.equal(content, original) || Albums.equal(site.value, original) || draft.files.size) {
        doc = content;
        base = original;
        selected = Math.max(0, Math.min(draft.selected || 0, doc.posts.length - 1));
        files = draft.files;
        if (site.value && Albums.equal(site.value, base)) {
          for (const path of Albums.sources(base)) files.delete(path);
        } else if (site.value) {
          notice('网站内容与本机版本不同。请确认网站已完成部署，再决定是否重新载入网站内容。');
        }
        status('已恢复本机草稿');
      }
    }
    if (!doc && site.value) {
      doc = site.value;
      base = structuredClone(doc);
      status('已载入网站作品');
    }
    if (!doc) throw new Error('缺少作品数据');
    if (!site.value) notice('暂时无法读取网站内容。当前显示本机草稿。');
    if (local.status === 'rejected') notice('当前浏览器无法读取本机草稿，请检查本地存储权限。');
    $('workspace').hidden = false;
    render();
  }
  start().catch(() => {
    status('读取失败');
    notice('无法读取作品。请通过网站的 /admin/ 地址打开编辑器，并检查网络和 content.json 文件。');
  });
})();
