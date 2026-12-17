// Guides page: sidebar menu, step-by-step reader, video list.
// Works on the server (data from /api/help/...) and as a static site
// (data/help.json with steps inline): the source is read from
// <meta name="help-data"> and <meta name="help-detail">.
(() => {
  const meta = (name, fallback) => document.querySelector(`meta[name="${name}"]`)?.content || fallback;
  const DATA_URL = meta('help-data', '/api/help/videos');
  const DETAIL_URL = meta('help-detail', '/api/help/guides');

  const main = document.getElementById('main');
  const toc = document.getElementById('toc');
  const search = document.getElementById('search');
  const zoom = document.getElementById('zoom');
  const details = new Map();
  let data = { guides: [], videos: [] };
  let current = null; // { guide, step }

  // ── tiny DOM helper: text only, never HTML from data ──
  const el = (tag, attrs = {}, ...kids) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((kid) => kid != null && node.append(kid));
    return node;
  };

  // replaceChildren would print null as text: drop empty slots first.
  const fill = (node, ...kids) => node.replaceChildren(...kids.flat().filter((k) => k != null));
  const byPosition = (a, b) => (a.position || 0) - (b.position || 0);
  const categories = (guides) => {
    const map = new Map();
    guides.forEach((g) => {
      const key = g.category || 'Khác';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(g);
    });
    return map;
  };

  // ── YouTube: privacy-enhanced player, loaded only on click ──
  const youtubeId = (url) => {
    const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
    return m ? m[1] : null;
  };
  const videoBlock = (url, title, extraClass) => {
    const id = youtubeId(url);
    const player = el('div', { class: 'player' });
    if (id) {
      const play = el('button', { type: 'button', 'aria-label': `Phát video: ${title}` },
        el('img', { src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: '', loading: 'lazy' }));
      play.addEventListener('click', () => {
        fill(player, el('iframe', {
          src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
          title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true,
        }));
      });
      player.append(play);
    }
    return el('article', { class: `video ${extraClass || ''}` }, id ? player : null,
      el('div', { class: 'meta' },
        el('h3', { text: title }),
        id ? null : el('a', { class: 'out', href: url, target: '_blank', rel: 'noopener', text: 'Mở video ↗' })));
  };

  // ── step body: "- item" → list, "1. item" → numbered list, else paragraphs ──
  const renderBody = (text) => {
    const box = el('div', { class: 'body' });
    let list = null;
    String(text || '').split('\n').forEach((raw) => {
      const line = raw.trim();
      if (!line) { list = null; return; }
      const bullet = line.match(/^[-•]\s+(.*)$/);
      const number = line.match(/^\d+[.)]\s+(.*)$/);
      if (bullet || number) {
        const tag = bullet ? 'UL' : 'OL';
        if (!list || list.tagName !== tag) { list = el(tag.toLowerCase()); box.append(list); }
        list.append(el('li', { text: (bullet || number)[1] }));
      } else {
        list = null;
        box.append(el('p', { text: line }));
      }
    });
    return box;
  };

  // ── sidebar ──
  const renderToc = () => {
    const q = search.value.trim().toLowerCase();
    const guides = data.guides.filter((g) => !q ||
      `${g.title} ${g.summary || ''} ${g.category || ''}`.toLowerCase().includes(q));
    const kids = [el('a', { href: '#', 'aria-current': String(!current && location.hash !== '#video') }, 'Tất cả hướng dẫn')];
    categories(guides).forEach((list, cat) => {
      kids.push(el('h3', { text: cat }));
      list.forEach((g) => kids.push(el('a', {
        href: `#${g.id}`, 'aria-current': String(current?.guide.id === g.id),
      }, el('span', { text: g.title }), el('span', { class: 'n', text: String(g.step_count ?? g.steps?.length ?? '') }))));
    });
    if (!guides.length) kids.push(el('p', { class: 'empty', text: 'Không có hướng dẫn khớp.' }));
    if (data.videos.length) {
      kids.push(el('h3', { text: 'Video' }));
      kids.push(el('a', { href: '#video', 'aria-current': String(location.hash === '#video') },
        el('span', { text: 'Tất cả video' }), el('span', { class: 'n', text: String(data.videos.length) })));
    }
    fill(toc, kids);
  };

  // ── views ──
  const guideCard = (g) => el('a', { class: 'gcard', href: `#${g.id}` },
    el('div', { class: 'cover' }, g.cover_url ? el('img', { src: g.cover_url, alt: '', loading: 'lazy' }) : null),
    el('div', { class: 'meta' },
      el('span', { class: 'cat', text: g.category || '' }),
      el('h3', { text: g.title }),
      el('p', { text: `${g.step_count ?? g.steps?.length ?? 0} bước` })));

  let filter = '';
  const showOverview = () => {
    current = null;
    document.title = 'Hướng dẫn · AIC Cabinet Pro';
    const cats = [...categories(data.guides).keys()];
    const shown = data.guides.filter((g) => !filter || (g.category || 'Khác') === filter);
    const chip = (label, value) => el('button', {
      type: 'button', 'aria-pressed': String(filter === value),
      onclick: () => { filter = value; showOverview(); },
    }, label);
    fill(main,
      el('p', { class: 'crumb', text: 'AIC Cabinet Pro' }),
      el('h1', { text: 'Hướng dẫn từng bước' }),
      el('p', { class: 'lede', text: `${data.guides.length} bài có ảnh chụp thật trong SketchUp, đi từ dựng tủ đầu tiên đến xuất file cho xưởng. Chọn một bài, rồi bấm Bước tiếp hoặc phím →.` }),
      cats.length > 1 ? el('div', { class: 'chips', role: 'group', 'aria-label': 'Lọc theo nhóm' },
        chip('Tất cả', ''), cats.map((c) => chip(c, c))) : null,
      shown.length ? el('div', { class: 'grid' }, shown.map(guideCard)) : el('p', { class: 'loading', text: 'Chưa có hướng dẫn nào.' }),
      data.videos.length ? videoSection() : null);
  };

  const videoSection = () => [
    el('div', { class: 'section-h', id: 'video' }, el('h2', { text: 'Video hướng dẫn' }), el('span', { text: `${data.videos.length} video` })),
    el('div', { class: 'grid' }, data.videos.map((v) => videoBlock(v.url, v.title))),
  ];

  const showVideos = () => {
    current = null;
    document.title = 'Video · AIC Cabinet Pro';
    fill(main, ...(data.videos.length ? videoSection() : [
      el('p', { class: 'loading' }, 'Chưa có video. Xem ', el('a', { href: '#' }, 'các bài hướng dẫn từng bước'), '.'),
    ]));
  };

  const loadGuide = async (id) => {
    if (details.has(id)) return details.get(id);
    const brief = data.guides.find((g) => g.id === id);
    if (brief?.steps) { details.set(id, brief); return brief; }
    const r = await fetch(`${DETAIL_URL}/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(String(r.status));
    const full = await r.json();
    details.set(id, full);
    return full;
  };

  const showGuide = async (id, stepIndex) => {
    let guide;
    try { guide = await loadGuide(id); } catch {
      fill(main, el('p', { class: 'error', text: 'Không tìm thấy hướng dẫn này.' }), el('a', { class: 'btn', href: '#' }, '← Tất cả hướng dẫn'));
      return;
    }
    const steps = guide.steps || [];
    const index = Math.min(Math.max(stepIndex, 0), Math.max(steps.length - 1, 0));
    const firstView = current?.guide.id !== guide.id;
    current = { guide, step: index };
    document.title = `${guide.title} · Hướng dẫn AIC Cabinet Pro`;
    const step = steps[index];
    const go = (i) => { location.hash = `${guide.id}/${i + 1}`; };

    const progress = el('div', { class: 'progress', role: 'tablist', 'aria-label': 'Các bước' },
      steps.map((s, i) => el('button', {
        type: 'button', class: i < index ? 'done' : '', 'aria-current': i === index ? 'step' : false,
        title: `Bước ${i + 1}: ${s.title}`, 'aria-label': `Bước ${i + 1}: ${s.title}`, onclick: () => go(i),
      })));

    const shot = step?.image_url ? el('figure', { class: 'shot', onclick: () => openZoom(step.image_url, step.title) },
      el('img', { src: step.image_url, alt: step.title, decoding: 'async' })) : el('div');

    const note = step ? el('div', { class: 'note' },
      el('div', { class: 'count' }, el('b', { text: String(index + 1).padStart(2, '0') }), `/ ${String(steps.length).padStart(2, '0')}`),
      el('h2', { text: step.title }),
      renderBody(step.body),
      el('div', { class: 'nav' },
        el('button', { type: 'button', class: 'btn', disabled: index === 0, onclick: () => go(index - 1) }, '← Trước'),
        index < steps.length - 1
          ? el('button', { type: 'button', class: 'btn primary', onclick: () => go(index + 1) }, 'Bước tiếp →')
          : el('a', { class: 'btn primary', href: '#' }, 'Xong · Bài khác')),
      el('p', { class: 'hint' }, 'Phím ', el('kbd', { text: '←' }), ' ', el('kbd', { text: '→' }), ' để chuyển bước')) : el('p', { class: 'loading', text: 'Bài này chưa có bước nào.' });

    // Keep the old screenshot's height until the new one loads, so the page
    // does not shrink and jump under the reader's finger (phones).
    const oldShot = main.querySelector('.step .shot');
    const holdH = !firstView && oldShot ? oldShot.offsetHeight : 0;
    if (holdH && shot.tagName === 'FIGURE') {
      shot.style.minHeight = `${holdH}px`;
      shot.querySelector('img').addEventListener('load', () => { shot.style.minHeight = ''; }, { once: true });
    }

    fill(main,
      el('p', { class: 'crumb', text: guide.category || 'Hướng dẫn' }),
      el('h1', { text: guide.title }),
      guide.summary ? el('p', { class: 'summary', text: guide.summary }) : null,
      guide.video_url ? videoBlock(guide.video_url, `Video: ${guide.title}`, 'guide-video') : null,
      steps.length ? progress : null,
      el('section', { class: 'step', 'aria-live': 'polite' }, shot, note));

    // Preload the next screenshot so "Bước tiếp" feels instant.
    const next = steps[index + 1];
    if (next?.image_url) new Image().src = next.image_url;
    if (firstView) {
      main.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    } else {
      // Next / previous step: stay on the step. Only when its top has gone
      // above the screen, bring the new screenshot's top back into view.
      const section = main.querySelector('section.step');
      if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start' });
    }
  };

  // The header menu marks Video on #video, Hướng dẫn everywhere else.
  const markMenu = (onVideo) => {
    document.querySelectorAll('.menu a').forEach((a) => {
      const href = a.getAttribute('href') || '';
      const isVideo = href.endsWith('#video');
      const isGuides = !isVideo && /huong-dan/.test(href);
      if (isVideo || isGuides) a.setAttribute('aria-current', (isVideo === onVideo) ? 'page' : 'false');
    });
  };

  // ── routing: #<guide>/<step>, #video, or the overview ──
  const route = async () => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash === 'video') showVideos();
    else if (hash) {
      const [id, n] = hash.split('/');
      await showGuide(id, (parseInt(n, 10) || 1) - 1);
    } else showOverview();
    renderToc();
    markMenu(hash === 'video');
  };

  // ── zoomed screenshot ──
  const openZoom = (src, alt) => {
    const img = zoom.querySelector('img');
    img.src = src; img.alt = alt || '';
    zoom.hidden = false;
    zoom.querySelector('button').focus();
  };
  const closeZoom = () => { zoom.hidden = true; };
  zoom.addEventListener('click', closeZoom);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !zoom.hidden) { closeZoom(); return; }
    if (!current || e.target.closest('input, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
    const steps = current.guide.steps || [];
    if (e.key === 'ArrowRight' && current.step < steps.length - 1) location.hash = `${current.guide.id}/${current.step + 2}`;
    if (e.key === 'ArrowLeft' && current.step > 0) location.hash = `${current.guide.id}/${current.step}`;
  });
  search.addEventListener('input', renderToc);
  window.addEventListener('hashchange', route);

  fetch(DATA_URL, { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then((d) => {
      data = {
        guides: (d.guides || []).slice().sort(byPosition),
        videos: (d.videos || []).slice().sort(byPosition),
      };
      route();
    })
    .catch(() => {
      fill(main, el('p', { class: 'error', text: 'Không tải được hướng dẫn. Thử tải lại trang.' }));
    });
})();
