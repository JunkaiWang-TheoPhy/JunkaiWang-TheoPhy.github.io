(() => {
  'use strict';
  const root = new URL('../', document.currentScript.src);
  const dialog = document.createElement('dialog');
  dialog.id = 'night-desk';
  dialog.setAttribute('aria-labelledby', 'desk-title');
  const panels = {
    menu: ['Beyond the Horizon', 'Field guide'],
    papers: ['Telescope', 'Paper search'],
    tools: ['Field notebook', 'Photon calculator'],
    music: ['Radio', 'Lake nocturne'],
    clock: ['Timepiece', 'Observatory clock'],
    cat: ['Companion', 'The quantum cat']
  };
  const link = (path, label) => `<a href="${new URL(path, root).href}">${label}<span aria-hidden="true">↗</span></a>`;
  dialog.innerHTML = `
    <div class="desk-top">
      <button type="button" data-view="menu" class="desk-label"></button>
      <button type="button" class="desk-close" aria-label="Close panel">×</button>
    </div>
    <h2 id="desk-title" tabindex="-1"></h2>
    <div data-panel="menu" hidden>
      <div class="desk-index">
        <button data-view="papers">Paper search <span>01</span></button>
        <button data-view="tools">Photon calculator <span>02</span></button>
        <button data-view="music">Lake nocturne <span>03</span></button>
        <button data-view="clock">Observatory clock <span>04</span></button>
        <button data-view="cat">The quantum cat <span>05</span></button>
        ${link('blog/', 'Research notes')}
        ${link('rsi-science/', 'RSI Science Bench')}
      </div>
      <button type="button" class="desk-return">Return to the universe <span aria-hidden="true">→</span></button>
    </div>
    <div data-panel="papers" hidden>
      <form action="https://arxiv.org/search/" method="get" target="_blank" rel="noopener noreferrer">
        <label for="desk-query">Search arXiv</label>
        <input id="desk-query" type="search" name="query" required maxlength="400" placeholder="Try black hole entropy">
        <div class="desk-pair">
          <select name="searchtype" aria-label="Search field">
            <option value="all">All fields</option><option value="title">Title</option>
            <option value="author">Author</option><option value="abstract">Abstract</option>
          </select>
          <button class="desk-action" type="submit">Search ↗</button>
        </div>
      </form>
      <div class="desk-index">${link('arxiv-reader/', 'Daily arXiv reader')}</div>
    </div>
    <div data-panel="tools" hidden>
      <p>Convert a photon’s vacuum wavelength, frequency or energy.</p>
      <label for="desk-value">Input</label>
      <div class="desk-pair">
        <input id="desk-value" type="number" min="0" step="any" value="550" inputmode="decimal">
        <select id="desk-unit" aria-label="Input unit">
          <option>nm</option><option>µm</option><option>THz</option><option>GHz</option>
          <option>eV</option><option>keV</option><option>MeV</option>
        </select>
      </div>
      <output id="desk-conversion" for="desk-value desk-unit"></output>
      <p class="desk-caption">E = hν　·　λν = c</p>
    </div>
    <div data-panel="music" hidden>
      <p>An original miniature for bells and low strings. The music continues as you explore the lake.</p>
      <div class="desk-score" aria-hidden="true"></div>
      <div class="desk-pair">
        <button type="button" class="desk-action" id="desk-play">Play</button>
        <label>Volume <input type="range" min="0" max="100" value="40" id="desk-volume"></label>
      </div>
      <p class="desk-caption" role="status"></p>
    </div>
    <div data-panel="clock" hidden>
      <div class="desk-clock"></div>
      <div class="desk-index">${link('timer/', 'Open focus timer')}</div>
    </div>
    <div data-panel="cat" hidden>
      <button type="button" class="desk-cat" aria-label="Observe the cat">
        <svg viewBox="0 0 300 114" aria-hidden="true">
          <defs>
            <g id="desk-kitten" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path d="M17 43 Q-13 49 -29 35 Q-38 26 -33 13" fill="none" stroke-width="7" stroke-linecap="round"/>
              <path d="M-14 47 Q-21 32 -12 16 Q-6 5 1 6 Q17 9 18 47Z"/>
              <path d="M-16 -3 L-15 -18 L-5 -11 Q3 -13 8 -10 L17 -18 L16 -2 Q21 13 1 14 Q-22 13 -16 -3Z"/>
              <path d="M-8 1l2 1m12 0 2-1M-3 6l3 2 3-2" stroke="var(--eyes)" stroke-linecap="round" fill="none"/>
            </g>
          </defs>
          <ellipse cx="150" cy="87" rx="83" ry="10" fill="none" stroke="currentColor" opacity=".28"/>
          <use href="#desk-kitten" class="desk-dark" transform="translate(137 39)"/>
          <use href="#desk-kitten" class="desk-light" transform="translate(163 39) scale(-1 1)"/>
        </svg>
      </button>
      <p role="status">Two possible coats, each with a 50% chance.</p>
      <button type="button" class="desk-action" id="desk-measure">Observe</button>
    </div>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const heading = find('h2');
  const back = find('.desk-label');
  let clockTimer;

  const timeFormat = zone => new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const local = timeFormat(), utc = timeFormat('UTC');
  const day = new Intl.DateTimeFormat('en-GB', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  function clock() {
    const now = new Date();
    find('.desk-clock').innerHTML = `
      <small>${local.resolvedOptions().timeZone.replaceAll('_', ' ')}</small>
      <time>${local.format(now)}</time>
      <p>${day.format(now)}</p>
      <div class="desk-row">UTC <strong>${utc.format(now)}</strong></div>
      <div class="desk-row">Julian date <strong>${(2440587.5 + now.getTime()/86400000).toFixed(5)}</strong></div>`;
  }

  const number = find('#desk-value'), unit = find('#desk-unit');
  function convert() {
    const c = 299792458, h = 6.62607015e-34, e = 1.602176634e-19;
    const n = number.valueAsNumber;
    const hz = {nm:c/(n*1e-9), 'µm':c/(n*1e-6), THz:n*1e12, GHz:n*1e9,
      eV:n*e/h, keV:n*1e3*e/h, MeV:n*1e6*e/h}[unit.value];
    const values = [['Wavelength', c/hz*1e9, 'nm'], ['Frequency', hz/1e12, 'THz'], ['Energy', h*hz/e, 'eV']];
    const valid = values.every(([,v]) => Number.isFinite(v) && v > 0);
    find('#desk-conversion').innerHTML = valid ? values.map(([name,v,symbol]) =>
      `<span class="desk-row">${name}<strong>${+v.toPrecision(7)} ${symbol}</strong></span>`).join('') :
      'Enter a positive, finite value.';
  }
  number.oninput = unit.onchange = convert;
  convert();
  const query = find('#desk-query');
  query.oninput = () => query.setCustomValidity('');
  query.form.onsubmit = event => {
    query.value = query.value.trim();
    if (!query.value) {
      event.preventDefault();
      query.setCustomValidity('Enter a search term.');
      query.reportValidity();
    }
  };

  const cat = find('.desk-cat'), measure = find('#desk-measure');
  let light = 0, dark = 0;
  cat.onclick = measure.onclick = () => {
    const pale = Math.random() < .5;
    pale ? light++ : dark++;
    cat.dataset.coat = pale ? 'light' : 'dark';
    find('[data-panel="cat"] p').textContent =
      `${pale ? 'Moon white' : 'Midnight black'} · White ${light} / Black ${dark}`;
    measure.textContent = 'Observe again';
  };

  const play = find('#desk-play'), volume = find('#desk-volume'), score = find('.desk-score');
  const phrase = [74,81,85,88,86,81,0,78,76,81,83,90,88,85,0,81,74,78,81,85,83,78,76,0,73,76,81,83,78,76,73,0];
  const bass = [50,45,47,42,43,50,45,45];
  score.innerHTML = phrase.map(note => `<i style="height:${note ? (note-70)*4 : 3}%"></i>`).join('');
  let audio, master, beatTimer;
  function stop() {
    clearInterval(beatTimer);
    if (audio) audio.close().catch(() => {});
    audio = master = null;
    score.classList.remove('playing');
    play.textContent = 'Play';
    find('[data-panel="music"] p[role]').textContent = '';
  }
  function tone(note, level, duration) {
    const osc = audio.createOscillator(), envelope = audio.createGain(), t = audio.currentTime;
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    osc.type = duration > 4 ? 'triangle' : 'sine';
    envelope.gain.setValueAtTime(0, t);
    envelope.gain.linearRampToValueAtTime(level, t + (duration > 4 ? .8 : .025));
    envelope.gain.exponentialRampToValueAtTime(.00001, t + duration);
    osc.connect(envelope).connect(master);
    osc.start(t);
    osc.stop(t + duration);
  }
  volume.oninput = () => {
    if (master) master.gain.setTargetAtTime(volume.valueAsNumber/100, audio.currentTime, .035);
  };
  play.onclick = async () => {
    if (audio) return stop();
    let context;
    try {
      context = new AudioContext();
      audio = context;
      master = context.createGain();
      master.gain.value = volume.valueAsNumber/100;
      master.connect(context.destination);
      await context.resume();
      if (context !== audio) return;
      let n = 0;
      function beat() {
        if (n%4 === 0) {
          tone(bass[n/4], .115, 5);
          tone(bass[n/4]+7, .045, 5);
        }
        const note = phrase[n];
        if (note) {
          tone(note, .13, 3.4);
          tone(note+12, .022, 1.1);
        }
        n = (n + 1) % phrase.length;
      }
      beat();
      beatTimer = setInterval(beat, 840);
      score.classList.add('playing');
      play.textContent = 'Stop';
    } catch {
      if (context !== audio) return;
      stop();
      find('[data-panel="music"] p[role]').textContent = 'Audio unavailable in this browser.';
    }
  };

  function open(key = 'menu') {
    if (!Object.hasOwn(panels, key)) return;
    clearInterval(clockTimer);
    dialog.dataset.active = key;
    heading.textContent = panels[key][1];
    back.textContent = key === 'menu' ? panels.menu[0] : '← Field guide   /   ' + panels[key][0];
    back.disabled = key === 'menu';
    dialog.querySelectorAll('[data-panel]').forEach(el => { el.hidden = el.dataset.panel !== key; });
    if (key === 'clock') {
      clock();
      clockTimer = setInterval(clock, 1000);
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    (key === 'papers' ? query : heading).focus({preventScroll:true});
  }
  function close() {
    clearInterval(clockTimer);
    if (dialog.open) dialog.close();
  }
  dialog.querySelectorAll('[data-view]').forEach(el => { el.onclick = () => open(el.dataset.view); });
  find('.desk-close').onclick = close;
  find('.desk-return').onclick = () => { close(); window.returnUniverse(); };
  dialog.addEventListener('cancel', close);
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  document.addEventListener('keydown', event => {
    if (!document.body.classList.contains('night') || !(event.metaKey || event.ctrlKey) ||
        event.altKey || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    if (!event.repeat) dialog.open && dialog.dataset.active === 'menu' ? close() : open();
  });
  function leave() { close(); stop(); }
  window.addEventListener('horizonleave', leave);
  window.addEventListener('pagehide', leave);
  window.instruments = {open, close, get playing() { return Boolean(audio); }};
})();
