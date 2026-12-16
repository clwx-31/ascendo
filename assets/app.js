import { GROUPS, DOMAINS, DEFAULT_SPACES, SITE_CONFIG } from './spaces.js?v=20261215b';
import { createSpaceGame } from './space-game.js';
import { createPlayground } from './playground.js';
import { applyThemeToFrame } from './theme-bridge.js';

const STORAGE_THEME = 'ascendo:theme';
const STORAGE_CUSTOM_SPACES = 'ascendo:custom-spaces';
const STORAGE_LANDING_MODE = 'ascendo:landing-mode';
const LANDING_MODES = ['space', 'orbits', 'harmonics', 'waves', 'life'];
const MODE_LABELS = {
  space: 'Space',
  orbits: 'Orbits',
  harmonics: 'Harmonics',
  waves: 'Waves',
  life: 'Life',
};
const FALLBACK_ACCENTS = ['#6b6e70', '#7c6a5a', '#635d8a', '#5a7870', '#8c6565'];

function loadLandingMode() {
  try {
    const saved = localStorage.getItem(STORAGE_LANDING_MODE);
    return LANDING_MODES.includes(saved) ? saved : 'space';
  } catch (_) {
    return 'space';
  }
}

const state = {
  view: 'landing',
  landingMode: loadLandingMode(),
  activeFilter: 'all',
  activeSpaceId: null,
  activeRouteIndex: 0,
  focusMode: false,
  customSpaces: loadCustomSpaces(),
  frames: new Map(),
  paletteOpen: false,
  paletteItems: [],
  paletteIndex: 0,
  toastTimer: null,
};

const els = {
  body: document.body,
  spaceTabs: document.getElementById('space-tabs'),
  workspaceControls: document.getElementById('workspace-controls'),
  routeSwitcher: document.getElementById('route-switcher'),
  btnReload: document.getElementById('btn-reload'),
  btnFocus: document.getElementById('btn-focus'),
  btnExternal: document.getElementById('btn-external'),
  btnDirectory: document.getElementById('btn-directory'),
  btnPalette: document.getElementById('btn-palette'),
  modeMenuWrap: document.getElementById('mode-menu-wrap'),
  btnModeMenu: document.getElementById('btn-mode-menu'),
  modeTriggerLabel: document.getElementById('mode-trigger-label'),
  modePopover: document.getElementById('mode-popover'),
  btnTheme: document.getElementById('btn-theme'),
  landingView: document.getElementById('landing-view'),
  spaceCanvas: document.getElementById('space-canvas'),
  mathCanvas: document.getElementById('math-canvas'),
  spaceScore: document.getElementById('space-score'),
  spaceHint: document.getElementById('space-hint'),
  mathReadout: document.getElementById('math-readout'),
  landingModes: document.getElementById('landing-modes'),
  btnLandingPause: document.getElementById('btn-landing-pause'),
  btnLandingReset: document.getElementById('btn-landing-reset'),
  indexView: document.getElementById('index-view'),
  workspaceView: document.getElementById('workspace-view'),
  workspaceLoader: document.getElementById('workspace-loader'),
  frameStack: document.getElementById('frame-stack'),
  focusPill: document.getElementById('focus-pill'),
  btnExitFocus: document.getElementById('btn-exit-focus'),
  todayDate: document.getElementById('today-date'),
  spaceCount: document.getElementById('space-count'),
  domainFilters: document.getElementById('domain-filters'),
  directory: document.getElementById('directory'),
  btnAddSpace: document.getElementById('btn-add-space'),
  btnExportConfig: document.getElementById('btn-export-config'),
  paletteBackdrop: document.getElementById('palette-backdrop'),
  paletteInput: document.getElementById('palette-input'),
  paletteList: document.getElementById('palette-list'),
  addBackdrop: document.getElementById('add-backdrop'),
  addForm: document.getElementById('add-form'),
  btnCloseAdd: document.getElementById('btn-close-add'),
  btnCancelAdd: document.getElementById('btn-cancel-add'),
  domainSuggestions: document.getElementById('domain-suggestions'),
  toast: document.getElementById('toast'),
};

/* ==========================================================================
   Data & Domain Helpers
   ========================================================================== */

function loadCustomSpaces() {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_SPACES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isValidSpace) : [];
  } catch (_) {
    return [];
  }
}

function saveCustomSpaces() {
  try {
    localStorage.setItem(STORAGE_CUSTOM_SPACES, JSON.stringify(state.customSpaces));
  } catch (_) {}
}

function isValidHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch (_) {
    return false;
  }
}

function isValidSpace(item) {
  return (
    item &&
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.domain === 'string' &&
    typeof item.url === 'string' &&
    isValidHttpUrl(item.url)
  );
}

function getAllSpaces() {
  return [...DEFAULT_SPACES, ...state.customSpaces];
}

