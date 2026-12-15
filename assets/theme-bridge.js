/**
 * Ascendo — Unanimous Theme Bridge
 *
 * Because Ascendo and all five spaces share the same origin
 * (https://clwx-31.github.io), Ascendo can apply one cohesive design system
 * (Obsidian Dark / Alabaster Light + Inter / Instrument Serif / JetBrains Mono
 * + warm brushed sand/bronze accent) across every embedded page and keep them
 * synchronized live when the theme toggles.
 */

const STYLE_ID = 'ascendo-unanimous-theme';
const FONTS_ID = 'ascendo-unanimous-fonts';
const FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap';

export const THEME_TOKENS = {
  dark: {
    bg: '#0c0c0b',
    bgSoft: '#111110',
    surface: '#141413',
    surface2: '#1a1a18',
    surfaceHover: '#20201d',
    border: '#252522',
    borderStrong: '#383833',
    ink: '#f1f0ec',
    inkMuted: '#989790',
    inkFaint: '#676660',
    accent: '#d6b88d',
    accentStrong: '#e6cda6',
    accentInk: '#141311',
    accentWash: 'rgba(214, 184, 141, 0.13)',
    navBg: 'rgba(12, 12, 11, 0.9)',
    overlayStrong: 'rgba(12, 12, 11, 0.72)',
    overlaySoft: 'rgba(12, 12, 11, 0.36)',
    codeBg: '#161614',
    outBg: '#090908',
    scheme: 'dark',
  },
  light: {
    bg: '#f7f7f5',
    bgSoft: '#f2f1ec',
    surface: '#ffffff',
    surface2: '#efeee8',
    surfaceHover: '#e8e7e0',
    border: '#e5e4dc',
    borderStrong: '#d0cec5',
    ink: '#141413',
    inkMuted: '#686762',
    inkFaint: '#96948d',
    accent: '#8c6d43',
    accentStrong: '#705532',
    accentInk: '#faf9f6',
    accentWash: 'rgba(140, 109, 67, 0.11)',
    navBg: 'rgba(247, 247, 245, 0.92)',
    overlayStrong: 'rgba(12, 12, 11, 0.62)',
    overlaySoft: 'rgba(12, 12, 11, 0.28)',
    codeBg: '#f0efe9',
    outBg: '#181816',
    scheme: 'light',
  },
};

function buildBaseCss(t) {
  return `
    :root,
    :root[data-theme="dark"],
    :root[data-theme="light"] {
      color-scheme: ${t.scheme} !important;
      --asc-bg: ${t.bg};
      --asc-surface: ${t.surface};
      --asc-surface-2: ${t.surface2};
      --asc-border: ${t.border};
      --asc-border-strong: ${t.borderStrong};
      --asc-ink: ${t.ink};
      --asc-ink-muted: ${t.inkMuted};
      --asc-ink-faint: ${t.inkFaint};
      --asc-accent: ${t.accent};
      --asc-accent-ink: ${t.accentInk};
      --asc-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --asc-serif: 'Instrument Serif', Georgia, serif;
      --asc-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    html, body {
      background-color: ${t.bg} !important;
      color: ${t.ink} !important;
      -webkit-font-smoothing: antialiased;
    }

    ::selection {
      background: ${t.accentWash} !important;
      color: ${t.ink} !important;
    }

    * {
      scrollbar-color: ${t.borderStrong} transparent;
    }
  `;
}

