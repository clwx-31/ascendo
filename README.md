# ascendo

A minimalist personal hub uniting your projects into one quiet, extensible workspace.

## Included Spaces

- **Study**
  - **StudyOS** — Unified school hub containing StudyOS (AP Calc AB & IB Physics SL), AP Calc 2h Final, IB Physics 3d Final, AP CSA Units 1–3 walkthrough, Philosophy Final review guide, and IB SL Business Management (Units 3.1–3.3) Break-Even guide
- **Body**
  - **CLSTHNCS** — Beginner calisthenics guide, program, exercises, and goals
- **Music**
  - **Rums** — 40 PAS drum rudiments, metronome, practice sessions, and fills/grooves
  - **Listen** — Personal music listening queue organized by date added and genre
- **Travel**
  - **Somewhere** — Travel bucket list, photography, and hiking trail journal

## Features

- **Unified live workspace**: Every project opens inside the shell with keep-alive iframe caching so switching between spaces preserves your state, plus an external pop-out (`↗`) anytime.
- **Quick sub-route switching**: Jump directly into sub-pages (e.g., *Catch-Up Quest*, *Program*, *Metronome*, *Trail Journal*) from the index, top bar, or command palette.
- **Keyboard-first navigation**: `1`–`5` open spaces, `0` returns to the index, `F` toggles focus mode, and `⌘K` (or `/`) opens the command palette.
- **Light & dark mode**: Follows system preference with an instant manual toggle.
- **Built to grow**: Add temporary spaces straight from the UI (`+ Add space`), or commit permanent ones in `assets/spaces.js`.

## Adding More Spaces

Edit `assets/spaces.js` and add a new entry to `DEFAULT_SPACES` (and optionally a new category in `DOMAINS`):

```js
{
  id: 'reading',
  domain: 'study',
  name: 'Reading Log',
  shortName: 'Reading',
  description: 'Books, notes, and highlights.',
  url: 'https://example.com',
  routes: [
    { label: 'Home', url: 'https://example.com' },
  ],
}
```

## Preview & Deploy

Preview locally with any static server:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Because the site has zero build step and zero dependencies, you can push directly to GitHub Pages as-is.