function getAllDomains() {
  const map = new Map();
  DOMAINS.forEach((d) => map.set(d.id, { ...d }));

  let customIdx = DOMAINS.length;
  for (const space of state.customSpaces) {
    if (!map.has(space.domain)) {
      customIdx += 1;
      map.set(space.domain, {
        id: space.domain,
        group: space.group || 'personal',
        index: String(customIdx).padStart(2, '0'),
        label: space.domainLabel || capitalize(space.domain),
        accent: FALLBACK_ACCENTS[(customIdx - 1) % FALLBACK_ACCENTS.length],
      });
    }
  }
  return Array.from(map.values());
}

function getDomain(domainId) {
  return (
    getAllDomains().find((d) => d.id === domainId) || {
      id: domainId,
      group: 'personal',
      index: '00',
      label: capitalize(domainId),
      accent: FALLBACK_ACCENTS[0],
    }
  );
}

function getSpaceGroup(space) {
  if (space.group) return space.group;
  return getDomain(space.domain).group || 'personal';
}

function getSpaceById(id) {
  return getAllSpaces().find((s) => s.id === id) || null;
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function slugify(str) {
  return (
    str
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'space'
  );
}

function formatHostPath(rawUrl) {
  try {
    const u = new URL(rawUrl, window.location.href);
    const cleanPath = u.pathname.replace(/\/$/, '');
    return `${u.host}${cleanPath}`;
  } catch (_) {
    return rawUrl;
  }
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createDot(accent) {
  const dot = createEl('span', 'tab-dot');
  dot.style.background = accent;
  dot.setAttribute('aria-hidden', 'true');
  return dot;
}

function createExternalIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M7 17 17 7M7 7h10v10');
  svg.appendChild(path);
  return svg;
}

function createTrashIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p1 = document.createElementNS(ns, 'path');
  p1.setAttribute('d', 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6');
  svg.appendChild(p1);
  return svg;
}

/* ==========================================================================
   Rendering: Header, Filters, Directory
   ========================================================================== */

function renderDateAndMeta() {
  const now = new Date();
  const formatted = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  els.todayDate.textContent = formatted;
  els.todayDate.dateTime = now.toISOString().slice(0, 10);

  const spaces = getAllSpaces();
  const domains = getAllDomains();
  els.spaceCount.textContent = `${spaces.length} spaces · ${domains.length} domains`;
  els.btnExportConfig.hidden = state.customSpaces.length === 0;
}

function renderTopTabs() {
  els.spaceTabs.replaceChildren();

  const spaces = getAllSpaces();
  const activeSpace = state.activeSpaceId ? getSpaceById(state.activeSpaceId) : null;
  const activeSpaceGroup = activeSpace ? getSpaceGroup(activeSpace) : null;

  let groupRendered = 0;
  for (const group of GROUPS) {
    const groupSpaces = spaces.filter((s) => getSpaceGroup(s) === group.id);
    if (groupSpaces.length === 0) continue;

    if (groupRendered > 0) {
      els.spaceTabs.appendChild(createEl('span', 'tab-divider'));
    }
    groupRendered += 1;

    const sectionEl = createEl('div', 'tab-group');
    const labelBtn = createEl('button', 'tab-group-label', group.label);
    labelBtn.type = 'button';
    labelBtn.title = `Show ${group.label} spaces`;
    const isGroupActive =
      activeSpaceGroup === group.id ||
      (state.view === 'index' && state.activeFilter === `group:${group.id}`);
    if (isGroupActive) labelBtn.classList.add('is-active');

    labelBtn.addEventListener('click', () => {
      state.activeFilter = `group:${group.id}`;
      renderDomainFilters();
      renderDirectory();
      navigateToIndex();
    });
    sectionEl.appendChild(labelBtn);

    for (const space of groupSpaces) {
      const domain = getDomain(space.domain);
      const tab = createEl('a', 'space-tab');
      tab.href = `#/space/${encodeURIComponent(space.id)}`;
      if (state.activeSpaceId === space.id) tab.classList.add('is-active');
      tab.appendChild(createDot(space.temporary ? 'var(--accent)' : domain.accent));
      tab.appendChild(createEl('span', '', space.shortName || space.name));
      sectionEl.appendChild(tab);
    }

    els.spaceTabs.appendChild(sectionEl);
  }

  els.btnDirectory.classList.toggle('is-active', state.view === 'index');
}

function setFilter(filterKey) {
  state.activeFilter = filterKey;
  renderTopTabs();
  renderDomainFilters();
  renderDirectory();
}

function renderDomainFilters() {
  els.domainFilters.replaceChildren();
  const domains = getAllDomains();

  const allBtn = createEl('button', 'filter-pill', 'All');
  allBtn.type = 'button';
  allBtn.setAttribute('role', 'tab');
  allBtn.setAttribute('aria-selected', String(state.activeFilter === 'all'));
  if (state.activeFilter === 'all') allBtn.classList.add('is-active');
  allBtn.addEventListener('click', () => setFilter('all'));
  els.domainFilters.appendChild(allBtn);

  for (const group of GROUPS) {
    const key = `group:${group.id}`;
    const btn = createEl('button', 'filter-pill', group.label);
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.activeFilter === key));
    if (state.activeFilter === key) btn.classList.add('is-active');
    btn.addEventListener('click', () => setFilter(key));
    els.domainFilters.appendChild(btn);
  }

  els.domainFilters.appendChild(createEl('span', 'filter-divider'));

  for (const domain of domains) {
    const key = `domain:${domain.id}`;
    const btn = createEl('button', 'filter-pill');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.activeFilter === key));
    if (state.activeFilter === key) btn.classList.add('is-active');
    btn.appendChild(createDot(domain.accent));
    btn.appendChild(createEl('span', '', domain.label));
    btn.addEventListener('click', () => setFilter(key));
    els.domainFilters.appendChild(btn);
  }

  // Keep add-space datalist fresh
  els.domainSuggestions.replaceChildren();
  for (const domain of domains) {
    const opt = document.createElement('option');
    opt.value = domain.label;
    els.domainSuggestions.appendChild(opt);
  }
}

