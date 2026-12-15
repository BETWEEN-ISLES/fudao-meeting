(() => {
  'use strict';
  const categories = window.EXHIBITION_CATEGORIES;
  const works = window.EXHIBITION_WORKS;
  const identity = { id: 'identity', label: '形象組', count: 1 };
  const filters = document.querySelector('#filters');
  const sections = document.querySelector('#work-sections');
  const count = document.querySelector('#result-count');
  const dock = document.querySelector('#category-dock');
  const dockToggle = document.querySelector('#category-toggle');
  const dockPanel = document.querySelector('#category-panel');
  const dockOptions = document.querySelector('#category-options');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  const touchEdge = document.querySelector('#category-touch-edge');
  const dockClose = document.querySelector('#close-categories');
  let dockPinned = false;
  let edgeBlocked = false;
  let touchStart = null;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const categoryMap = new Map([...categories, identity].map(c => [c.id, c]));
  function setDockOpen(open) {
    dock.classList.toggle('is-open', open);
    dockToggle.setAttribute('aria-expanded', String(open));
    dockPanel.hidden = !open;
  }

  function closeDock(blockEdge = false) {
    dockPinned = false;
    edgeBlocked = blockEdge;
    setDockOpen(false);
  }

  dockToggle.addEventListener('click', () => {
    if (!dockPanel.hidden) {
      closeDock(true);
      return;
    }
    dockPinned = true;
    setDockOpen(true);
  });
  dockClose.addEventListener('click', () => {
    closeDock(true);
    dockToggle.focus({preventScroll:true});
  });
  document.addEventListener('pointermove', event => {
    if (!canHover.matches || event.pointerType !== 'mouse' || document.querySelector('#theater').open) return;
    const distance = document.documentElement.clientWidth - event.clientX;
    if (distance > 42) edgeBlocked = false;
    if (dockPanel.hidden) {
      if (!edgeBlocked && distance <= 24) setDockOpen(true);
      return;
    }
    const panelLeft = dockPanel.getBoundingClientRect().left;
    if (!dockPinned && !dockPanel.contains(document.activeElement) && event.clientX < panelLeft - 48) {
      closeDock();
    }
  }, {passive:true});
  touchEdge.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || document.querySelector('#theater').open || !dockPanel.hidden) return;
    touchStart = {id:event.pointerId, x:event.clientX, y:event.clientY};
    touchEdge.setPointerCapture(event.pointerId);
  });
  touchEdge.addEventListener('pointerup', event => {
    if (touchStart?.id !== event.pointerId) return;
    const deltaX = touchStart.x - event.clientX;
    const deltaY = Math.abs(touchStart.y - event.clientY);
    touchStart = null;
    if (deltaX < 38 || deltaX < deltaY * 1.35) return;
    dockPinned = true;
    setDockOpen(true);
  });
  touchEdge.addEventListener('pointercancel', () => { touchStart = null; });
  document.addEventListener('pointerdown', event => {
    if (!dockPanel.hidden && !dock.contains(event.target)) closeDock();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('#theater').open && !dockPanel.hidden) {
      closeDock(true);
      dockToggle.focus({preventScroll:true});
    }
  });

  function card(work, index) {
    const article = el('article', `work-card tone-${index % 4}`); article.id = work.id;
    const poster = el('div', 'poster');
    function addPlaceholder() {
      poster.classList.remove('has-art');
      const art = el('div', 'preview-poster-art');
      art.setAttribute('aria-hidden', 'true');
      const illustration = el('img');
      illustration.src = 'assets/preview-island.svg';
      illustration.alt = '';
      art.append(illustration, el('span', 'poster-discipline', categoryMap.get(work.category).label));
      poster.prepend(art);
      poster.append(el('span', 'poster-note', '海報待提供'));
    }
    if (work.poster) {
      poster.classList.add('has-art');
      const img = el('img');
      img.src = work.poster;
      img.alt = work.posterAlt || work.title + '的作品海報';
      img.loading = 'lazy';
      img.addEventListener('error', () => {
        img.remove();
        addPlaceholder();
      }, {once:true});
      poster.append(img);
    } else {
      addPlaceholder();
    }
    const number = works.indexOf(work) + 1;
    if (number > 0) poster.append(el('span', 'work-number', String(number).padStart(2, '0')));
    const body = el('div', 'card-body');
    body.append(el('p', 'card-meta', work.group), el('h3', '', work.title), el('p', 'description', work.description), el('p','creator-credit',work.members?.length ? work.members.join('、') : '創作者資料待公布'));
    const button = el('button', 'watch', '認識作品與創作者'); button.type = 'button';
    button.setAttribute('aria-label', `進入${work.group}的放映室`);
    button.append(el('span', '', '↗'));
    button.addEventListener('click', () => window.openExhibitionWork(work, button, works));
    poster.addEventListener('click', () => window.openExhibitionWork(work, button, works));
    const bottom = el('div', 'card-bottom'); bottom.append(el('span', 'trailer-state', work.trailer ? '預告片' : '預告片待公布'), button);
    body.append(bottom); article.append(poster, body); return article;
  }
  function addPosterGrid(items, name, id, intro = '', kicker = '') {
    const section = el('section', 'zone');
    const heading = el('div', 'zone-heading');
    const headingText = el('div');
    const title = el('h2', '', name + ' ');
    title.id = 'zone-' + id;
    title.append(el('span', '', items.length + (id === 'identity' ? ' 張海報' : ' 組')));
    section.setAttribute('aria-labelledby', title.id);
    if (kicker) headingText.append(el('p', 'eyebrow', kicker));
    headingText.append(title);
    if (intro) headingText.append(el('p', 'zone-description', intro));
    heading.append(headingText);
    const grid = el('div', 'work-grid');
    items.forEach((work, index) => grid.append(card(work, index)));
    section.append(heading, grid);
    sections.append(section);
  }

  count.textContent = '展出 ' + works.length + ' 組';
  for (const zone of [
    { id: 'cinema', name: '影像放映', kicker: '01 / MOVING IMAGES', text: '讓故事在光影中展開。動畫、紀實與電影，從這裡開始放映。' },
    { id: 'creation', name: '多元創作', kicker: '02 / BEYOND THE SCREEN', text: '從觀看走向探索，遇見遊戲、互動與更多創作形式。' }
  ]) {
    const items = works.filter(work => categoryMap.get(work.category).zone === zone.id);
    if (items.length) addPosterGrid(items, zone.name, zone.id, zone.text, zone.kicker);
  }

  for (const item of [{ id: 'all', label: '全部海報' }, ...categories, identity]) {
    const label = item.count ? item.label + ' ' + item.count : item.label;
    const url = item.id === 'all' ? 'posters.html' : 'posters.html?category=' + encodeURIComponent(item.id);
    const link = el('a', 'filter', label);
    link.href = url;
    filters.append(link);
    const dockLink = el('a', 'category-option');
    dockLink.href = url;
    dockLink.setAttribute('aria-label', label);
    dockLink.append(el('span', '', item.label));
    if (item.count) dockLink.append(el('span', 'category-count', String(item.count)));
    dockOptions.append(dockLink);
  }
  const targetId = new URLSearchParams(location.search).get('work');
  const recommended = works.find(w=>w.id===targetId);
  if(recommended){
    const arrival=document.querySelector('#journey-arrival');arrival.hidden=false;
    arrival.append(el('p','eyebrow','A NEW ISLAND, JUST FOR YOU'),el('h2','',`下一站：${recommended.group}`),el('p','','這是你的遊戲旅程推薦。作品內容與創作者資料將在確認後公開；你也可以自由瀏覽全部作品。'));
    const reveal=el('button','watch','打開這座島 ↗');reveal.addEventListener('click',()=>window.openExhibitionWork(recommended,reveal,works));arrival.append(reveal);
    requestAnimationFrame(()=>arrival.scrollIntoView({behavior:'smooth',block:'center'}));
  }
})();

