(() => {
  'use strict';

  const works = window.EXHIBITION_WORKS;
  const identity = window.EXHIBITION_STORYBOARD;
  const categories = [
    {id: 'all', label: '全部海報', count: works.length + 1},
    {id: 'identity', label: '形象組', count: 1},
    ...window.EXHIBITION_CATEGORIES
  ];
  const requested = new URLSearchParams(location.search).get('category');
  const active = categories.find(category => category.id === requested) || categories[0];
  const visible = active.id === 'all' ? [identity, ...works] :
    active.id === 'identity' ? [identity] : works.filter(work => work.category === active.id);

  const nav = document.querySelector('#hall-categories');
  const grid = document.querySelector('#poster-grid');
  const title = document.querySelector('#hall-title');
  title.textContent = active.id === 'all' ? '海報展廳' : active.label + '海報';
  document.title = title.textContent + '｜浮島之間';
  document.querySelector('#hall-count').textContent = active.id === 'all' ?
    '32 組作品與形象組海報' : active.id === 'identity' ? '1 張海報' : visible.length + ' 個展位';

  function textElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  for (const category of categories) {
    const link = textElement('a', 'hall-category', category.label);
    link.href = category.id === 'all' ? 'posters.html' : 'posters.html?category=' + encodeURIComponent(category.id);
    if (category.id === active.id) link.setAttribute('aria-current', 'page');
    link.append(textElement('span', 'hall-category-count', String(category.count)));
    nav.append(link);
  }
  if (matchMedia('(max-width: 760px)').matches) {
    nav.querySelector('[aria-current="page"]').scrollIntoView({block:'nearest',inline:'nearest'});
  }

  function posterCard(work) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'hall-card';
    button.setAttribute('aria-label', '查看' + work.group + '的海報與作品');
    const frame = document.createElement('span');
    frame.className = 'hall-frame';

    const illustration = document.createElement('img');
    illustration.className = 'hall-empty-island';
    illustration.src = 'assets/preview-island.svg';
    illustration.alt = '';
    const placeholder = textElement('span', 'hall-pending', '海報待提供');
    frame.append(illustration, placeholder);

    if (work.poster) {
      frame.classList.add('has-poster');
      const image = document.createElement('img');
      image.className = 'hall-poster';
      image.src = work.poster;
      image.alt = work.posterAlt || work.title + '的作品海報';
      image.decoding = 'async';
      if (work !== identity) image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        frame.classList.remove('has-poster');
      }, {once:true});
      frame.append(image);
    }

    const caption = document.createElement('span');
    caption.className = 'hall-caption';
    const label = work.poster || work.title !== '作品名稱待公布' ? work.title : work.group;
    caption.append(textElement('strong', 'hall-card-name', label));
    if (label !== work.group) caption.append(textElement('small', 'hall-card-group', work.group));
    button.append(frame, caption);
    button.addEventListener('click', () => window.openExhibitionWork(work, button, visible));
    return button;
  }

  grid.append(...visible.map(posterCard));
})();