function matchesActiveFilter(space) {
  if (state.activeFilter === 'all') return true;
  if (state.activeFilter.startsWith('group:')) {
    return getSpaceGroup(space) === state.activeFilter.slice(6);
  }
  if (state.activeFilter.startsWith('domain:')) {
    return space.domain === state.activeFilter.slice(7);
  }
  return true;
}

function renderDirectory() {
  els.directory.replaceChildren();

  const spaces = getAllSpaces();
  const visibleSpaces = spaces.filter(matchesActiveFilter);
  const domains = getAllDomains();

  // Global shortcut index (1-based across all spaces)
  const globalNumber = new Map();
  spaces.forEach((s, idx) => globalNumber.set(s.id, idx + 1));

  for (const domain of domains) {
    const groupSpaces = visibleSpaces.filter((s) => s.domain === domain.id);
    if (groupSpaces.length === 0) continue;

    const section = createEl('section', 'domain-group');
    const heading = createEl('h2', 'domain-heading');
    heading.appendChild(createEl('span', '', domain.index));
    heading.appendChild(createDot(domain.accent));
    heading.appendChild(createEl('span', '', domain.label));
    heading.appendChild(createEl('span', 'domain-line'));
    section.appendChild(heading);

    const list = createEl('div', 'space-list');

    for (const space of groupSpaces) {
      const num = globalNumber.get(space.id);
      const row = createEl('article', 'space-row');
      row.tabIndex = 0;
      row.setAttribute('role', 'link');
      row.setAttribute('aria-label', `Open ${space.name}`);

      row.addEventListener('click', (e) => {
        if (e.target.closest('a, button')) return;
        navigateToSpace(space.id);
      });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateToSpace(space.id);
        }
      });

      const numEl = createEl('div', 'space-num', String(num).padStart(2, '0'));
      row.appendChild(numEl);

      const body = createEl('div', 'space-body');
      const titleLine = createEl('div', 'space-title-line');
      titleLine.appendChild(createEl('h3', 'space-name', space.name));
      titleLine.appendChild(createEl('span', 'space-host', formatHostPath(space.url)));
      body.appendChild(titleLine);

      if (space.description) {
        body.appendChild(createEl('p', 'space-desc', space.description));
      }

      if (Array.isArray(space.routes) && space.routes.length > 1) {
        const routesWrap = createEl('div', 'space-routes');
        space.routes.forEach((route, rIdx) => {
          const chip = createEl('a', 'subroute-chip', route.label);
          chip.href = `#/space/${encodeURIComponent(space.id)}/${rIdx}`;
          routesWrap.appendChild(chip);
        });
        body.appendChild(routesWrap);
      }

      row.appendChild(body);

      const actions = createEl('div', 'space-actions');
      if (num <= 9) {
        actions.appendChild(createEl('kbd', 'space-kbd', String(num)));
      }

      if (space.custom) {
        const delBtn = createEl('button', 'row-icon-btn is-danger');
        delBtn.type = 'button';
        delBtn.title = `Remove ${space.name}`;
        delBtn.setAttribute('aria-label', `Remove ${space.name}`);
        delBtn.appendChild(createTrashIcon());
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          removeCustomSpace(space.id);
        });
        actions.appendChild(delBtn);
      }

      const extLink = createEl('a', 'row-icon-btn');
      extLink.href = space.url;
      extLink.target = '_blank';
      extLink.rel = 'noopener noreferrer';
      extLink.title = `Open ${space.name} in new tab`;
      extLink.setAttribute('aria-label', `Open ${space.name} in new tab`);
      extLink.appendChild(createExternalIcon());
      actions.appendChild(extLink);

      row.appendChild(actions);
      list.appendChild(row);
    }

    section.appendChild(list);
    els.directory.appendChild(section);
  }
}

