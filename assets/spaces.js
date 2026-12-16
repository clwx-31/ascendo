/**
 * Ascendo — Life Spaces Registry
 *
 * Add new domains or projects here to expand your site.
 * Every space opens cleanly inside the unified workspace and also supports
 * opening in a standalone tab.
 */

export const SITE_CONFIG = {
  name: 'ascendo',
  tagline: 'Everything, in one quiet place.',
  subtitle: 'Study, training, craft, and the places still ahead.',
};

export const GROUPS = [
  { id: 'school', label: 'School' },
  { id: 'personal', label: 'Personal' },
];

export const DOMAINS = [
  {
    id: 'study',
    group: 'school',
    index: '01',
    label: 'Study',
    accent: '#4a6fa5',
  },
  {
    id: 'body',
    group: 'personal',
    index: '02',
    label: 'Body',
    accent: '#5a7a5c',
  },
  {
    id: 'music',
    group: 'personal',
    index: '03',
    label: 'Music',
    accent: '#b36a3c',
  },
  {
    id: 'travel',
    group: 'personal',
    index: '04',
    label: 'Travel',
    accent: '#3f7a7c',
  },
];

export const DEFAULT_SPACES = [
  {
    id: 'study-os',
    domain: 'study',
    group: 'school',
    hideTopRoutes: true,
    name: 'StudyOS',
    shortName: 'StudyOS',
    description: 'All school study tools in one place: StudyOS (AP Calc AB & IB Physics SL), AP Calc 2h Final, IB Physics 3d Final, AP CSA Walkthrough, Philosophy Final, and IB Business (Units 3.1–3.3).',
    url: 'study.html?v=20261215b#main',
    routes: [
      { label: 'StudyOS', url: 'study.html?v=20261215b#main' },
      { label: 'AP Calc (2h)', url: 'study.html?v=20261215b#calc' },
      { label: 'IB Physics (3d)', url: 'study.html?v=20261215b#physics' },
      { label: 'AP CSA (U1–3)', url: 'study.html?v=20261215b#csa' },
      { label: 'Philosophy (Final)', url: 'study.html?v=20261215b#phil' },
      { label: 'IB Business (U3.1–3)', url: 'study.html?v=20261215b#business' },
    ],
  },
  {
    id: 'clsthncs',
    domain: 'body',
    name: 'CLSTHNCS',
    shortName: 'CLSTHNCS',
    description: 'No-equipment calisthenics guide, 3-day program, exercises, and recovery.',
    url: 'https://clwx-31.github.io/clsthncs/',
    routes: [
      { label: 'Start', url: 'https://clwx-31.github.io/clsthncs/' },
      { label: 'Program', url: 'https://clwx-31.github.io/clsthncs/program.html' },
      { label: 'Exercises', url: 'https://clwx-31.github.io/clsthncs/exercises.html' },
      { label: 'Goals', url: 'https://clwx-31.github.io/clsthncs/goals.html' },
    ],
  },
  {
    id: 'rums',
    domain: 'music',
    name: 'Rums',
    shortName: 'Rums',
    description: 'All 40 PAS drum rudiments with animated practice pad, notation, and metronome.',
    url: 'https://clwx-31.github.io/rums/#/rudiments',
    routes: [
      { label: 'Rudiments', url: 'https://clwx-31.github.io/rums/#/rudiments' },
      { label: 'Metronome', url: 'https://clwx-31.github.io/rums/#/metronome' },
      { label: 'Practice', url: 'https://clwx-31.github.io/rums/#/practice' },
      { label: 'Fills & Grooves', url: 'https://clwx-31.github.io/rums/#/pieces' },
    ],
  },
  {
    id: 'listen',
    domain: 'music',
    hideTopRoutes: true,
    name: 'Listen',
    shortName: 'Listen',
    description: 'Personal music listening queue organized by date added and genre.',
    url: 'listen.html#date',
    routes: [
      { label: 'Date Added', url: 'listen.html#date' },
      { label: 'Genre', url: 'listen.html#genre' },
    ],
  },
  {
    id: 'somewhere',
    domain: 'travel',
    name: 'Somewhere',
    shortName: 'Somewhere',
    description: 'Personal travel bucket list, photography, and hiking trail journal.',
    url: 'https://clwx-31.github.io/hik-trip/bucket-list/',
    routes: [
      { label: 'Bucket List', url: 'https://clwx-31.github.io/hik-trip/bucket-list/' },
      { label: 'Trail Journal', url: 'https://clwx-31.github.io/hik-trip/' },
      { label: 'Photos', url: 'https://clwx-31.github.io/hik-trip/bucket-list/photos.html' },
    ],
  },
];
