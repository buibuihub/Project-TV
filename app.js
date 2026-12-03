(() => {
  'use strict';

  const manifest = window.TV_MANIFEST || { logos: {}, themes: [] };
  const REQUIRED_CLOCK_CLICKS = 7;
  const AVNISH_THEME_ID = 'avnish-special';
  const AVNISH_FULL_ARTWORK = new Set(['82416.jpg', '617551.jpg', '202986.jpg']);
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)');

  const BUILTIN_THEME = Object.freeze({
    id: 'midnight',
    name: 'Midnight',
    accent: '#7aa2ff',
    accent2: '#b388ff',
    images: [],
    thumb: null,
    builtin: true,
  });

  const APP_MODES = Object.freeze({
    premium: [
      {
        id: 'youtube',
        name: 'YouTube',
        url: 'https://www.youtube.com',
        logoKey: 'youtube',
        brand: 'youtube',
        color: '#ff2d55',
        monogram: 'YT',
      },
      {
        id: 'netflix',
        name: 'Netflix',
        url: 'https://www.netflix.com',
        logoKey: 'netflix',
        brand: 'netflix',
        color: '#e50914',
        monogram: 'N',
      },
      {
        id: 'jiohotstar',
        name: 'JioHotstar',
        url: 'https://www.hotstar.com/in/home',
        logoKey: 'jiohotstar',
        brand: 'jiohotstar',
        color: '#e8b45f',
        monogram: 'JH',
      },
      {
        id: 'primevideo',
        name: 'Prime Video',
        url: 'https://www.primevideo.com/',
        logoKey: 'primevideo',
        brand: 'primevideo',
        color: '#00a8e1',
        monogram: 'PV',
      },
    ],
    free: [
      {
        id: 'youtube',
        name: 'YouTube',
        url: 'https://www.youtube.com',
        logoKey: 'youtube',
        brand: 'youtube',
        color: '#ff2d55',
        monogram: 'YT',
      },
      {
        id: 'allinone',
        name: 'All in one',
        url: 'https://net11.cc/home',
        logoKey: 'netflix',
        brand: 'netflix',
        color: '#e50914',
        monogram: 'AIO',
      },
      {
        id: 'hianime',
        name: 'H! Anime',
        url: 'https://hianime.ba/home',
        logoKey: 'hianime',
        brand: 'hianime',
        color: '#ff7ac8',
        monogram: 'H!',
      },
    ],
  });

  const LOGO_BASE_NAMES = {
    youtube: ['youtube', 'youtube-logo'],
    netflix: ['netflix', 'netflix-logo', 'netflix-logo-0'],
    jiohotstar: ['jiohotstar', 'jio-hotstar', 'hotstar'],
    primevideo: ['primevideo', 'prime-video', 'Amazon-Prime-Video-Logo-2022-500x281'],
    hianime: ['hianime', 'HiAnime-logo'],
  };

  const KEY_DIRECTIONS = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
  };

  const ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>',
    external:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"></path><path d="M8 7h9v9"></path></svg>',
    image:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="9" cy="9" r="1.6"></circle><path d="m21 15-4.5-4.5L7 20"></path></svg>',
    sparkles:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9L12 3Z"></path><path d="M5 3v4"></path><path d="M3 5h4"></path><path d="M19 17v4"></path><path d="M17 19h4"></path></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.7 5.8 6.3.9-4.6 4.4 1.1 6.2L12 17.6 6.5 20.3l1.1-6.2L3 9.7l6.3-.9Z"></path></svg>',
  };

  const state = {
    mode: null,
    themeId: BUILTIN_THEME.id,
    avnishUnlocked: false,
    clockClicks: 0,
    greetingPeriod: null,
    wallpaperIndex: 0,
    wallpaperTimer: null,
    wallpaperLoadToken: 0,
    activeWallpaperLayer: 0,
    accentToken: 0,
    activeSettingsTab: 'themes',
    settingsOpen: false,
    lastFocused: null,
    settingsCloseTimer: null,
  };

  const els = {};

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }

  function init() {
    cacheElements();
    enableAutoFullscreen();
    bindEvents();
    bindLiveSpecListeners();
    startClock();
    setMode('premium');
    applyTheme(BUILTIN_THEME.id, { announce: false });
    els.settingsButton.setAttribute('aria-expanded', 'false');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => focusFirstApp());
    });
  }

  function cacheElements() {
    els.app = document.getElementById('app');
    els.wallpaperLayers = [
      document.getElementById('wallpaper-a'),
      document.getElementById('wallpaper-b'),
    ].filter(Boolean);
    els.clock = document.getElementById('clock');
    els.clockTime = document.getElementById('clock-time');
    els.clockDate = document.getElementById('clock-date');
    els.wallpaperPrev = document.getElementById('wallpaper-prev');
    els.wallpaperNext = document.getElementById('wallpaper-next');
    els.settingsButton = document.getElementById('settings-button');
    els.browseThemes = document.getElementById('browse-themes');
    els.eyebrowMode = document.getElementById('eyebrow-mode');
    els.greeting = document.getElementById('greeting');
    els.heroSub = document.getElementById('hero-sub');
    els.modeMeta = document.getElementById('mode-meta');
    els.activeThemeName = document.getElementById('active-theme-name');
    els.appsTitle = document.getElementById('apps-title');
    els.appCount = document.getElementById('app-count');
    els.appGrid = document.getElementById('app-grid');
    els.settingsModal = document.getElementById('settings-modal');
    els.settingsPanel = document.getElementById('settings-panel');
    els.settingsContent = els.settingsPanel.querySelector('.settings-content');
    els.closeSettings = document.getElementById('close-settings');
    els.settingsTabs = Array.from(document.querySelectorAll('[data-settings-tab]'));
    els.settingsPanels = Array.from(document.querySelectorAll('[data-settings-panel]'));
    els.themeGrid = document.getElementById('theme-grid');
    els.themeCount = document.getElementById('theme-count');
    els.shuffleWallpaper = document.getElementById('shuffle-wallpaper');
    els.specsGrid = document.getElementById('specs-grid');
    els.specMeta = document.getElementById('spec-meta');
    els.refreshSpecs = document.getElementById('refresh-specs');
    els.toastStack = document.getElementById('toast-stack');
    els.srStatus = document.getElementById('sr-status');
  }

  function enableAutoFullscreen() {
    const root = document.documentElement;
    const request =
      root.requestFullscreen ||
      root.webkitRequestFullscreen ||
      root.webkitRequestFullScreen ||
      root.mozRequestFullScreen ||
      root.msRequestFullscreen;

    if (!request) return;

    const fullscreenElement = () =>
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement;

    const enterFullscreen = () => {
      if (fullscreenElement()) {
        stopListening();
        return;
      }

      try {
        const result = request.call(root, { navigationUI: 'hide' });
        if (result && typeof result.catch === 'function') result.catch(() => {});
      } catch {}
    };

    const onGesture = () => {
      stopListening();
      enterFullscreen();
    };

    const onFullscreenChange = () => {
      if (fullscreenElement()) stopListening();
    };

    const options = { capture: true };
    let listening = false;

    function startListening() {
      if (listening || fullscreenElement()) return;
      listening = true;
      document.addEventListener('pointerdown', onGesture, options);
      document.addEventListener('keydown', onGesture, options);
      document.addEventListener('touchend', onGesture, options);
      document.addEventListener('fullscreenchange', onFullscreenChange);
      document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    }

    function stopListening() {
      if (!listening) return;
      listening = false;
      document.removeEventListener('pointerdown', onGesture, options);
      document.removeEventListener('keydown', onGesture, options);
      document.removeEventListener('touchend', onGesture, options);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    }

    if (fullscreenElement()) return;
    enterFullscreen();
    startListening();
  }

  function bindEvents() {
    document.querySelectorAll('[data-mode-choice]').forEach((button) => {
      button.addEventListener('click', () => {
        setMode(button.dataset.modeChoice, { announce: true });
      });
    });

    els.settingsButton.addEventListener('click', () => openSettings());
    els.browseThemes.addEventListener('click', () => openSettings({ tab: 'themes' }));
    els.closeSettings.addEventListener('click', closeSettings);

    els.settingsModal.addEventListener('click', (event) => {
      if (event.target === els.settingsModal) closeSettings();
    });

    els.settingsTabs.forEach((button) => {
      button.addEventListener('click', () => {
        selectSettingsTab(button.dataset.settingsTab, { updateContent: true });
      });
    });

    els.themeGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.theme-card');
      if (card) applyTheme(card.dataset.themeId);
    });

    els.shuffleWallpaper.addEventListener('click', () => {
      cycleWallpaper({ announce: true });
    });

    els.wallpaperPrev.addEventListener('click', () => {
      cycleWallpaper({ step: -1, announce: true });
    });

    els.wallpaperNext.addEventListener('click', () => {
      cycleWallpaper({ step: 1, announce: true });
    });

    els.refreshSpecs.addEventListener('click', () => {
      renderDeviceSpecs();
      announceStatus('Device specifications refreshed.');
    });

    els.clock.addEventListener('click', handleClockClick);
    document.addEventListener('keydown', handleKeyDown);
  }

  function setMode(mode, { announce = false, focusFirst = false } = {}) {
    if (!APP_MODES[mode]) return;

    const changed = state.mode !== mode;
    state.mode = mode;
    document.body.dataset.mode = mode;
    syncModeSwitches();

    if (changed || !els.appGrid.childElementCount) {
      renderApps();
    }

    updateModeCopy();

    if (announce && changed) {
      const copy = getModeCopy(mode);
      showToast({
        title: copy.toastTitle,
        message: copy.toastMessage,
        icon: mode === 'premium' ? 'star' : 'sparkles',
      });
      announceStatus(`Switched to ${mode} mode. ${APP_MODES[mode].length} apps available.`);
    }

    if (focusFirst) focusFirstApp();
  }

  function getModeCopy(mode) {
    const count = APP_MODES[mode].length;
    const isPremium = mode === 'premium';
    return {
      eyebrow: isPremium ? 'Premium mode' : 'Free mode',
      title: isPremium ? 'Premium apps' : 'Free apps',
      description: isPremium
        ? 'Your premium streaming lineup, arranged for the big screen.'
        : 'Handpicked free streaming apps, gathered in one place.',
      meta: `${count} ${isPremium ? 'premium' : 'free'} apps`,
      count: `${count} ${count === 1 ? 'app' : 'apps'}`,
      toastTitle: isPremium ? 'Premium mode' : 'Free mode',
      toastMessage: `Showing ${count} ${isPremium ? 'premium' : 'free'} ${count === 1 ? 'app' : 'apps'}.`,
    };
  }

  function syncModeSwitches() {
    document.querySelectorAll('[data-mode-switch]').forEach((switcher) => {
      switcher.dataset.active = state.mode;
      switcher.querySelectorAll('[data-mode-choice]').forEach((button) => {
        button.setAttribute('aria-checked', String(button.dataset.modeChoice === state.mode));
      });
    });
  }

  function updateModeCopy() {
    const copy = getModeCopy(state.mode);
    els.eyebrowMode.textContent = copy.eyebrow;
    els.heroSub.textContent = copy.description;
    els.modeMeta.textContent = copy.meta;
    els.appsTitle.textContent = copy.title;
    els.appCount.textContent = copy.count;
    document.title = `${copy.title} — Froo-Ti`;
  }

  function renderApps() {
    const apps = APP_MODES[state.mode] || [];
    els.appGrid.replaceChildren();
    els.appGrid.dataset.count = String(apps.length);
    const fragment = document.createDocumentFragment();
    apps.forEach((app, index) => fragment.appendChild(createAppTile(app, index)));
    els.appGrid.appendChild(fragment);
  }

  function createAppTile(app, index) {
    const tile = document.createElement('a');
    tile.className = 'app-tile';
    tile.href = app.url;
    tile.target = '_blank';
    tile.rel = 'noopener noreferrer';
    tile.dataset.app = app.id;
    tile.dataset.brand = app.brand || app.logoKey;
    tile.style.setProperty('--i', String(index));
    tile.style.setProperty('--brand-rgb', hexToRgbChannels(app.color));
    tile.setAttribute('aria-label', `${app.name} — opens in a new tab`);

    const logo = document.createElement('span');
    logo.className = 'app-logo';
    logo.setAttribute('aria-hidden', 'true');
    mountLogo(logo, app);

    const nameRow = document.createElement('span');
    nameRow.className = 'app-name';

    const name = document.createElement('span');
    name.textContent = app.name;

    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = ICONS.external;

    nameRow.append(name, arrow);
    tile.append(logo, nameRow);
    return tile;
  }

  function getLogoCandidates(app) {
    const candidates = [];
    const mapped = manifest.logos && manifest.logos[app.logoKey];
    if (mapped) candidates.push(mapped);

    const baseNames = LOGO_BASE_NAMES[app.logoKey] || [app.logoKey];
    const extensions = ['png', 'svg', 'webp', 'jpg', 'jpeg'];
    baseNames.forEach((baseName) => {
      extensions.forEach((extension) => {
        candidates.push(`./Logos/${baseName}.${extension}`);
      });
    });

    return Array.from(new Set(candidates));
  }

  function mountLogo(container, app) {
    const candidates = getLogoCandidates(app);
    let candidateIndex = 0;

    const tryNext = () => {
      if (candidateIndex >= candidates.length) {
        const fallback = document.createElement('span');
        fallback.className = 'app-fallback';
        fallback.textContent = app.monogram;
        container.replaceChildren(fallback);
        return;
      }

      const image = new Image();
      image.alt = '';
      image.decoding = 'async';
      image.loading = 'eager';
      image.draggable = false;

      image.onload = () => {
        image.onload = null;
        image.onerror = null;
        image.classList.add('is-loaded');
        container.replaceChildren(image);
      };

      image.onerror = () => {
        image.onload = null;
        image.onerror = null;
        tryNext();
      };

      image.src = candidates[candidateIndex];
      candidateIndex += 1;
    };

    tryNext();
  }

  function focusFirstApp() {
    const first = els.appGrid.querySelector('.app-tile');
    if (first) first.focus({ preventScroll: true });
  }

  function startClock() {
    const timeFormatter = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const dateFormatter = new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const fullFormatter = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'full',
      timeStyle: 'long',
    });

    const update = () => {
      const now = new Date();
      els.clockTime.textContent = timeFormatter.format(now);
      els.clockDate.textContent = dateFormatter.format(now);
      els.clock.title = fullFormatter.format(now);
      updateGreeting(now);
    };

    update();
    window.setInterval(update, 1000);
  }

  function updateGreeting(now) {
    const hour = now.getHours();
    let period = 'evening';
    let greeting = 'Good evening.';

    if (hour < 5) {
      period = 'night';
      greeting = 'Good night.';
    } else if (hour < 12) {
      period = 'morning';
      greeting = 'Good morning.';
    } else if (hour < 17) {
      period = 'afternoon';
      greeting = 'Good afternoon.';
    }

    if (period !== state.greetingPeriod) {
      state.greetingPeriod = period;
      els.greeting.textContent = greeting;
    }
  }

  function handleClockClick() {
    if (state.avnishUnlocked) return;
    state.clockClicks += 1;

    if (state.clockClicks >= REQUIRED_CLOCK_CLICKS) {
      state.clockClicks = 0;
      unlockAvnishTheme();
    }
  }

  function unlockAvnishTheme() {
    if (state.avnishUnlocked) return;
    state.avnishUnlocked = true;

    document.body.classList.add('secret-unlocked');
    window.setTimeout(() => document.body.classList.remove('secret-unlocked'), 1900);

    showToast({
      title: 'Avnish Special Theme Unlocked',
      message: 'Open Settings → Themes to apply the secret theme.',
      icon: 'sparkles',
      variant: 'special',
      duration: 5200,
    });
    announceStatus('Avnish Special theme unlocked. Open settings to apply it.');

    if (!els.settingsModal.hidden) {
      renderThemeGrid();
    }
  }

  function getThemePool() {
    const manifestThemes = Array.isArray(manifest.themes) ? manifest.themes : [];
    return [
      BUILTIN_THEME,
      ...manifestThemes.filter(
        (theme) =>
          theme &&
          theme.id !== BUILTIN_THEME.id &&
          Array.isArray(theme.images) &&
          theme.images.length > 0
      ),
    ];
  }

  function getVisibleThemes() {
    return getThemePool().filter((theme) => !theme.secret || state.avnishUnlocked);
  }

  function getCurrentTheme() {
    return getThemePool().find((theme) => theme.id === state.themeId) || BUILTIN_THEME;
  }

  function renderThemeGrid() {
    const themes = getVisibleThemes();
    const active = document.activeElement;
    const focusedCard = active && active.closest ? active.closest('.theme-card') : null;
    const focusedThemeId = focusedCard ? focusedCard.dataset.themeId : null;

    els.themeCount.textContent = String(themes.length);

    const fragment = document.createDocumentFragment();
    themes.forEach((theme) => fragment.appendChild(createThemeCard(theme)));
    els.themeGrid.replaceChildren(fragment);

    markActiveTheme();

    if (focusedThemeId) {
      const card = Array.from(els.themeGrid.querySelectorAll('.theme-card')).find(
        (candidate) => candidate.dataset.themeId === focusedThemeId
      );
      if (card) card.focus({ preventScroll: true });
    }
  }

  function createThemeCard(theme) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = theme.secret ? 'theme-card theme-card--secret' : 'theme-card';
    card.dataset.themeId = theme.id;
    card.setAttribute('aria-pressed', String(theme.id === state.themeId));
    card.setAttribute(
      'aria-label',
      theme.builtin
        ? `${theme.name} theme, built-in`
        : theme.secret
          ? `${theme.name} theme, secret unlocked`
          : `${theme.name} theme`
    );

    const thumb = document.createElement('span');
    thumb.className = 'theme-thumb';
    thumb.setAttribute('aria-hidden', 'true');

    if (theme.thumb) {
      const image = document.createElement('img');
      image.src = theme.thumb;
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener(
        'error',
        () => {
          image.remove();
          thumb.insertAdjacentHTML('beforeend', ICONS.image);
        },
        { once: true }
      );
      thumb.appendChild(image);
    } else {
      thumb.innerHTML = ICONS.image;
    }

    const body = document.createElement('span');
    body.className = 'theme-card-body';

    const name = document.createElement('span');
    name.className = 'theme-name';
    name.textContent = theme.name;

    const check = document.createElement('span');
    check.className = 'theme-check';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = ICONS.check;

    body.append(name, check);
    card.append(thumb, body);

    if (theme.secret || theme.builtin) {
      const badge = document.createElement('span');
      badge.className = theme.secret ? 'theme-badge theme-badge--secret' : 'theme-badge';
      badge.textContent = theme.secret ? 'Unlocked' : 'Built-in';
      badge.setAttribute('aria-hidden', 'true');
      card.appendChild(badge);
    }

    return card;
  }

  function markActiveTheme() {
    const theme = getCurrentTheme();
    els.activeThemeName.textContent = theme.name;

    els.themeGrid.querySelectorAll('.theme-card').forEach((card) => {
      const active = card.dataset.themeId === theme.id;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-pressed', String(active));
    });

    updateShuffleAvailability();
  }

  function updateShuffleAvailability() {
    const theme = getCurrentTheme();
    const hasAlternates = Array.isArray(theme.images) && theme.images.length > 1;
    els.shuffleWallpaper.disabled = !hasAlternates;
    els.wallpaperPrev.disabled = !hasAlternates;
    els.wallpaperNext.disabled = !hasAlternates;
    els.shuffleWallpaper.setAttribute(
      'aria-label',
      hasAlternates ? `Show the next ${theme.name} wallpaper` : 'No alternate wallpapers for this theme'
    );
  }

  function applyTheme(themeId, { announce = true } = {}) {
    const theme = getVisibleThemes().find((candidate) => candidate.id === themeId);
    if (!theme) return;

    state.themeId = theme.id;
    state.wallpaperIndex = 0;

    const accents = getThemeAccents(theme);
    setAccent(accents.accent, accents.accent2);
    els.activeThemeName.textContent = theme.name;

    startWallpaperSlideshow(theme);
    markActiveTheme();

    if (announce) {
      showToast({
        title: theme.secret ? 'Avnish Special applied' : 'Theme applied',
        message:
          theme.images.length > 1
            ? `${theme.name} · ${theme.images.length} wallpapers in rotation`
            : `${theme.name} is now live.`,
        icon: theme.secret ? 'sparkles' : 'check',
        variant: theme.secret ? 'special' : '',
      });
    }

    const source = theme.thumb || (theme.images && theme.images[0]);
    const accentToken = ++state.accentToken;

    if (source) {
      extractPalette(source).then((palette) => {
        if (!palette || accentToken !== state.accentToken || state.themeId !== theme.id) return;
        setAccent(palette.accent, palette.accent2);
      });
    }
  }

  function getThemeAccents(theme) {
    return {
      accent: normalizeHex(theme.accent, '#7aa2ff'),
      accent2: normalizeHex(theme.accent2, '#b388ff'),
    };
  }

  function normalizeHex(value, fallback) {
    return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  }

  function setAccent(accent, accent2) {
    const root = document.documentElement;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--accent-2', accent2);
    root.style.setProperty('--accent-rgb', hexToRgbChannels(accent));
    root.style.setProperty('--accent-2-rgb', hexToRgbChannels(accent2));
  }

  function hexToRgbChannels(hex) {
    const value = typeof hex === 'string' ? hex.replace('#', '') : '';
    const expanded =
      value.length === 3
        ? value
            .split('')
            .map((character) => character + character)
            .join('')
        : value;

    if (!/^[0-9a-f]{6}$/i.test(expanded)) return '122, 162, 255';

    const number = Number.parseInt(expanded, 16);
    return `${(number >> 16) & 255}, ${(number >> 8) & 255}, ${number & 255}`;
  }

  function startWallpaperSlideshow(theme) {
    window.clearInterval(state.wallpaperTimer);
    state.wallpaperTimer = null;
    state.wallpaperIndex = 0;

    const images = Array.isArray(theme.images) ? theme.images : [];
    if (!images.length) {
      hideWallpaper();
      return;
    }

    setWallpaper(images[0]);

    if (images.length > 1) {
      state.wallpaperTimer = window.setInterval(() => {
        if (!document.hidden) cycleWallpaper({ announce: false });
      }, 30000);
    }
  }

  function cycleWallpaper({ step = 1, announce = false } = {}) {
    const theme = getCurrentTheme();
    const images = Array.isArray(theme.images) ? theme.images : [];
    if (!images.length) return;

    state.wallpaperIndex = (state.wallpaperIndex + step + images.length) % images.length;
    setWallpaper(images[state.wallpaperIndex]);

    if (announce) {
      showToast({
        title: 'Wallpaper changed',
        message: `${theme.name} · ${state.wallpaperIndex + 1} of ${images.length}`,
        icon: 'image',
        duration: 1900,
      });
    }
  }

  function setWallpaper(url) {
    if (!url || !els.wallpaperLayers.length) return;

    const requestToken = ++state.wallpaperLoadToken;
    const image = new Image();
    image.decoding = 'async';

    image.onload = () => {
      if (requestToken !== state.wallpaperLoadToken) return;

      const previousIndex = state.activeWallpaperLayer;
      const nextIndex = previousIndex === 0 ? 1 : 0;
      const previousLayer = els.wallpaperLayers[previousIndex];
      const nextLayer = els.wallpaperLayers[nextIndex];

      const sideImage = nextLayer.querySelector('.wallpaper-side-image');
      const side = isSideWallpaper(url);

      nextLayer.style.setProperty('--wallpaper-image', `url(${JSON.stringify(url)})`);
      nextLayer.classList.toggle('is-side', side);
      if (sideImage) {
        if (side) {
          sideImage.src = url;
        } else {
          sideImage.removeAttribute('src');
        }
      }
      nextLayer.classList.add('is-active');
      previousLayer.classList.remove('is-active');
      state.activeWallpaperLayer = nextIndex;
    };

    image.onerror = null;
    image.src = url;
  }

  function isSideWallpaper(url) {
    if (state.themeId !== AVNISH_THEME_ID) return false;

    let decodedUrl = url;
    try {
      decodedUrl = decodeURIComponent(url);
    } catch (error) {
      decodedUrl = url;
    }

    const fileName = decodedUrl.split(/[\\/]/).pop().toLowerCase();
    return !AVNISH_FULL_ARTWORK.has(fileName);
  }

  function hideWallpaper() {
    state.wallpaperLoadToken += 1;
    els.wallpaperLayers.forEach((layer) => {
      layer.classList.remove('is-active');
      layer.classList.remove('is-side');
      const sideImage = layer.querySelector('.wallpaper-side-image');
      if (sideImage) sideImage.removeAttribute('src');
    });
  }

  function extractPalette(source) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      const image = new Image();
      image.decoding = 'async';

      image.onload = () => {
        try {
          const naturalWidth = image.naturalWidth || image.width;
          const naturalHeight = image.naturalHeight || image.height;
          if (!naturalWidth || !naturalHeight) {
            finish(null);
            return;
          }

          const scale = Math.min(1, 64 / Math.max(naturalWidth, naturalHeight));
          const width = Math.max(1, Math.round(naturalWidth * scale));
          const height = Math.max(1, Math.round(naturalHeight * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const context = canvas.getContext('2d', { willReadFrequently: true });
          if (!context) {
            finish(null);
            return;
          }

          context.drawImage(image, 0, 0, width, height);
          const data = context.getImageData(0, 0, width, height).data;
          const buckets = new Map();

          for (let index = 0; index < data.length; index += 4) {
            if (data[index + 3] < 180) continue;

            const red = data[index];
            const green = data[index + 1];
            const blue = data[index + 2];
            const [hue, saturation, lightness] = rgbToHsl(red, green, blue);

            if (saturation < 0.23 || lightness < 0.12 || lightness > 0.9) continue;

            const weight = saturation * (1 - Math.abs(lightness - 0.52) * 1.35);
            if (weight <= 0.02) continue;

            const key = Math.floor(hue / 30) % 12;
            let bucket = buckets.get(key);
            if (!bucket) {
              bucket = { weight: 0, red: 0, green: 0, blue: 0 };
              buckets.set(key, bucket);
            }

            bucket.weight += weight;
            bucket.red += red * weight;
            bucket.green += green * weight;
            bucket.blue += blue * weight;
          }

          let dominant = null;
          buckets.forEach((bucket) => {
            if (!dominant || bucket.weight > dominant.weight) dominant = bucket;
          });

          if (!dominant || dominant.weight <= 0) {
            finish(null);
            return;
          }

          const red = Math.round(dominant.red / dominant.weight);
          const green = Math.round(dominant.green / dominant.weight);
          const blue = Math.round(dominant.blue / dominant.weight);
          const [hue, saturation, lightness] = rgbToHsl(red, green, blue);

          const accentSaturation = clamp(saturation * 1.08 + 0.08, 0.58, 0.88);
          const accentLightness = clamp(lightness * 0.82 + 0.16, 0.54, 0.7);
          const accent = hslToHex(hue, accentSaturation, accentLightness);
          const accent2 = hslToHex(
            (hue + 46) % 360,
            clamp(accentSaturation * 0.88, 0.5, 0.82),
            clamp(accentLightness - 0.02, 0.5, 0.68)
          );

          finish({ accent, accent2 });
        } catch (error) {
          finish(null);
        }
      };

      image.onerror = () => finish(null);
      image.src = source;
    });
  }

  function rgbToHsl(red, green, blue) {
    const r = red / 255;
    const g = green / 255;
    const b = blue / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const lightness = (max + min) / 2;
    let hue = 0;
    let saturation = 0;

    if (delta !== 0) {
      saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);

      switch (max) {
        case r:
          hue = ((g - b) / delta) % 6;
          break;
        case g:
          hue = (b - r) / delta + 2;
          break;
        default:
          hue = (r - g) / delta + 4;
          break;
      }

      hue *= 60;
      if (hue < 0) hue += 360;
    }

    return [hue, saturation, lightness];
  }

  function hslToHex(hue, saturation, lightness) {
    const h = ((hue % 360) + 360) % 360;
    const s = clamp(saturation, 0, 1);
    const l = clamp(lightness, 0, 1);
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - chroma / 2;
    let red = 0;
    let green = 0;
    let blue = 0;

    if (h < 60) [red, green, blue] = [chroma, x, 0];
    else if (h < 120) [red, green, blue] = [x, chroma, 0];
    else if (h < 180) [red, green, blue] = [0, chroma, x];
    else if (h < 240) [red, green, blue] = [0, x, chroma];
    else if (h < 300) [red, green, blue] = [x, 0, chroma];
    else [red, green, blue] = [chroma, 0, x];

    return `#${[red, green, blue]
      .map((channel) =>
        Math.round((channel + m) * 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')}`;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function openSettings({ tab } = {}) {
    const requestedTab = tab === 'specs' || tab === 'themes' ? tab : state.activeSettingsTab;
    window.clearTimeout(state.settingsCloseTimer);
    state.settingsCloseTimer = null;

    if (!els.settingsModal.hidden) {
      state.settingsOpen = true;
      els.settingsModal.classList.remove('is-closing');
      els.settingsButton.setAttribute('aria-expanded', 'true');
      selectSettingsTab(requestedTab, { updateContent: true });
      requestAnimationFrame(focusInitialSettingsControl);
      return;
    }

    state.lastFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : els.settingsButton;
    state.settingsOpen = true;

    renderThemeGrid();
    renderDeviceSpecs();
    selectSettingsTab(requestedTab, { updateContent: false });

    els.settingsModal.hidden = false;
    els.settingsModal.classList.remove('is-closing');
    document.body.classList.add('modal-open');
    els.app.inert = true;
    els.settingsButton.setAttribute('aria-expanded', 'true');

    requestAnimationFrame(focusInitialSettingsControl);
  }

  function closeSettings() {
    if (els.settingsModal.hidden) return;

    state.settingsOpen = false;
    els.settingsButton.setAttribute('aria-expanded', 'false');
    els.settingsModal.classList.add('is-closing');

    const lastFocused = state.lastFocused;
    window.clearTimeout(state.settingsCloseTimer);
    state.settingsCloseTimer = window.setTimeout(() => {
      els.settingsModal.hidden = true;
      els.settingsModal.classList.remove('is-closing');
      els.app.inert = false;
      document.body.classList.remove('modal-open');
      state.lastFocused = null;
      state.settingsCloseTimer = null;

      const target =
        lastFocused && lastFocused.isConnected ? lastFocused : els.settingsButton;
      target.focus({ preventScroll: true });
    }, 220);
  }

  function selectSettingsTab(tab, { updateContent = true } = {}) {
    if (tab !== 'themes' && tab !== 'specs') return;

    state.activeSettingsTab = tab;

    els.settingsTabs.forEach((button) => {
      const active = button.dataset.settingsTab === tab;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });

    els.settingsPanels.forEach((panel) => {
      panel.hidden = panel.dataset.settingsPanel !== tab;
    });

    if (updateContent && tab === 'specs') {
      renderDeviceSpecs();
    }

    els.settingsContent.scrollTop = 0;
  }

  function focusInitialSettingsControl() {
    if (els.settingsModal.hidden) return;

    let target = null;

    if (state.activeSettingsTab === 'specs') {
      target = els.refreshSpecs;
    } else {
      target =
        els.themeGrid.querySelector('.theme-card.is-active') ||
        els.themeGrid.querySelector('.theme-card');
    }

    focusAndReveal(target || els.closeSettings);
  }

  function renderDeviceSpecs() {
    if (!els.specsGrid) return;

    const connection = getConnection();
    const gpu = getGPUInfo();
    const platform = navigator.userAgentData?.platform || navigator.platform || 'Not exposed';
    const cores =
      Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency > 0
        ? `${navigator.hardwareConcurrency} logical cores`
        : 'Not exposed';
    const memory =
      Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory > 0
        ? `${navigator.deviceMemory} GB (approx.)`
        : 'Not exposed';
    const dpr = window.devicePixelRatio || 1;
    const timestamp = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());

    const connectionType = connection
      ? connection.type
        ? capitalize(connection.type)
        : 'Not exposed'
      : 'Not exposed';
    const effectiveType =
      connection && connection.effectiveType
        ? connection.effectiveType.toUpperCase()
        : 'Not exposed';
    const downlink =
      connection && Number.isFinite(connection.downlink)
        ? `${connection.downlink.toFixed(2)} Mbps`
        : 'Not exposed';
    const roundTripTime =
      connection && Number.isFinite(connection.rtt)
        ? `${Math.round(connection.rtt)} ms`
        : 'Not exposed';
    const saveData = connection
      ? connection.saveData
        ? 'Enabled'
        : 'Disabled'
      : 'Not exposed';

    const groups = [
      {
        title: 'Display',
        rows: [
          ['Screen resolution', `${window.screen.width} × ${window.screen.height} px`],
          [
            'Native pixel grid',
            `${Math.round(window.screen.width * dpr)} × ${Math.round(window.screen.height * dpr)} px`,
          ],
          ['Viewport size', `${window.innerWidth} × ${window.innerHeight} px`],
          [
            'Available area',
            `${window.screen.availWidth} × ${window.screen.availHeight} px`,
          ],
          ['Pixel ratio', `${Number(dpr.toFixed(2))}×`],
          ['Color depth', `${window.screen.colorDepth}-bit`],
          ['Color gamut', getColorGamut()],
          ['Orientation', getOrientation()],
        ],
      },
      {
        title: 'Hardware',
        rows: [
          ['CPU logical cores', cores],
          ['Device memory', memory],
          ['Max touch points', `${navigator.maxTouchPoints || 0}`],
          ['Pointer input', getPointerType()],
          ['GPU renderer', gpu.renderer, true],
          ['GPU vendor', gpu.vendor],
          ['WebGL version', gpu.version],
        ],
      },
      {
        title: 'Browser & platform',
        rows: [
          ['Browser', detectBrowser()],
          ['Operating system', detectOS()],
          ['Platform', platform],
          [
            'Language',
            Array.isArray(navigator.languages) && navigator.languages.length
              ? navigator.languages.join(', ')
              : navigator.language || 'Not exposed',
          ],
          [
            'Time zone',
            Intl.DateTimeFormat().resolvedOptions().timeZone || 'Not exposed',
          ],
          ['Cookies enabled', navigator.cookieEnabled ? 'Yes' : 'No'],
          ['User agent', navigator.userAgent, true],
        ],
      },
      {
        title: 'Network',
        rows: [
          ['Status', navigator.onLine ? 'Online' : 'Offline'],
          ['Connection type', connectionType],
          ['Effective type', effectiveType],
          ['Downlink', downlink],
          ['Round-trip time', roundTripTime],
          ['Save-Data', saveData],
        ],
      },
    ];

    const fragment = document.createDocumentFragment();
    groups.forEach((group) => fragment.appendChild(createSpecCard(group)));
    els.specsGrid.replaceChildren(fragment);
    renderSpecMeta(navigator.onLine, timestamp);
  }

  function createSpecCard(group) {
    const card = document.createElement('article');
    card.className = 'spec-card';

    const heading = document.createElement('h4');
    heading.textContent = group.title;
    card.appendChild(heading);

    group.rows.forEach(([label, value, wide]) => {
      const row = document.createElement('div');
      row.className = wide ? 'spec-row spec-row--wide' : 'spec-row';

      const labelElement = document.createElement('span');
      labelElement.className = 'spec-label';
      labelElement.textContent = label;

      const valueElement = document.createElement('span');
      valueElement.className = 'spec-value';
      valueElement.textContent = displayValue(value);
      valueElement.title = displayValue(value);

      row.append(labelElement, valueElement);
      card.appendChild(row);
    });

    return card;
  }

  function renderSpecMeta(online, timestamp) {
    const fragment = document.createDocumentFragment();

    const addPill = (text, dotTone) => {
      const pill = document.createElement('span');
      pill.className = 'spec-pill';

      if (dotTone) {
        const dot = document.createElement('span');
        dot.className = dotTone === 'offline' ? 'dot is-offline' : 'dot';
        dot.setAttribute('aria-hidden', 'true');
        pill.appendChild(dot);
      }

      const label = document.createElement('span');
      label.textContent = text;
      pill.appendChild(label);
      fragment.appendChild(pill);
    };

    addPill('Live snapshot', 'live');
    addPill(`Scanned ${timestamp}`);
    addPill('Never stored');
    addPill(online ? 'Network online' : 'Network offline', online ? 'live' : 'offline');

    els.specMeta.replaceChildren(fragment);
  }

  function displayValue(value) {
    if (value === null || value === undefined || value === '') return 'Not exposed';
    return String(value);
  }

  function getConnection() {
    return (
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection ||
      null
    );
  }

  function getGPUInfo() {
    const canvas = document.createElement('canvas');
    let gl = null;
    let api = 'WebGL 2';

    try {
      gl = canvas.getContext('webgl2');
    } catch (error) {
      gl = null;
    }

    if (!gl) {
      try {
        gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        api = 'WebGL 1';
      } catch (error) {
        gl = null;
      }
    }

    if (!gl) {
      return { renderer: 'Not available', vendor: 'Not exposed', version: 'Not exposed' };
    }

    try {
      let renderer = gl.getParameter(gl.RENDERER);
      let vendor = gl.getParameter(gl.VENDOR);
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');

      if (debugInfo) {
        renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || renderer;
        vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) || vendor;
      }

      const version = gl.getParameter(gl.VERSION) || api;
      const loseContext = gl.getExtension('WEBGL_lose_context');
      if (loseContext) loseContext.loseContext();

      return {
        renderer: renderer || 'Not exposed',
        vendor: vendor || 'Not exposed',
        version,
      };
    } catch (error) {
      return { renderer: 'Not available', vendor: 'Not exposed', version: api };
    }
  }

  function getColorGamut() {
    if (safeMatchMedia('(color-gamut: rec2020)')) return 'Rec. 2020';
    if (safeMatchMedia('(color-gamut: p3)')) return 'Display P3';
    return 'sRGB';
  }

  function getOrientation() {
    if (window.screen.orientation && window.screen.orientation.type) {
      return window.screen.orientation.type.replace('-', ' ');
    }
    return window.innerWidth >= window.innerHeight ? 'landscape' : 'portrait';
  }

  function getPointerType() {
    const fine = safeMatchMedia('(pointer: fine)');
    const coarse = safeMatchMedia('(pointer: coarse)');
    const hover = safeMatchMedia('(hover: hover)');
    const parts = [];

    if (fine) parts.push('Fine pointer');
    if (coarse) parts.push('Coarse / touch');
    if (hover) parts.push('Hover capable');

    return parts.length ? parts.join(' + ') : 'Not exposed';
  }

  function safeMatchMedia(query) {
    try {
      return window.matchMedia(query).matches;
    } catch (error) {
      return false;
    }
  }

  function detectBrowser() {
    const userAgent = navigator.userAgent;
    let name = 'Unknown browser';
    let version = '';
    let match = null;

    if ((match = userAgent.match(/Edg(?:A|iOS)?\/([\d.]+)/))) {
      name = 'Microsoft Edge';
      version = match[1];
    } else if ((match = userAgent.match(/OPR\/([\d.]+)/))) {
      name = 'Opera';
      version = match[1];
    } else if ((match = userAgent.match(/SamsungBrowser\/([\d.]+)/))) {
      name = 'Samsung Internet';
      version = match[1];
    } else if ((match = userAgent.match(/Firefox\/([\d.]+)/)) || (match = userAgent.match(/FxiOS\/([\d.]+)/))) {
      name = 'Firefox';
      version = match[1];
    } else if ((match = userAgent.match(/CriOS\/([\d.]+)/))) {
      name = 'Chrome';
      version = match[1];
    } else if ((match = userAgent.match(/Chrome\/([\d.]+)/))) {
      name = 'Chrome';
      version = match[1];
    } else if ((match = userAgent.match(/Version\/([\d.]+).*Safari\//))) {
      name = 'Safari';
      version = match[1];
    } else if (userAgent.includes('Safari/')) {
      name = 'Safari';
    }

    return version ? `${name} ${version.split('.')[0]}` : name;
  }

  function detectOS() {
    const userAgent = navigator.userAgent;
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const haystack = `${platform} ${userAgent}`;

    if (/Android/i.test(haystack)) return 'Android';
    if (/iPhone|iPod/i.test(userAgent)) return 'iOS';
    if (/iPad/i.test(userAgent) || (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1)) {
      return 'iPadOS';
    }
    if (/Windows NT 10\.0/i.test(userAgent)) return 'Windows 10 / 11';
    if (/Windows/i.test(haystack)) return 'Windows';
    if (/CrOS/i.test(haystack)) return 'ChromeOS';
    if (/Mac/i.test(haystack)) return 'macOS';
    if (/Linux/i.test(haystack)) return 'Linux';

    return platform || 'Not exposed';
  }

  function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function debounce(callback, delay) {
    let timer = null;
    return (...args) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => callback(...args), delay);
    };
  }

  function bindLiveSpecListeners() {
    const refresh = debounce(() => {
      if (state.settingsOpen && state.activeSettingsTab === 'specs') {
        renderDeviceSpecs();
      }
    }, 160);

    window.addEventListener('resize', refresh, { passive: true });
    window.addEventListener('orientationchange', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);

    const connection = getConnection();
    if (connection && typeof connection.addEventListener === 'function') {
      try {
        connection.addEventListener('change', refresh);
      } catch (error) {
        return;
      }
    }
  }

  function handleKeyDown(event) {
    const direction = KEY_DIRECTIONS[event.key];

    if (
      direction &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !(event.target instanceof HTMLElement && event.target.isContentEditable)
    ) {
      event.preventDefault();
      moveFocus(direction);
      return;
    }

    if (event.key === 'Escape' && !els.settingsModal.hidden) {
      event.preventDefault();
      closeSettings();
      return;
    }

    if (event.key === 'Tab' && !els.settingsModal.hidden) {
      trapModalTab(event);
    }
  }

  function getNavScope() {
    return els.settingsModal.hidden ? document : els.settingsPanel;
  }

  function getVisibleFocusable(scope) {
    const selector =
      'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
    return Array.from(scope.querySelectorAll(selector)).filter(isElementVisible);
  }

  function isElementVisible(element) {
    if (!element || !element.isConnected) return false;
    if (element.closest('[hidden]')) return false;
    if (element.closest('[inert]')) return false;
    if (element.getAttribute('aria-hidden') === 'true') return false;

    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }

    const rect = element.getBoundingClientRect();
    return rect.width > 1 && rect.height > 1;
  }

  function moveFocus(direction) {
    const scope = getNavScope();
    const items = getVisibleFocusable(scope);
    if (!items.length) return;

    const active = document.activeElement;
    const origin = items.find((item) => item === active || item.contains(active)) || null;

    if (!origin) {
      focusAndReveal(items[0]);
      return;
    }

    const originRect = origin.getBoundingClientRect();
    const originX = originRect.left + originRect.width / 2;
    const originY = originRect.top + originRect.height / 2;
    const horizontal = direction === 'left' || direction === 'right';

    let best = null;
    let bestScore = Number.POSITIVE_INFINITY;

    items.forEach((item) => {
      if (item === origin) return;

      const rect = item.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = centerX - originX;
      const dy = centerY - originY;

      let primary = 0;
      let secondary = 0;

      if (direction === 'right') {
        if (dx <= 2) return;
        primary = dx;
        secondary = Math.abs(dy);
      } else if (direction === 'left') {
        if (dx >= -2) return;
        primary = -dx;
        secondary = Math.abs(dy);
      } else if (direction === 'down') {
        if (dy <= 2) return;
        primary = dy;
        secondary = Math.abs(dx);
      } else {
        if (dy >= -2) return;
        primary = -dy;
        secondary = Math.abs(dx);
      }

      if (horizontal) {
        const verticalOverlap =
          Math.min(originRect.bottom, rect.bottom) - Math.max(originRect.top, rect.top);
        const centerDistanceLimit = Math.max(originRect.height, rect.height) * 0.7;
        if (verticalOverlap <= 0 && Math.abs(dy) > centerDistanceLimit) return;
      }

      const overlap = horizontal
        ? Math.max(
            0,
            Math.min(originRect.bottom, rect.bottom) - Math.max(originRect.top, rect.top)
          )
        : Math.max(
            0,
            Math.min(originRect.right, rect.right) - Math.max(originRect.left, rect.left)
          );

      const score = primary + secondary * 1.7 - overlap * 0.18;

      if (score < bestScore) {
        best = item;
        bestScore = score;
      }
    });

    if (best) {
      focusAndReveal(best);
      return;
    }

    if (!els.settingsModal.hidden) {
      if (direction === 'left' && els.settingsContent.contains(active)) {
        const activeTab = els.settingsTabs.find(
          (button) => button.dataset.settingsTab === state.activeSettingsTab
        );
        if (activeTab) focusAndReveal(activeTab);
        return;
      }

      if (
        direction === 'right' &&
        active &&
        active.matches &&
        active.matches('[data-settings-tab]')
      ) {
        const target =
          state.activeSettingsTab === 'specs'
            ? els.refreshSpecs
            : els.themeGrid.querySelector('.theme-card.is-active') ||
              els.themeGrid.querySelector('.theme-card') ||
              els.shuffleWallpaper;
        if (target) focusAndReveal(target);
      }
    }
  }

  function focusAndReveal(element) {
    if (!element) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: REDUCED_MOTION.matches ? 'auto' : 'smooth',
    });
  }

  function trapModalTab(event) {
    const items = getVisibleFocusable(els.settingsPanel);
    if (!items.length) return;

    const currentIndex = items.indexOf(document.activeElement);
    const first = items[0];
    const last = items[items.length - 1];

    if (currentIndex === -1) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
      return;
    }

    if (!event.shiftKey && currentIndex === items.length - 1) {
      event.preventDefault();
      first.focus({ preventScroll: true });
    } else if (event.shiftKey && currentIndex === 0) {
      event.preventDefault();
      last.focus({ preventScroll: true });
    }
  }

  function showToast({ title, message = '', icon = 'check', variant = '', duration = 3000 }) {
    if (!els.toastStack) return;

    const toast = document.createElement('div');
    toast.className = variant ? `toast toast--${variant}` : 'toast';

    const iconElement = document.createElement('span');
    iconElement.className = 'toast-icon';
    iconElement.innerHTML = ICONS[icon] || ICONS.check;
    iconElement.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'toast-text';

    const strong = document.createElement('strong');
    strong.textContent = title;

    text.appendChild(strong);

    if (message) {
      const span = document.createElement('span');
      span.textContent = message;
      text.appendChild(span);
    }

    toast.append(iconElement, text);

    while (els.toastStack.children.length >= 3) {
      els.toastStack.firstElementChild.remove();
    }

    els.toastStack.appendChild(toast);

    let leaving = false;
    let dismissTimer = null;
    const dismiss = () => {
      if (leaving) return;
      leaving = true;
      window.clearTimeout(dismissTimer);
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 260);
    };

    dismissTimer = window.setTimeout(dismiss, duration);
    toast.addEventListener('click', dismiss);
  }

  function announceStatus(message) {
    if (!els.srStatus) return;
    els.srStatus.textContent = '';
    window.setTimeout(() => {
      els.srStatus.textContent = message;
    }, 20);
  }
})();