/* ==========================================================================
   Workspace & Keep-Alive Iframes
   ========================================================================== */

function getRouteUrl(space, routeIndex) {
  if (Array.isArray(space.routes) && space.routes[routeIndex]) {
    return space.routes[routeIndex].url;
  }
  return space.url;
}

function setLoader(visible) {
  els.workspaceLoader.classList.toggle('is-loading', visible);
}

function getCurrentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getBasePath(rawUrl) {
  try {
    const u = new URL(rawUrl, window.location.href);
    return `${u.origin}${u.pathname}`;
  } catch (_) {
    return rawUrl;
  }
}

function syncThemeToAllFrames(theme) {
  for (const [spaceId, record] of state.frames.entries()) {
    if (record.loaded) {
      applyThemeToFrame(record.iframe, spaceId, theme);
    }
  }
}

function mountOrSwitchFrame(space, targetUrl, forceReload = false) {
  let record = state.frames.get(space.id);

  if (record && forceReload) {
    record.iframe.remove();
    state.frames.delete(space.id);
    record = null;
  }

  // Hide all other frames
  for (const [id, item] of state.frames.entries()) {
    item.iframe.classList.toggle('is-active', id === space.id);
  }

  if (!record) {
    const iframe = document.createElement('iframe');
    iframe.className = 'space-frame is-active is-theming';
    iframe.title = space.name;
    iframe.setAttribute('allow', 'autoplay; fullscreen; clipboard-read; clipboard-write');
    iframe.referrerPolicy = 'no-referrer-when-downgrade';

    const nextRecord = { iframe, currentUrl: targetUrl, loaded: false };
    state.frames.set(space.id, nextRecord);

    setLoader(true);
    iframe.addEventListener('load', () => {
      nextRecord.loaded = true;
      const theme = getCurrentTheme();
      applyThemeToFrame(iframe, space.id, theme);
      requestAnimationFrame(() => {
        iframe.classList.remove('is-theming');
      });
      // Re-sync shortly after SPA hydration if needed
      setTimeout(() => applyThemeToFrame(iframe, space.id, getCurrentTheme()), 220);
      if (state.activeSpaceId === space.id) {
        setLoader(false);
      }
    });

    iframe.src = targetUrl;
    els.frameStack.appendChild(iframe);
    return;
  }

  record.iframe.classList.add('is-active');
  if (targetUrl && record.currentUrl !== targetUrl) {
    const isHashOnlyChange = getBasePath(record.currentUrl) === getBasePath(targetUrl);
    record.currentUrl = targetUrl;
    if (!isHashOnlyChange) {
      record.loaded = false;
      record.iframe.classList.add('is-theming');
      setLoader(true);
    }
    record.iframe.src = targetUrl;
    if (isHashOnlyChange) {
      applyThemeToFrame(record.iframe, space.id, getCurrentTheme());
    }
  } else {
    applyThemeToFrame(record.iframe, space.id, getCurrentTheme());
    setLoader(!record.loaded);
  }
}

function renderWorkspaceControls(space, routeIndex) {
  els.workspaceControls.hidden = false;
  const activeUrl = getRouteUrl(space, routeIndex);
  els.btnExternal.href = activeUrl;

  els.routeSwitcher.replaceChildren();
  if (!space.hideTopRoutes && Array.isArray(space.routes) && space.routes.length > 1) {
    els.routeSwitcher.hidden = false;
    space.routes.forEach((route, idx) => {
      const btn = createEl('button', 'route-pill', route.label);
      btn.type = 'button';
      if (idx === routeIndex) btn.classList.add('is-active');
      btn.addEventListener('click', () => {
        navigateToSpace(space.id, idx);
      });
      els.routeSwitcher.appendChild(btn);
    });
  } else {
    els.routeSwitcher.hidden = true;
  }
}

function setFocusMode(enabled) {
  const next = Boolean(enabled && state.activeSpaceId);
  state.focusMode = next;
  els.body.classList.toggle('is-focus', next);
  els.focusPill.hidden = !next;
}

/* ==========================================================================
   Router
   ========================================================================== */

let spaceGame = null;
let playground = null;

function stopLandingEngines() {
  if (spaceGame) spaceGame.stop();
  if (playground) playground.stop();
}

function closeModeMenu() {
  els.modePopover.hidden = true;
  els.btnModeMenu.setAttribute('aria-expanded', 'false');
}

function toggleModeMenu() {
  const nextOpen = els.modePopover.hidden;
  els.modePopover.hidden = !nextOpen;
  els.btnModeMenu.setAttribute('aria-expanded', String(nextOpen));
}

function updatePauseLabel(isPaused) {
  els.btnLandingPause.classList.toggle('is-paused', isPaused);
  const label = els.btnLandingPause.querySelector('.pause-label');
  if (label) label.textContent = isPaused ? 'Resume' : 'Pause';
}

