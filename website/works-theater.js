(() => {
  'use strict';
  const categories = window.EXHIBITION_CATEGORIES;
  const identity = { id: 'identity', label: '形象組' };
  const template = document.createElement("template");
  template.innerHTML = `
  <dialog id="theater" aria-labelledby="theater-title" aria-describedby="theater-description">
    <div class="theater-shell">
      <header class="theater-header">
        <span>BETWEEN ISLANDS / 放映室</span>
        <button type="button" id="close-theater" autofocus aria-label="關閉放映室">關閉 <span aria-hidden="true">×</span></button>
      </header>
      <div class="theater-stage">
        <div class="theater-screen">
          <div class="screen" id="screen">
            <video id="theater-video" controls playsinline preload="metadata" hidden></video>
            <img id="theater-poster" class="theater-poster" alt="" hidden>
            <button type="button" id="play-theater" class="play-theater" hidden>
              <span aria-hidden="true">▶</span> 播放影片
            </button>
            <div id="media-placeholder" class="media-placeholder">
              <span class="screen-symbol" aria-hidden="true">▷</span>
              <p id="media-message">預告片準備中</p><span>作品影像將在此放映</span>
            </div>
          </div>
          <p id="media-error" role="status" hidden>影片暫時無法播放，請稍後再試。</p>
        </div>
        <aside id="theater-switcher" class="theater-switcher" aria-label="依作品角色切換" hidden>
          <div class="switcher-controls">
            <button type="button" id="previous-work" aria-label="上一組">←</button>
            <span id="theater-position"></span>
            <button type="button" id="next-work" aria-label="下一組">→</button>
          </div>
          <div id="theater-characters" role="group" aria-label="作品角色索引"></div>
        </aside>
      </div>
      <div class="theater-info">
        <div class="theater-work-heading">
          <p id="theater-category" class="eyebrow"></p>
          <h2 id="theater-title"></h2>
          <p id="theater-group"></p>
        </div>
        <div>
          <p id="theater-description"></p>
          <details id="theater-details" class="creator-story">
            <summary>創作理念與製作資訊</summary>
            <h3>創作理念</h3><p id="work-concept"></p>
            <h3>製作成員</h3><p id="work-members"></p>
            <h3>製作資訊</h3><p id="work-production"></p>
          </details>
        </div>
      </div>
      <p id="theater-status" class="gallery-visually-hidden" role="status"></p>
      <p class="theater-hint">按 Esc 或點擊關閉，返回作品展覽</p>
    </div>
  </dialog>
  `;
  document.body.append(template.content);
  const dialog = document.querySelector('#theater');
  const video = document.querySelector('#theater-video');
  const placeholder = document.querySelector('#media-placeholder');
  const mediaError = document.querySelector('#media-error');
  const poster = document.querySelector('#theater-poster');
  const screen = document.querySelector('#screen');
  const playButton = document.querySelector('#play-theater');
  const mediaMessage = document.querySelector('#media-message');
  const details = document.querySelector('#theater-details');
  const switcher = document.querySelector('#theater-switcher');
  const characters = document.querySelector('#theater-characters');
  const switcherControls = switcher.querySelector('.switcher-controls');
  const position = document.querySelector('#theater-position');
  const status = document.querySelector('#theater-status');
  const previous = document.querySelector('#previous-work');
  const next = document.querySelector('#next-work');
  let opener = null, scrollPosition = 0;
  let theaterWorks = [];
  let currentWork = null;
  let mediaRequest = 0;

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const categoryMap = new Map([...categories, identity].map(c => [c.id, c]));
  function resetMedia() {
    mediaRequest += 1;
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    video.removeAttribute('poster');
    video.hidden = true;
    poster.removeAttribute('src');
    poster.hidden = true;
    placeholder.hidden = false;
    mediaError.hidden = true;
    playButton.hidden = true;
    screen.classList.remove('has-poster');
  }

  function showPoster(work) {
    poster.hidden = !work.poster;
    placeholder.hidden = Boolean(work.poster);
    screen.classList.toggle('has-poster', Boolean(work.poster));
    if (!work.poster) return;
    poster.alt = work.posterAlt || work.title + '的作品海報';
    poster.src = work.poster;
  }

  function playTrailer() {
    if (!currentWork?.trailer || !dialog.open) return;
    const work = currentWork;
    resetMedia();
    placeholder.hidden = true;
    video.hidden = false;
    const previewImage = work.videoPoster || work.poster;
    if (previewImage) video.poster = previewImage;
    video.src = work.trailer;
    video.focus({preventScroll:true});
    const request = mediaRequest;
    video.play()?.catch(error => {
      if (request !== mediaRequest || !dialog.open || error.name !== 'NotAllowedError') return;
      mediaError.textContent = '請按影片上的播放鍵開始觀看。';
      mediaError.hidden = false;
    });
  }

  function keepCharacterVisible(button) {
    const rail = characters.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    if (item.left < rail.left) characters.scrollLeft += item.left - rail.left;
    if (item.right > rail.right) characters.scrollLeft += item.right - rail.right;
    if (item.top < rail.top) characters.scrollTop += item.top - rail.top;
    if (item.bottom > rail.bottom) characters.scrollTop += item.bottom - rail.bottom;
  }

  function selectWork(index) {
    const selectedIndex = (index + theaterWorks.length) % theaterWorks.length;
    const work = theaterWorks[selectedIndex];
    if (work === currentWork) return;
    currentWork = work;
    document.querySelector('#theater-title').textContent = work.title;
    document.querySelector('#theater-category').textContent = work.categoryLabel || categoryMap.get(work.category).label;
    document.querySelector('#theater-group').textContent = work.group;
    document.querySelector('#theater-description').textContent = work.description;
    document.querySelector('#work-concept').textContent = work.concept || '創作理念待本組提供。';
    document.querySelector('#work-members').textContent = work.members?.length ? work.members.join('、') : '製作成員與職務待本組確認。';
    document.querySelector('#work-production').textContent = work.production || '作品年份、片長／體驗時間與製作工具待確認。';
    details.open = false;
    position.textContent = (selectedIndex + 1) + ' / ' + theaterWorks.length;
    Array.from(characters.children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === selectedIndex));
      if (i === selectedIndex && !switcher.hidden) keepCharacterVisible(button);
    });
    status.textContent = '目前顯示 ' + work.group + '，' + work.title;

    resetMedia();
    mediaMessage.textContent = '預告片準備中';
    showPoster(work);
    if (work.trailer) {
      placeholder.hidden = true;
      playButton.hidden = false;
    }
  }

  function characterButton(work, index) {
    const button = el('button', 'character-option');
    button.type = 'button';
    if (work.id === 'identity-storyboard') button.classList.add('is-storyboard');
    const thumb = el('span', 'character-thumb');
    const number = el('span', 'character-number', work.id.split('-').at(-1));
    thumb.append(number);
    if (work.character) {
      const image = el('img');
      image.alt = '';
      image.loading = 'lazy';
      image.src = work.character;
      image.addEventListener('error', () => image.remove(), {once:true});
      thumb.append(image);
    }
    const label = el('span', 'character-label');
    label.append(el('strong', '', work.group), el('small', '', work.characterName || (work.character ? '' : '角色圖待提供')));
    button.append(thumb,label);
    if (theaterWorks.length === 1) button.disabled = true;
    else button.addEventListener('click', () => selectWork(index));
    return button;
  }

  function openTheater(work, trigger, list = [work]) {
    opener = trigger;
    theaterWorks = list.includes(work) ? list : [work];
    currentWork = null;
    switcherControls.hidden = theaterWorks.length < 2;
    switcher.hidden = switcherControls.hidden && !work.character;
    characters.replaceChildren(...(switcher.hidden ? [] : theaterWorks.map(characterButton)));
    scrollPosition = window.scrollY;
    document.body.classList.add('theater-open');
    document.body.style.top = '-' + scrollPosition + 'px';
    selectWork(theaterWorks.indexOf(work));
    dialog.showModal();
    const chosen = characters.querySelector('[aria-pressed="true"]');
    if (chosen) keepCharacterVisible(chosen);
  }

  playButton.addEventListener('click', playTrailer);
  const moveWork = step => selectWork(theaterWorks.indexOf(currentWork) + step);
  previous.addEventListener('click', () => moveWork(-1));
  next.addEventListener('click', () => moveWork(1));
  dialog.addEventListener('keydown', event => {
    if (switcherControls.hidden || !['ArrowLeft','ArrowRight'].includes(event.key) ||
      event.target.closest('video, summary, input, textarea')) return;
    event.preventDefault();
    moveWork(event.key === 'ArrowRight' ? 1 : -1);
    if (characters.contains(event.target)) characters.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  });
  document.querySelector('#close-theater').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    resetMedia();
    currentWork = null;
    document.body.classList.remove('theater-open'); document.body.style.top = '';
    const html = document.documentElement, previous = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto'; window.scrollTo(0, scrollPosition); html.style.scrollBehavior = previous;
    if (opener) opener.focus({ preventScroll: true });
  });
  video.addEventListener('error', () => {
    if (!video.getAttribute('src') || !currentWork) return;
    mediaError.textContent = '影片暫時無法播放，請稍後再試。';
    mediaError.hidden = false;
    video.hidden = true;
    mediaMessage.textContent = '影片暫時無法播放';
    showPoster(currentWork);
    playButton.hidden = false;
  });
  poster.addEventListener('error', () => {
    if (!poster.hasAttribute('src')) return;
    poster.hidden = true;
    screen.classList.remove('has-poster');
    placeholder.hidden = !playButton.hidden;
  });
  window.openExhibitionWork = openTheater;
})();