function buildSpaceCss(spaceId, pathname, theme) {
  const t = THEME_TOKENS[theme] || THEME_TOKENS.dark;
  const isDark = theme === 'dark';

  if (spaceId === 'clsthncs' || pathname.startsWith('/clsthncs')) {
    return `
      :root,
      :root[data-theme="dark"],
      :root[data-theme="light"] {
        --bg: ${t.bg} !important;
        --bg-raised: ${t.surface} !important;
        --bg-sunken: ${t.surface2} !important;
        --border: ${t.border} !important;
        --border-strong: ${t.borderStrong} !important;
        --text: ${t.ink} !important;
        --text-muted: ${t.inkMuted} !important;
        --text-faint: ${t.inkFaint} !important;
        --accent: ${t.accent} !important;
        --accent-soft: ${t.accentWash} !important;
        --accent-border: ${t.accent} !important;
        --sans: var(--asc-sans) !important;
        --serif: var(--asc-serif) !important;
        --mono: var(--asc-mono) !important;
      }
      .site-header {
        background: ${t.navBg} !important;
        border-bottom-color: ${t.border} !important;
      }
      .theme-toggle {
        display: none !important;
      }
      .header-start {
        border-color: ${t.borderStrong} !important;
      }
    `;
  }

  if (spaceId === 'javaketchup' || pathname.startsWith('/javaketchup')) {
    return `
      :root,
      :root[data-theme="dark"],
      :root[data-theme="light"] {
        --paper: ${t.bg} !important;
        --sheet: ${t.surface} !important;
        --rail: ${t.bgSoft} !important;
        --ink: ${t.ink} !important;
        --ink-2: ${t.inkMuted} !important;
        --ink-3: ${t.inkFaint} !important;
        --rule: ${t.border} !important;
        --ketchup: ${t.accent} !important;
        --ketchup-ink: ${t.accentStrong} !important;
        --ketchup-wash: ${t.accentWash} !important;
        --mustard: ${isDark ? '#d8b46a' : '#9a7426'} !important;
        --mustard-ink: ${isDark ? '#e6c989' : '#735617'} !important;
        --mustard-wash: ${isDark ? 'rgba(216, 180, 106, 0.12)' : 'rgba(154, 116, 38, 0.1)'} !important;
        --pickle: ${isDark ? '#88b38a' : '#4a6e4c'} !important;
        --pickle-ink: ${isDark ? '#a4caa6' : '#38573a'} !important;
        --pickle-wash: ${isDark ? 'rgba(136, 179, 138, 0.12)' : 'rgba(74, 110, 76, 0.1)'} !important;
        --code-bg: ${t.codeBg} !important;
        --code-ink: ${t.ink} !important;
        --code-gutter: ${t.inkFaint} !important;
        --out-bg: ${t.outBg} !important;
        --out-ink: #f1f0ec !important;
        --focus: ${t.accent} !important;
        --font-display: var(--asc-serif) !important;
        --font-body: var(--asc-sans) !important;
        --font-mono: var(--asc-mono) !important;
      }
      body {
        font-family: var(--asc-sans) !important;
      }
      button[data-theme-toggle],
      .theme-toggle {
        display: none !important;
      }
    `;
  }

  if (spaceId === 'rums' || pathname.startsWith('/rums')) {
    return `
      :root,
      :root[data-theme="dark"],
      :root[data-theme="light"] {
        --bg: ${t.bg} !important;
        --surface: ${t.surface} !important;
        --surface-2: ${t.surface2} !important;
        --ink: ${t.ink} !important;
        --muted: ${t.inkMuted} !important;
        --line: ${t.border} !important;
        --pad: ${isDark ? '#161614' : '#1d1c1a'} !important;
        --pad-deep: ${isDark ? '#0f0f0e' : '#141413'} !important;
        --pad-cell: ${isDark ? '#22221f' : '#292825'} !important;
        --pad-line: ${isDark ? '#32322d' : '#3a3934'} !important;
        --pad-ink: #f1f0ec !important;
        --pad-muted: #9c9a92 !important;
        --hickory: ${t.accent} !important;
        --on-hickory: ${t.accentInk} !important;
        --brass: ${t.accentStrong} !important;
        --focus: ${t.accent} !important;
        --font-b: var(--asc-sans) !important;
        --font-m: var(--asc-mono) !important;
      }
      .site-head {
        background: ${t.navBg} !important;
        border-bottom-color: ${t.border} !important;
      }
      .mainnav a[aria-current="page"] {
        background: ${t.ink} !important;
        color: ${t.bg} !important;
      }
    `;
  }

  if (spaceId === 'somewhere' || pathname.startsWith('/hik-trip')) {
    const isBucketList = pathname.includes('/bucket-list');
    if (isBucketList) {
      return `
        :root,
        :root[data-theme="dark"],
        :root[data-theme="light"] {
          --paper: ${t.bg} !important;
          --white: ${t.surface} !important;
          --ink: ${t.ink} !important;
          --ink-deep: ${isDark ? '#141413' : '#141413'} !important;
          --muted: ${t.inkMuted} !important;
          --line: ${t.border} !important;
          --lime: ${t.accent} !important;
        }
        body {
          background: ${t.bg} !important;
          color: ${t.ink} !important;
          font-family: var(--asc-sans) !important;
        }
        .site-nav {
          background: ${t.navBg} !important;
          border-bottom: 1px solid ${t.border} !important;
        }
        .brand-dot,
        .little-star,
        .hero-location-icon {
          color: ${t.accent} !important;
        }
        .hero-accent,
        .intro-strip > p {
          font-family: var(--asc-serif) !important;
        }
        .hero-accent {
          color: ${t.accentStrong} !important;
        }
        .button--lime {
          background: ${t.accent} !important;
          color: ${t.accentInk} !important;
        }
        .button--lime:hover {
          background: ${t.accentStrong} !important;
        }
        .button--dark,
        .filter-button.is-active,
        .month-button.is-active,
        .save-button--text,
        .toast {
          background: ${t.ink} !important;
          color: ${t.bg} !important;
          border-color: ${t.ink} !important;
        }
        .shortlist-link {
          border-color: ${t.borderStrong} !important;
          background: ${t.surface} !important;
          color: ${t.ink} !important;
        }
        .shortlist-link:hover {
          background: ${t.surfaceHover} !important;
        }
        .shortlist-count,
        .owner-avatar {
          background: ${t.surface2} !important;
          color: ${t.ink} !important;
        }
        .hero,
        .guide-hero,
        .destination-card,
        .gallery-frame,
        .photo-index-card {
          background: ${t.surface} !important;
        }
        .hero-overlay {
          background: linear-gradient(90deg, rgba(12,12,11,.68) 0%, rgba(12,12,11,.3) 44%, rgba(12,12,11,0) 74%),
                      linear-gradient(0deg, rgba(12,12,11,.7) 0%, transparent 34%) !important;
        }
        .card-shade {
          background: linear-gradient(180deg, rgba(12,12,11,.12), transparent 28%, rgba(12,12,11,.2) 42%, rgba(12,12,11,.84) 100%) !important;
        }
        .guide-hero-shade,
        .gallery-caption {
          background: linear-gradient(0deg, rgba(12,12,11,.86), transparent 78%) !important;
        }
        .hero-location,
        .card-number,
        .save-button,
        .hero-photo-open,
        .photo-view-button,
        .gallery-photo-number {
          background: rgba(12, 12, 11, 0.45) !important;
          border-color: rgba(241, 240, 236, 0.25) !important;
        }
        .hero-location:hover .round-arrow {
          background: ${t.accent} !important;
          color: ${t.accentInk} !important;
          border-color: ${t.accent} !important;
        }
        .feature {
          background: ${isDark ? t.surface : '#141413'} !important;
          border: 1px solid ${t.border} !important;
          color: #f1f0ec !important;
        }
        .season-planner,
        .drawer,
        .shortlist-panel,
        .guide-card,
        .info-card,
        .fact-card,
        .search-input,
        input[type="search"] {
          background: ${t.surface} !important;
          border-color: ${t.border} !important;
          color: ${t.ink} !important;
        }
        .season-calendar,
        .empty-results {
          background: ${t.surface2} !important;
          border-color: ${t.border} !important;
          color: ${t.ink} !important;
        }
        .photo-dialog,
        .photo-stage {
          background: #0c0c0b !important;
          border-color: #252522 !important;
        }
        .site-footer,
        footer {
          border-top-color: ${t.border} !important;
        }
      `;
    }

    // Trail journal (/hik-trip/)
    return `
      :root,
      [data-theme] {
        --color-bg: ${t.bg} !important;
        --color-bg-elevated: ${t.surface} !important;
        --color-bg-light: ${t.surface2} !important;
        --color-text: ${t.ink} !important;
        --color-text-muted: ${t.inkMuted} !important;
        --color-text-dark: ${t.ink} !important;
        --color-primary: ${t.ink} !important;
        --color-secondary: ${t.inkMuted} !important;
        --color-accent: ${t.accent} !important;
        --color-accent-strong: ${t.accentStrong} !important;
        --color-border: ${t.border} !important;
        --color-border-dark: ${t.border} !important;
        --font-body: var(--asc-sans) !important;
        --font-editorial: var(--asc-serif) !important;
      }
      body {
        background: ${t.bg} !important;
        color: ${t.ink} !important;
        font-family: var(--asc-sans) !important;
      }
    `;
  }

  if (spaceId === 'study-os' || pathname.startsWith('/study-os')) {
    return `
      body {
        font-family: var(--asc-sans) !important;
        background-color: ${t.bg} !important;
        color: ${t.ink} !important;
      }
      ${
        isDark
          ? `
        .dark\\:bg-\\[\\#07080b\\],
        .bg-\\[\\#07090f\\],
        .bg-\\[\\#0a0d16\\] {
          background-color: ${t.bg} !important;
        }
        .dark\\:bg-\\[\\#0a0c12\\]\\/95,
        .dark\\:bg-\\[\\#0b0d12\\]\\/90,
        .dark\\:bg-\\[\\#0b101b\\]\\/90,
        .dark\\:bg-\\[\\#0d1017\\],
        .dark\\:bg-\\[\\#0d1017\\]\\/75,
        .dark\\:bg-\\[\\#0d1017\\]\\/85,
        .dark\\:bg-\\[\\#0d1017\\]\\/90,
        .dark\\:bg-\\[\\#0d1017\\]\\/95,
        .dark\\:bg-\\[\\#101218\\]\\/95,
        .bg-\\[\\#0b101d\\],
        .bg-\\[\\#121725\\] {
          background-color: ${t.surface} !important;
        }
        .dark\\:border-slate-800,
        .dark\\:border-slate-800\\/80,
        .dark\\:border-slate-800\\/70,
        .dark\\:border-slate-800\\/60,
        .dark\\:border-white\\/10,
        .dark\\:border-white\\/\\[0\\.08\\],
        .dark\\:border-white\\/\\[0\\.06\\] {
          border-color: ${t.border} !important;
        }
      `
          : `
        .bg-\\[\\#fbfbfd\\],
        .bg-slate-50 {
          background-color: ${t.bg} !important;
        }
        .bg-white,
        .bg-white\\/90,
        .bg-white\\/95 {
          background-color: ${t.surface} !important;
        }
        .border-slate-200,
        .border-slate-200\\/80,
        .border-slate-200\\/70 {
          border-color: ${t.border} !important;
        }
      `
      }
      header, nav, aside {
        border-color: ${t.border} !important;
      }
    `;
  }

  return '';
}

function ensureFonts(doc) {
  if (!doc.head || doc.getElementById(FONTS_ID)) return;
  const link = doc.createElement('link');
  link.id = FONTS_ID;
  link.rel = 'stylesheet';
  link.href = FONTS_HREF;
  doc.head.appendChild(link);
}

function syncRootAttributes(doc, theme) {
  const root = doc.documentElement;
  if (!root) return;
  if (root.dataset.theme !== theme) {
    root.dataset.theme = theme;
  }
  const shouldBeDark = theme === 'dark';
  if (root.classList.contains('dark') !== shouldBeDark) {
    root.classList.toggle('dark', shouldBeDark);
  }
}

const observers = new WeakMap();

export function applyThemeToFrame(iframe, spaceId, theme) {
  let doc;
  try {
    doc = iframe.contentDocument;
    if (!doc || !doc.documentElement) return false;
  } catch (_) {
    // Cross-origin (e.g. local dev server embedding github.io) — gracefully skip
    return false;
  }

  const pathname = iframe.contentWindow?.location?.pathname || '';
  if (
    spaceId === 'calc-final' ||
    spaceId === 'physics-final' ||
    pathname.endsWith('/calc-final.html') ||
    pathname.endsWith('/physics-final.html')
  ) {
    syncRootAttributes(doc, theme);
    return true;
  }

  const tokens = THEME_TOKENS[theme] || THEME_TOKENS.dark;

  ensureFonts(doc);
  syncRootAttributes(doc, theme);

  let styleEl = doc.getElementById(STYLE_ID);
  if (!styleEl) {
    styleEl = doc.createElement('style');
    styleEl.id = STYLE_ID;
    (doc.head || doc.documentElement).appendChild(styleEl);
  }

  styleEl.textContent = `${buildBaseCss(tokens)}\n${buildSpaceCss(spaceId, pathname, theme)}`;

  // Guard against SPA scripts (e.g. StudyOS React) flipping class="dark" after mount
  const prevObs = observers.get(doc);
  if (prevObs) prevObs.disconnect();

  const desiredTheme = theme;
  const obs = new MutationObserver(() => {
    const root = doc.documentElement;
    if (!root) return;
    const isDark = desiredTheme === 'dark';
    if (root.dataset.theme !== desiredTheme || root.classList.contains('dark') !== isDark) {
      syncRootAttributes(doc, desiredTheme);
    }
  });
  obs.observe(doc.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme'],
  });
  observers.set(doc, obs);

  return true;
}