function syncLandingUi() {
  const isSpace = state.landingMode === 'space';
  els.spaceCanvas.hidden = !isSpace;
  els.mathCanvas.hidden = isSpace;
  els.spaceScore.hidden = !isSpace;
  els.spaceHint.hidden = !isSpace;
  els.mathReadout.hidden = isSpace;
  els.modeMenuWrap.hidden = state.view !== 'landing';
  els.modeTriggerLabel.textContent = MODE_LABELS[state.landingMode] || 'Space';

  const buttons = els.landingModes.querySelectorAll('.mode-option');
  buttons.forEach((btn) => {
    const active = btn.dataset.mode === state.landingMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });

  const isPaused = isSpace
    ? Boolean(spaceGame && spaceGame.isPaused())
    : Boolean(playground && playground.isPaused());
  updatePauseLabel(isPaused);
}

function startActiveLandingEngine() {
  stopLandingEngines();
  syncLandingUi();
  if (state.landingMode === 'space') {
    if (spaceGame) spaceGame.start();
  } else if (playground) {
    playground.setMode(state.landingMode);
    playground.start();
  }
}

function setLandingMode(mode) {
  if (!LANDING_MODES.includes(mode)) return;
  state.landingMode = mode;
  try {
    localStorage.setItem(STORAGE_LANDING_MODE, mode);
  } catch (_) {}
  if (state.view === 'landing') {
    startActiveLandingEngine();
  } else {
    syncLandingUi();
  }
}

function cycleLandingMode(delta) {
  const idx = LANDING_MODES.indexOf(state.landingMode);
  const next = LANDING_MODES[(idx + delta + LANDING_MODES.length) % LANDING_MODES.length];
  setLandingMode(next);
}

function toggleLandingPause() {
  if (state.landingMode === 'space') {
    if (spaceGame) spaceGame.togglePause();
  } else if (playground) {
    playground.togglePause();
  }
}

function resetLandingCurrent() {
  if (state.landingMode === 'space') {
    if (spaceGame) spaceGame.reset();
  } else if (playground) {
    playground.resetCurrent();
  }
}

function navigateToLanding() {
  if (window.location.hash !== '#/' && window.location.hash !== '') {
    window.location.hash = '#/';
  } else {
    applyRouteFromHash();
  }
}

function navigateToIndex() {
  if (window.location.hash !== '#/index') {
    window.location.hash = '#/index';
  } else {
    applyRouteFromHash();
  }
}

