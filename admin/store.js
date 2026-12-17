'use strict';

const Albums = (() => {
  const api = 'https://api.github.com/repos/Muscial/muscial.github.io';
  const localPhoto = /^photos\/(?:[\p{L}\p{N}_-]+\/)*[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*\.(?:jpe?g|webp|png|avif)$/iu;
  const uploadPath = /^photos\/p-[0-9a-f]{32}\.(?:webp|jpg)$/;
  const fail = message => { throw new Error(message); };

  // Keep the published shape explicit and preserve the author's order.
  function normalize(doc) {
    if (!Array.isArray(doc?.posts)) fail('作品数据格式有误。');
    const ids = new Set();
    const read = (item, k) => typeof item?.[k] === 'string' ? item[k] : fail('作品缺少有效字段 ' + k);
    return { posts: doc.posts.map(post => {
      const id = read(post, 'id');
      if (!/^[\w-]+$/.test(id) || ids.has(id)) fail('作品编号重复或包含无效字符。');
      ids.add(id);
      if (!Array.isArray(post.images)) fail('照片列表格式有误。');
      return {
        id, title: read(post, 'title'), subtitle: read(post, 'subtitle'), date: read(post, 'date'),
        location: read(post, 'location'), category: read(post, 'category'), body: read(post, 'body'),
        images: post.images.map(photo => {
          const src = read(photo, 'src');
          if (!localPhoto.test(src)) fail('照片路径无效，请检查 photos 目录中的文件名。');
          const image = { src, alt: read(photo, 'alt') };
          for (const key of ['preview', 'thumb']) {
            if (photo[key] === undefined) continue;
            const path = read(photo, key);
            if (!localPhoto.test(path)) fail('预览图路径无效，请检查 photos 目录中的文件名。');
            image[key] = path;
          }
          if (Array.isArray(photo.focus) && photo.focus.length === 4 &&
              photo.focus.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) {
            image.focus = photo.focus.slice();
          }
          return image;
        })
      };
    }) };
  }

  async function fromSite() {
    const response = await fetch('../content.json', { cache: 'no-store' });
    if (!response.ok) fail('无法读取网站作品，请检查 content.json。');
    return normalize(await response.json());
  }

  let opening;
  function database() {
    if (!opening) opening = new Promise((resolve, reject) => {
      const req = indexedDB.open('muscial.github.io-editor-v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('draft');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return opening;
  }

  async function draft(value) {
    const db = await database();
    const key = location.pathname.replace(/index\.html$/, '');
    return new Promise((resolve, reject) => {
      const tx = db.transaction('draft', value === undefined ? 'readonly' : 'readwrite');
      const records = tx.objectStore('draft');
      const request = value === undefined ? records.get(key) : records.put(value, key);
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  }

  // Small photos may share the same file for several sizes.
  const sources = doc => new Set(doc.posts.flatMap(p =>
    p.images.flatMap(({ src, preview, thumb }) => [src, preview, thumb].filter(Boolean))
  ));
  const equal = (a, b) => JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
  const additions = (doc, base) => {
    const known = sources(base);
    return [...sources(doc)].filter(src => !known.has(src));
  };

  function toBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  }

  async function publish({ doc, base, files }, token, notify) {
    const clean = normalize(doc);
    const uploads = additions(clean, base);
    for (const src of uploads) {
      if (!uploadPath.test(src) || !(files.get(src) instanceof Blob)) fail('本地照片缺失，请重新上传后再发布。');
    }
    const conflict = '仓库已更新。草稿仍保存在本机，请先备份改动，再重新载入网站内容。';
    async function github(path, method = 'GET', body, raw = false) {
      let r;
      try {
        r = await fetch(api + path, {
          method, redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
          headers: {
            Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
            Authorization: 'Bearer ' + token,
            'X-GitHub-Api-Version': '2022-11-28',
            ...(body ? { 'Content-Type': 'application/json' } : {})
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(90000)
        });
      } catch {
        fail('无法连接 GitHub。请检查网络和仓库最近一次提交后再试。');
      }
      if (r.status === 401) fail('令牌无效或已过期，请重新输入。');
      if (r.status === 403 || r.status === 404) fail('无法访问仓库，请检查令牌的仓库选择、Contents 写入权限和 GitHub API 限额。');
      if (r.status === 409 || (method === 'PATCH' && r.status === 422)) fail(conflict + ' 也请检查分支保护规则。');
      if (!r.ok) fail('GitHub 请求失败（' + r.status + '），请检查仓库状态。');
      return r.json();
    }

    notify('正在核对默认分支和作品内容…');
    const { default_branch } = await github('');
    if (!default_branch || default_branch.split('/').some(p => !p || /^\.{1,2}$/.test(p))) fail('无法识别默认分支。');
    const branch = default_branch.split('/').map(encodeURIComponent).join('/');
    const head = (await github('/git/ref/heads/' + branch)).object.sha;
    const remote = await github('/contents/content.json?ref=' + encodeURIComponent(head), 'GET', null, true);
    if (equal(clean, remote)) return head;
    if (!equal(base, remote)) fail(conflict);
    const parent = await github('/git/commits/' + encodeURIComponent(head));
    const tree = [{
      path: 'content.json', mode: '100644', type: 'blob',
      content: JSON.stringify(clean, null, 2) + '\n'
    }];
    for (const [index, src] of uploads.entries()) {
      notify('正在上传图片文件 ' + (index + 1) + ' / ' + uploads.length);
      const blob = await github('/git/blobs', 'POST', {
        content: await toBase64(files.get(src)), encoding: 'base64'
      });
      tree.push({ path: src, mode: '100644', type: 'blob', sha: blob.sha });
    }
    notify('正在提交所有改动…');
    const snapshot = await github('/git/trees', 'POST', { base_tree: parent.tree.sha, tree });
    const commit = await github('/git/commits', 'POST', {
      message: '更新雪见樱的摄影小馆作品集', tree: snapshot.sha, parents: [head]
    });
    // Only fast-forward the reviewed parent. A concurrent commit rejects the update.
    await github('/git/refs/heads/' + branch, 'PATCH', { sha: commit.sha, force: false });
    return commit.sha;
  }

  return { fromSite, normalize, draft, sources, additions, equal, publish };
})();
