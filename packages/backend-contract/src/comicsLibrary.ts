/** Single illustrated or text comic/manga page compatible with `<sbc-book-reader>`. */
export interface OpenComicPage {
  readonly index: number;
  readonly chapterTitle: string;
  readonly imageUrl: string;
  readonly text: string;
}

/** Public-domain / open-source Comic or Manga issue entry rendered inside `<sbc-book-reader>`. */
export interface OpenComicVolume {
  readonly id: string;
  readonly title: string;
  readonly kind: 'MANGA' | 'COMIC';
  readonly readingDirection: 'rtl' | 'ltr';
  readonly format: 'cbz';
  readonly summary: string;
  readonly pages: ReadonlyArray<OpenComicPage>;
}

function buildPanelDataUri(
  accent: string,
  secondary: string,
  badge: string,
  heading: string,
  caption: string,
  pageNum: string,
): string {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">',
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#120926"/><stop offset="60%" stop-color="${secondary}"/><stop offset="100%" stop-color="#090414"/></linearGradient></defs>`,
    '<rect width="640" height="420" rx="18" fill="url(#bg)"/>',
    `<rect x="18" y="18" width="604" height="384" rx="12" fill="none" stroke="${accent}" stroke-width="3"/>`,
    '<line x1="320" y1="18" x2="320" y2="250" stroke="#ffd447" stroke-opacity="0.35" stroke-width="2"/>',
    '<line x1="18" y1="250" x2="622" y2="250" stroke="#ffd447" stroke-opacity="0.35" stroke-width="2"/>',
    `<rect x="34" y="34" width="175" height="30" rx="8" fill="${accent}"/>`,
    `<text x="48" y="54" font-family="system-ui,sans-serif" font-size="14" font-weight="900" fill="#160926">${badge}</text>`,
    `<text x="540" y="54" font-family="ui-monospace,monospace" font-size="14" font-weight="700" fill="#fff9ec">${pageNum}</text>`,
    `<text x="40" y="148" font-family="system-ui,sans-serif" font-size="30" font-weight="900" fill="#fff9ec">${heading}</text>`,
    '<text x="40" y="188" font-family="system-ui,sans-serif" font-size="16" font-weight="600" fill="#f3d9ff">OPEN-SOURCE ILLUSTRATED PANEL</text>',
    `<rect x="36" y="276" width="568" height="104" rx="10" fill="#090414" fill-opacity="0.82" stroke="${accent}" stroke-opacity="0.5"/>`,
    `<text x="54" y="318" font-family="system-ui,sans-serif" font-size="17" font-weight="700" fill="#ffd447">${caption}</text>`,
    '<text x="54" y="352" font-family="system-ui,sans-serif" font-size="14" fill="#c5a8e6">Use Prev/Next or LRUD arrows to turn pages inside SbcBookReader.</text>',
    '</svg>',
  ].join('');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Open-source illustrated Manga (RTL) and Golden Age Action Comic (LTR) demo library. */
