import {
  DEMO_COMIC_VOLUME_SPECS,
  type ComicBeatTuple,
  type ComicVolumeSpec,
} from './__fixtures__/demoComicsData.ts';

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

const PANEL_LAYOUTS: ReadonlyArray<string> = [
  '<rect x="26" y="74" width="588" height="202" rx="8" fill="#0d1018" stroke="A" stroke-opacity=".55"/>',
  '<rect x="26" y="74" width="286" height="202" rx="8" fill="#0d1018" stroke="A" stroke-opacity=".45"/><rect x="326" y="74" width="288" height="96" rx="8" fill="#131622" stroke="#fff" stroke-opacity=".22"/><rect x="326" y="180" width="288" height="96" rx="8" fill="#131622" stroke="#fff" stroke-opacity=".22"/>',
  '<polygon points="26,74 370,74 316,276 26,276" fill="#0d1018" stroke="A" stroke-width="2"/><polygon points="384,74 614,74 614,276 330,276" fill="#161824" stroke="#fff" stroke-opacity=".28"/>',
  '<rect x="26" y="74" width="188" height="202" rx="6" fill="#0d1018" stroke="#fff" stroke-opacity=".22"/><rect x="226" y="74" width="188" height="202" rx="6" fill="#141826" stroke="A" stroke-opacity=".55"/><rect x="426" y="74" width="188" height="202" rx="6" fill="#0d1018" stroke="#fff" stroke-opacity=".22"/>',
  '<rect x="26" y="74" width="588" height="92" rx="6" fill="#111521" stroke="#fff" stroke-opacity=".2"/><rect x="26" y="176" width="286" height="100" rx="6" fill="#0d1018" stroke="A" stroke-opacity=".45"/><rect x="326" y="176" width="288" height="100" rx="6" fill="#141724" stroke="#fff" stroke-opacity=".24"/>',
];

function buildComicPageSvg(
  spec: ComicVolumeSpec,
  beat: ComicBeatTuple,
  pageIdx: number,
  total: number,
): string {
  const [act, heading, dialogue, sfx] = beat;
  const pageLabel = `${String(pageIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const panels = PANEL_LAYOUTS[pageIdx % PANEL_LAYOUTS.length]!.replaceAll('A', spec.accent);
  const motif = pageIdx % 2 === 1
    ? `<g stroke="${spec.accent}" stroke-opacity=".22" stroke-width="2"><line x1="40" y1="88" x2="290" y2="140"/><line x1="600" y1="92" x2="360" y2="155"/><line x1="600" y1="248" x2="410" y2="205"/></g>`
    : `<circle cx="${160 + (pageIdx * 47) % 340}" cy="168" r="64" fill="${spec.accent}" fill-opacity=".14"/>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b0c10"/><stop offset="100%" stop-color="${spec.bg}"/></linearGradient></defs>` +
    `<rect width="640" height="420" rx="14" fill="url(#g)"/>` +
    `<rect x="14" y="14" width="612" height="392" rx="10" fill="none" stroke="${spec.accent}" stroke-opacity=".55" stroke-width="2"/>` +
    `<rect x="26" y="28" width="220" height="28" rx="6" fill="${spec.accent}"/>` +
    `<text x="38" y="47" font-family="system-ui,sans-serif" font-size="13" font-weight="900" fill="#0b0c10">${spec.badge} · ${act}</text>` +
    `<text x="546" y="47" font-family="ui-monospace,monospace" font-size="14" font-weight="700" fill="#f5f7fa">${pageLabel}</text>` +
    `${panels}${motif}` +
    `<text x="44" y="148" font-family="system-ui,sans-serif" font-size="27" font-weight="900" fill="#f5f7fa">${heading}</text>` +
    `<text x="44" y="182" font-family="system-ui,sans-serif" font-size="14" font-weight="700" fill="${spec.accent}">${sfx}</text>` +
    `<rect x="26" y="290" width="588" height="100" rx="10" fill="#0b0c10" fill-opacity=".9" stroke="${spec.accent}" stroke-opacity=".45"/>` +
    `<text x="44" y="330" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#f5f7fa">${dialogue}</text>` +
    `<text x="44" y="366" font-family="system-ui,sans-serif" font-size="13" fill="#9ca3af">${spec.readingDirection === 'rtl' ? 'RTL Manga: ← Next · → Prev · ↑ Toolbar' : 'LTR Comic: → Next · ← Prev · ↑ Toolbar'}</text>` +
    `</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildVolume(spec: ComicVolumeSpec, targetPages: number): OpenComicVolume {
  const pages: OpenComicPage[] = Array.from({ length: targetPages }, (_, idx) => {
    const base = spec.beats[idx % spec.beats.length]!;
    const part = idx >= spec.beats.length ? ` (Pt. ${Math.floor(idx / spec.beats.length) + 1})` : '';
    const beat: ComicBeatTuple = [base[0], `${base[1]}${part}`, base[2], base[3]];

    return Object.freeze({
      index: idx,
      chapterTitle: `${base[0]} · Page ${idx + 1} — ${beat[1]}`,
      imageUrl: buildComicPageSvg(spec, beat, idx, targetPages),
      text: `${beat[1]} — ${beat[2]}`,
    });
  });

  return Object.freeze({
    id: spec.id,
    title: spec.title,
    kind: spec.kind,
    readingDirection: spec.readingDirection,
    format: 'cbz',
    summary: spec.summary,
    pages: Object.freeze(pages),
  });
}

/** Open-source illustrated Manga (RTL) and Action/Sci-Fi/Noir Comic (LTR) library (6 full volumes · 132 pages). */
export const OPEN_COMICS_AND_MANGA_LIBRARY: ReadonlyArray<OpenComicVolume> = Object.freeze(
  DEMO_COMIC_VOLUME_SPECS.map(([spec, pageCount]) => buildVolume(spec, pageCount)),
);
