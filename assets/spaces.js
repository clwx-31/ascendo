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
    id: 'calc-final',
    domain: 'study',
    group: 'school',
    temporary: true,
    name: 'AP Calc Final (2h)',
    shortName: 'Calc Final',
    description: 'Temporary 2-hour AP Calculus AB Semester 1 crash course: Units 1–5 + 18 highest-probability questions.',
    url: 'calc-final.html',
    routes: [
      { label: 'Roadmap', url: 'calc-final.html#roadmap' },
      { label: 'Cheat Sheet', url: 'calc-final.html#cheatsheet' },
    ],
  },
  {
    id: 'physics-final',
    domain: 'study',
    group: 'school',
    temporary: true,
    name: 'IB Physics Final (3d)',
    shortName: 'Physics Final',
    description: 'Temporary 3-day IB Physics SL final guide (Mon–Wed for Thu exam): all mechanics, gravitation, and 24 worked LaTeX problems.',
    url: 'physics-final.html',
    routes: [
      { label: '3-Day Plan', url: 'physics-final.html#plan' },
      { label: 'Data Sheet', url: 'physics-final.html#cheatsheet' },
    ],
  },
  {
    id: 'study-os',
    domain: 'study',
    name: 'StudyOS',
    shortName: 'StudyOS',
    description: 'AP Calculus AB & IB Physics SL study operating system.',
    url: 'https://clwx-31.github.io/study-os/#',
    routes: [
      { label: 'Dashboard', url: 'https://clwx-31.github.io/study-os/#' },
    ],
  },
  {
    id: 'javaketchup',
    domain: 'study',
    name: 'Java Ketchup',
    shortName: 'Java Ketchup',
    description: 'AP Computer Science A speedrun, 22 traps, FRQ templates, and Catch-Up Quest.',
    url: 'https://clwx-31.github.io/javaketchup/speedrun.html',
    routes: [
      { label: 'Speedrun', url: 'https://clwx-31.github.io/javaketchup/speedrun.html' },
      { label: 'Catch-Up Quest', url: 'https://clwx-31.github.io/javaketchup/quest.html#/welcome' },
      { label: 'Full Guide', url: 'https://clwx-31.github.io/javaketchup/' },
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