function navigateToSpace(spaceId, routeIndex) {
  const encoded = encodeURIComponent(spaceId);
  const nextHash =
    typeof routeIndex === 'number'
      ? `#/space/${encoded}/${routeIndex}`
      : `#/space/${encoded}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    applyRouteFromHash();
  }
}

function applyRouteFromHash() {
  const raw = window.location.hash || '#/';
  const spaceMatch = raw.match(/^#\/space\/([^/]+)(?:\/(\d+))?$/);

  if (raw === '#/index') {
    state.view = 'index';
    state.activeSpaceId = null;
    state.activeRouteIndex = 0;
    setFocusMode(false);
    closeModeMenu();
    stopLandingEngines();
    els.modeMenuWrap.hidden = true;
    els.body.classList.remove('is-workspace', 'is-landing');
    els.landingView.hidden = true;
    els.indexView.hidden = false;
    els.workspaceView.hidden = true;
    els.workspaceControls.hidden = true;
    document.title = `Index · ${SITE_CONFIG.name}`;
    renderTopTabs();
    return;
  }

  if (!spaceMatch) {
    state.view = 'landing';
    state.activeSpaceId = null;
    state.activeRouteIndex = 0;
    setFocusMode(false);
    els.body.classList.remove('is-workspace');
    els.body.classList.add('is-landing');
    els.landingView.hidden = false;
    els.indexView.hidden = true;
    els.workspaceView.hidden = true;
    els.workspaceControls.hidden = true;
    document.title = SITE_CONFIG.name;
    renderTopTabs();
    startActiveLandingEngine();
    return;
  }

  const spaceId = decodeURIComponent(spaceMatch[1]);
  const space = getSpaceById(spaceId);
  if (!space) {
    navigateToLanding();
    return;
  }

  const explicitRoute = spaceMatch[2] !== undefined ? Number(spaceMatch[2]) : null;
  const existingFrame = state.frames.get(space.id);

  let routeIndex = 0;
  let targetUrl = space.url;

  if (explicitRoute !== null && Array.isArray(space.routes) && space.routes[explicitRoute]) {
    routeIndex = explicitRoute;
    targetUrl = space.routes[explicitRoute].url;
  } else if (existingFrame && Array.isArray(space.routes)) {
    const foundIdx = space.routes.findIndex((r) => r.url === existingFrame.currentUrl);
    routeIndex = foundIdx >= 0 ? foundIdx : 0;
    targetUrl = existingFrame.currentUrl;
  }

  state.view = 'workspace';
  state.activeSpaceId = space.id;
  state.activeRouteIndex = routeIndex;

  closeModeMenu();
  stopLandingEngines();
  els.modeMenuWrap.hidden = true;
  els.body.classList.remove('is-landing');
  els.body.classList.add('is-workspace');
  els.landingView.hidden = true;
  els.indexView.hidden = true;
  els.workspaceView.hidden = false;

  document.title = `${space.name} · ${SITE_CONFIG.name}`;
  renderTopTabs();
  renderWorkspaceControls(space, routeIndex);
  mountOrSwitchFrame(space, targetUrl, false);
}

/* ==========================================================================
   Command Palette
   ========================================================================== */

function buildPaletteItems(query) {
  const q = query.trim().toLowerCase();
  const items = [];
  const spaces = getAllSpaces();

  for (const space of spaces) {
    const domain = getDomain(space.domain);
    const groupId = getSpaceGroup(space);
    items.push({
      type: 'space',
      title: space.name,
      sub: `${capitalize(groupId)} · ${domain.label} · ${space.description || formatHostPath(space.url)}`,
      accent: domain.accent,
      url: space.url,
      search: `${space.name} ${groupId} ${domain.label} ${space.description || ''}`.toLowerCase(),
      run: () => navigateToSpace(space.id),
    });

    if (Array.isArray(space.routes) && space.routes.length > 1) {
      space.routes.forEach((route, idx) => {
        items.push({
          type: 'route',
          title: `${space.name} / ${route.label}`,
          sub: formatHostPath(route.url),
          accent: domain.accent,
          url: route.url,
          search: `${space.name} ${route.label} ${groupId} ${domain.label}`.toLowerCase(),
          run: () => navigateToSpace(space.id, idx),
        });
      });
    }
  }

  items.push(
    {
      type: 'action',
      title: 'Home · Space & Math',
      sub: 'Space drift, orbits, harmonics, waves & life',
      kbd: '0',
      search: 'home landing space game drift orbits harmonics waves life',
      run: () => navigateToLanding(),
    },
    {
      type: 'action',
      title: 'All Spaces · Index',
      sub: 'Directory of School & Personal spaces',
      kbd: 'I',
      search: 'index directory overview all spaces manage',
      run: () => {
        state.activeFilter = 'all';
        renderDomainFilters();
        renderDirectory();
        navigateToIndex();
      },
    },
    {
      type: 'action',
      title: 'Add a new space',
      sub: 'Attach another project or link',
      search: 'add new space link project',
      run: () => openAddModal(),
    },
    {
      type: 'action',
      title: 'Toggle color theme',
      sub: 'Switch between light and dark',
      search: 'theme dark light mode color',
      run: () => toggleTheme(),
    }
  );

  if (state.activeSpaceId) {
    items.push({
      type: 'action',
      title: state.focusMode ? 'Exit focus mode' : 'Enter focus mode',
      sub: 'Hide top navigation bar',
      kbd: 'F',
      search: 'focus fullscreen zen hide bar',
      run: () => setFocusMode(!state.focusMode),
    });
  }

  if (!q) return items;
  return items.filter((item) => item.search.includes(q));
}

function renderPaletteList() {
  state.paletteItems = buildPaletteItems(els.paletteInput.value);
  if (state.paletteIndex >= state.paletteItems.length) {
    state.paletteIndex = 0;
  }

  els.paletteList.replaceChildren();

  if (state.paletteItems.length === 0) {
    els.paletteList.appendChild(createEl('li', 'palette-empty', 'No matching spaces or commands.'));
    return;
  }

  state.paletteItems.forEach((item, idx) => {
    const li = createEl('li', 'palette-item');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', String(idx === state.paletteIndex));
    if (idx === state.paletteIndex) li.classList.add('is-selected');

    const main = createEl('div', 'palette-item-main');
    if (item.accent) {
      main.appendChild(createDot(item.accent));
    }
    main.appendChild(createEl('span', 'palette-item-title', item.title));
    li.appendChild(main);

    if (item.kbd) {
      li.appendChild(createEl('kbd', '', item.kbd));
    } else if (item.sub) {
      li.appendChild(createEl('span', 'palette-item-sub', item.sub));
    }

    li.addEventListener('mouseenter', () => {
      state.paletteIndex = idx;
      updatePaletteSelection();
    });
    li.addEventListener('click', (e) => {
      executePaletteItem(idx, e.shiftKey || e.metaKey || e.ctrlKey);
    });

    els.paletteList.appendChild(li);
  });
}

function updatePaletteSelection() {
  const children = els.paletteList.children;
  for (let i = 0; i < children.length; i += 1) {
    const selected = i === state.paletteIndex;
    children[i].classList.toggle('is-selected', selected);
    children[i].setAttribute('aria-selected', String(selected));
    if (selected) {
      children[i].scrollIntoView({ block: 'nearest' });
    }
  }
}

function executePaletteItem(index, openExternal = false) {
  const item = state.paletteItems[index];
  if (!item) return;
  closePalette();
  if (openExternal && item.url) {
    window.open(item.url, '_blank', 'noopener,noreferrer');
  } else {
    item.run();
  }
}

function openPalette() {
  closeAddModal();
  state.paletteOpen = true;
  state.paletteIndex = 0;
  els.paletteBackdrop.hidden = false;
  els.paletteInput.value = '';
  renderPaletteList();
  requestAnimationFrame(() => els.paletteInput.focus());
}

function closePalette() {
  if (!state.paletteOpen) return;
  state.paletteOpen = false;
  els.paletteBackdrop.hidden = true;
}

/* ==========================================================================
   Add / Remove / Export Custom Spaces
   ========================================================================== */

function openAddModal() {
  closePalette();
  els.addBackdrop.hidden = false;
  els.addForm.reset();
  requestAnimationFrame(() => {
    const first = els.addForm.querySelector('input[name="name"]');
    if (first) first.focus();
  });
}

function closeAddModal() {
  els.addBackdrop.hidden = true;
}

function handleAddSpaceSubmit(e) {
  e.preventDefault();
  const data = new FormData(els.addForm);
  const name = String(data.get('name') || '').trim();
  const rawUrl = String(data.get('url') || '').trim();
  const groupInput = String(data.get('group') || 'personal').trim();
  const domainInput = String(data.get('domain') || '').trim();
  const description = String(data.get('description') || '').trim();

  if (!name || !isValidHttpUrl(rawUrl) || !domainInput) {
    showToast('Please enter a valid name, http(s) URL, and domain.');
    return;
  }

  const existingDomain = getAllDomains().find(
    (d) => d.label.toLowerCase() === domainInput.toLowerCase() || d.id === slugify(domainInput)
  );
  const domainId = existingDomain ? existingDomain.id : slugify(domainInput);
  const group = groupInput === 'school' ? 'school' : 'personal';

  let id = slugify(name);
  if (getSpaceById(id)) {
    id = `${id}-${Date.now().toString(36).slice(-4)}`;
  }

  const newSpace = {
    id,
    group,
    domain: domainId,
    domainLabel: existingDomain ? existingDomain.label : domainInput,
    name,
    shortName: name,
    description,
    url: rawUrl,
    routes: [{ label: 'Home', url: rawUrl }],
    custom: true,
  };

  state.customSpaces.push(newSpace);
  saveCustomSpaces();
  closeAddModal();
  renderAll();
  showToast(`Added ${name} to ${newSpace.domainLabel}`);
}

function removeCustomSpace(spaceId) {
  const space = state.customSpaces.find((s) => s.id === spaceId);
  if (!space) return;

  state.customSpaces = state.customSpaces.filter((s) => s.id !== spaceId);
  saveCustomSpaces();

  const frameRecord = state.frames.get(spaceId);
  if (frameRecord) {
    frameRecord.iframe.remove();
    state.frames.delete(spaceId);
  }

  if (state.activeSpaceId === spaceId) {
    navigateToIndex();
  }

  renderAll();
  showToast(`Removed ${space.name}`);
}

async function copyCustomConfig() {
  const cleaned = state.customSpaces.map(({ custom, domainLabel, ...rest }) => rest);
  const snippet = JSON.stringify(cleaned, null, 2);
  try {
    await navigator.clipboard.writeText(snippet);
    showToast('Custom spaces copied — paste into assets/spaces.js');
  } catch (_) {
    showToast('Could not access clipboard');
  }
}

/* ==========================================================================
   Theme & Toast
   ========================================================================== */

function toggleTheme() {
  const current = getCurrentTheme();
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  syncThemeToAllFrames(next);
  try {
    localStorage.setItem(STORAGE_THEME, next);
  } catch (_) {}
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2600);
}

/* ==========================================================================
   Events & Bootstrap
   ========================================================================== */

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function handleGlobalKeydown(e) {
  // Command Palette: Cmd/Ctrl + K
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (state.paletteOpen) closePalette();
    else openPalette();
    return;
  }

  if (e.key === 'Escape') {
    if (state.paletteOpen) {
      e.preventDefault();
      closePalette();
      return;
    }
    if (!els.addBackdrop.hidden) {
      e.preventDefault();
      closeAddModal();
      return;
    }
    if (!els.modePopover.hidden) {
      e.preventDefault();
      closeModeMenu();
      return;
    }
    if (state.focusMode) {
      e.preventDefault();
      setFocusMode(false);
      return;
    }
  }

  if (state.paletteOpen) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (state.paletteItems.length > 0) {
        state.paletteIndex = (state.paletteIndex + 1) % state.paletteItems.length;
        updatePaletteSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (state.paletteItems.length > 0) {
        state.paletteIndex =
          (state.paletteIndex - 1 + state.paletteItems.length) % state.paletteItems.length;
        updatePaletteSelection();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executePaletteItem(state.paletteIndex, e.shiftKey);
    }
    return;
  }

  if (!els.addBackdrop.hidden || isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) {
    return;
  }

  if (e.key === '/') {
    e.preventDefault();
    openPalette();
  } else if (e.key === '0') {
    e.preventDefault();
    navigateToLanding();
  } else if (e.key.toLowerCase() === 'i') {
    e.preventDefault();
    state.activeFilter = 'all';
    renderDomainFilters();
    renderDirectory();
    navigateToIndex();
  } else if (e.key.toLowerCase() === 'f' && state.activeSpaceId) {
    e.preventDefault();
    setFocusMode(!state.focusMode);
  } else if (state.view === 'landing' && e.key.toLowerCase() === 'r') {
    e.preventDefault();
    resetLandingCurrent();
  } else if (state.view === 'landing' && e.key.toLowerCase() === 'p') {
    e.preventDefault();
    toggleLandingPause();
  } else if (state.view === 'landing' && state.landingMode !== 'space' && e.key === ' ') {
    e.preventDefault();
    toggleLandingPause();
  } else if (state.view === 'landing' && e.key === '[') {
    e.preventDefault();
    cycleLandingMode(-1);
  } else if (state.view === 'landing' && e.key === ']') {
    e.preventDefault();
    cycleLandingMode(1);
  } else if (/^[1-9]$/.test(e.key)) {
    const spaces = getAllSpaces();
    const target = spaces[Number(e.key) - 1];
    if (target) {
      e.preventDefault();
      navigateToSpace(target.id);
    }
  }
}

function renderAll() {
  renderDateAndMeta();
  renderTopTabs();
  renderDomainFilters();
  renderDirectory();
}

function init() {
  spaceGame = createSpaceGame({
    canvas: els.spaceCanvas,
    scoreEl: els.spaceScore,
    hintEl: els.spaceHint,
    onPauseChange: (isPaused) => {
      if (state.landingMode === 'space') updatePauseLabel(isPaused);
    },
  });

  playground = createPlayground({
    canvas: els.mathCanvas,
    readoutEl: els.mathReadout,
    onModeChange: () => syncLandingUi(),
    onPauseChange: (isPaused) => {
      if (state.landingMode !== 'space') updatePauseLabel(isPaused);
    },
  });

  els.btnModeMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleModeMenu();
  });

  els.landingModes.addEventListener('click', (e) => {
    const btn = e.target.closest('.mode-option');
    if (!btn || !btn.dataset.mode) return;
    setLandingMode(btn.dataset.mode);
    closeModeMenu();
  });
  els.btnLandingPause.addEventListener('click', () => {
    toggleLandingPause();
    closeModeMenu();
  });
  els.btnLandingReset.addEventListener('click', () => {
    resetLandingCurrent();
    closeModeMenu();
  });

  document.addEventListener('click', (e) => {
    if (!els.modePopover.hidden && !els.modeMenuWrap.contains(e.target)) {
      closeModeMenu();
    }
  });

  els.btnDirectory.addEventListener('click', () => {
    state.activeFilter = 'all';
    renderDomainFilters();
    renderDirectory();
  });

  els.btnTheme.addEventListener('click', toggleTheme);
  els.btnPalette.addEventListener('click', openPalette);
  els.btnAddSpace.addEventListener('click', openAddModal);
  els.btnCloseAdd.addEventListener('click', closeAddModal);
  els.btnCancelAdd.addEventListener('click', closeAddModal);
  els.addForm.addEventListener('submit', handleAddSpaceSubmit);
  els.btnExportConfig.addEventListener('click', copyCustomConfig);

  els.btnReload.addEventListener('click', () => {
    if (!state.activeSpaceId) return;
    const space = getSpaceById(state.activeSpaceId);
    if (!space) return;
    const activeUrl = getRouteUrl(space, state.activeRouteIndex);
    mountOrSwitchFrame(space, activeUrl, true);
  });

  els.btnFocus.addEventListener('click', () => setFocusMode(!state.focusMode));
  els.btnExitFocus.addEventListener('click', () => setFocusMode(false));

  els.paletteInput.addEventListener('input', () => {
    state.paletteIndex = 0;
    renderPaletteList();
  });

  els.paletteBackdrop.addEventListener('click', (e) => {
    if (e.target === els.paletteBackdrop) closePalette();
  });
  els.addBackdrop.addEventListener('click', (e) => {
    if (e.target === els.addBackdrop) closeAddModal();
  });

  window.addEventListener('keydown', handleGlobalKeydown);
  window.addEventListener('hashchange', applyRouteFromHash);

  renderAll();
  applyRouteFromHash();
}

init();