export const OPEN_COMICS_AND_MANGA_LIBRARY: ReadonlyArray<OpenComicVolume> = Object.freeze([
  {
    id: 'manga-iron-dojo',
    title: 'Iron Fist Dojo — Ch. 1: Awakening of the Golden Spirit (Manga)',
    kind: 'MANGA',
    readingDirection: 'rtl',
    format: 'cbz',
    summary: 'Open-source shonen martial arts manga chapter formatted for right-to-left (RTL) reading.',
    pages: [
      {
        index: 0,
        chapterTitle: 'Ch. 1 · Cover (RTL Manga)',
        imageUrl: buildPanelDataUri('#ffd447', '#351159', 'OPEN MANGA · RTL', 'IRON FIST DOJO #1', 'Act I: Before dawn, the mountain arena echoes with spirit energy.', '01 / 04'),
        text: 'Chapter 1 Cover — Iron Fist Dojo (Open Shonen Manga, Right-to-Left edition).',
      },
      {
        index: 1,
        chapterTitle: 'Ch. 1 · The Tournament Bell',
        imageUrl: buildPanelDataUri('#ff2a85', '#2a0f4d', 'SHONEN BATTLE', 'THE RING AWAKENS', '"Step forward! Only those who master focus survive the third round."', '02 / 04'),
        text: 'Panel 2 — Two martial artists square off under floodlights as the gong rings.',
      },
      {
        index: 2,
        chapterTitle: 'Ch. 1 · Counter-Strike Technique',
        imageUrl: buildPanelDataUri('#00e5ff', '#1b1145', 'COUNTER COMBO', 'SLIP & GOLDEN HOOK', 'A razor-thin bob under the jab opens the path for a rising golden counter!', '03 / 04'),
        text: 'Panel 3 — Kinetic speed-lines frame a decisive counter-hook.',
      },
      {
        index: 3,
        chapterTitle: 'Ch. 1 · To Be Continued',
        imageUrl: buildPanelDataUri('#ffd447', '#3d1053', 'NEXT CHAPTER', 'FINALS AWAIT', 'Next Issue: The Underground Grappling Champion enters the bracket.', '04 / 04'),
        text: 'End of Chapter 1 — Switch volumes above to compare LTR Golden Age Comics.',
      },
    ],
  },
  {
    id: 'comic-golden-guardian',
    title: 'Golden Age Action Comics #1 — The Sky Sentinel (Public Domain Style)',
    kind: 'COMIC',
    readingDirection: 'ltr',
    format: 'cbz',
    summary: 'Classic Golden Age superhero & ringside adventure issue formatted for left-to-right (LTR) comic reading.',
    pages: [
      {
        index: 0,
        chapterTitle: 'Issue #1 · Cover (LTR Comic)',
        imageUrl: buildPanelDataUri('#00e5ff', '#162454', 'GOLDEN AGE COMIC', 'THE SKY SENTINEL #1', 'Thrilling 1941-inspired superhero & detective adventure in vibrant color!', '01 / 04'),
        text: 'Issue #1 Cover — Classic Left-to-Right comic layout.',
      },
      {
        index: 1,
        chapterTitle: 'Issue #1 · Midnight Docklands',
        imageUrl: buildPanelDataUri('#ffd447', '#26184a', 'METRO CITY · 1941', 'SIGNAL IN THE FOG', 'Searchlights cut across the harbor as the mechanical dreadnought surfaces.', '02 / 04'),
        text: 'Page 2 — The Sky Sentinel intercepts the rogue automaton above the pier.',
      },
      {
        index: 2,
        chapterTitle: 'Issue #1 · Clash Above the Skyline',
        imageUrl: buildPanelDataUri('#ff2a85', '#3b1046', 'ACTION SPREAD', 'TITAN IMPACT!', 'With one thunderous uppercut, the turbine core shatters in mid-air!', '03 / 04'),
        text: 'Page 3 — Classic halftone impact burst inspired by 1940s Fleischer animation.',
      },
      {
        index: 3,
        chapterTitle: 'Issue #1 · Dawn Over the Harbor',
        imageUrl: buildPanelDataUri('#00e5ff', '#13284c', 'EPILOGUE', 'CITY SAVED', 'Public-domain inspired anthology issue — ready for CBZ/EPUB archive loading.', '04 / 04'),
        text: 'Page 4 — End of Issue #1.',
      },
    ],
  },
  {
    id: 'manga-ringside-legend',
    title: 'Ringside Legend — Vol. 1: Heavyweight Footwork (Boxing Manga)',
    kind: 'MANGA',
    readingDirection: 'rtl',
    format: 'cbz',
    summary: 'Open-source boxing manga breaking down jab cadence, peek-a-boo head movement, and liver-shot setups.',
    pages: [
      {
        index: 0,
        chapterTitle: 'Vol. 1 · Bell to Bell',
        imageUrl: buildPanelDataUri('#ff2a85', '#2a0d38', 'BOXING MANGA · RTL', 'RINGSIDE LEGEND', 'Round 1: Measure distance with the double jab and control the center ring.', '01 / 03'),
        text: 'Volume 1 Cover — Ringside Legend Boxing Manga.',
      },
      {
        index: 1,
        chapterTitle: 'Vol. 1 · Inside the Pocket',
        imageUrl: buildPanelDataUri('#ffd447', '#2d1444', 'BODY SHOT', 'PIVOT & HOOK', 'Step off the centerline, roll the right cross, and rip the left hook downstairs.', '02 / 03'),
        text: 'Page 2 — Footwork diagram and inside pocket counter sequence.',
      },
      {
        index: 2,
        chapterTitle: 'Vol. 1 · Championship Round',
        imageUrl: buildPanelDataUri('#00e5ff', '#181345', 'ROUND 12', 'FINAL BELL', 'Pair this manga with the Joe Louis Boxing Archive in Video Player!', '03 / 03'),
        text: 'Page 3 — End of Volume 1.',
      },
    ],
  },
]);
