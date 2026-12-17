/** Scene motif descriptors used to generate offline-safe 16:9 cinema key-art data URIs. */
export type CinemaArtworkScene =
  | 'sintel'
  | 'fleischer'
  | 'synthwave'
  | 'boxing'
  | 'sparring'
  | 'grappling'
  | 'cyberpunk'
  | 'space'
  | 'clockwork'
  | 'forest'
  | 'optics'
  | 'live';

type SceneTuple = readonly [top: string, mid: string, glow: string, shapes: string];

const SCENES: Readonly<Record<CinemaArtworkScene, SceneTuple>> = Object.freeze({
  sintel: ['#0b0d14', '#1c1824', '#e05a2b', '<polygon points="0,360 150,185 280,275 430,130 640,210 640,360" fill="#12141e"/><circle cx="478" cy="132" r="46" fill="none" stroke="#fb923c" stroke-opacity=".22" stroke-width="1.5"/>'],
  fleischer: ['#0d1018', '#1b2232', '#eab308', '<rect x="52" y="150" width="60" height="210" fill="#111521"/><rect x="466" y="120" width="68" height="240" fill="#0f131f"/><polygon points="270,360 365,75 395,75 315,360" fill="#090b12"/>'],
  synthwave: ['#0d0b14', '#1e162c', '#e50914', '<circle cx="436" cy="158" r="76" fill="#e50914" opacity=".22"/><path d="M0,240Q160,185 320,232T640,210V360H0Z" fill="#0b0c12"/>'],
  boxing: ['#0b0c0f', '#1c1917', '#d97706', '<polygon points="340,0 410,0 530,360 220,360" fill="#f59e0b" opacity=".08"/><path d="M0,215H640M0,255H640M0,295H640" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>'],
  sparring: ['#0c0d12', '#1f181b', '#dc2626', '<polygon points="390,0 450,0 590,360 290,360" fill="#ef4444" opacity=".08"/><path d="M0,230L640,215M0,268L640,256" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>'],
  grappling: ['#0a0e14', '#152232', '#38bdf8', '<ellipse cx="410" cy="308" rx="220" ry="52" fill="none" stroke="#38bdf8" stroke-opacity=".22" stroke-width="2"/><ellipse cx="410" cy="308" rx="110" ry="26" fill="none" stroke="#fff" stroke-opacity=".14"/>'],
  cyberpunk: ['#090c14', '#131d2e', '#06b6d4', '<rect x="370" y="70" width="52" height="290" fill="#0d1320"/><rect x="436" y="42" width="66" height="318" fill="#0a101b"/><rect x="516" y="88" width="68" height="272" fill="#101828"/><path d="M454,62V240" stroke="#22d3ee" stroke-opacity=".35" stroke-width="2"/>'],
  space: ['#07090f', '#101829', '#60a5fa', '<circle cx="468" cy="148" r="86" fill="#111a2e" stroke="#60a5fa" stroke-opacity=".24"/><ellipse cx="468" cy="148" rx="158" ry="28" transform="rotate(-14 468 148)" fill="none" stroke="#93c5fd" stroke-opacity=".22"/>'],
  clockwork: ['#0c0d12', '#1d1c24', '#a78bfa', '<circle cx="458" cy="172" r="94" fill="none" stroke="#c4b5fd" stroke-opacity=".16" stroke-width="14" stroke-dasharray="18 14"/><circle cx="458" cy="172" r="50" fill="none" stroke="#fff" stroke-opacity=".14"/>'],
  forest: ['#0a0f0e', '#15241f', '#34d399', '<path d="M0,360L120,200 240,280 380,170 520,260 640,185V360Z" fill="#0d1714"/>'],
  optics: ['#080a10', '#151c2c', '#f59e0b', '<circle cx="426" cy="162" r="24" fill="#fbbf24" opacity=".4"/><ellipse cx="426" cy="162" rx="150" ry="56" transform="rotate(-18 426 162)" fill="none" stroke="#fbbf24" stroke-opacity=".2"/>'],
  live: ['#0c0b10', '#1e1318', '#e50914', '<circle cx="468" cy="142" r="32" fill="none" stroke="#e50914" stroke-opacity=".45" stroke-width="2"/><circle cx="468" cy="142" r="76" fill="none" stroke="#e50914" stroke-opacity=".24"/><path d="M468,142V360" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>'],
});

/** Builds an offline-safe, zero-404 16:9 cinema poster SVG data URI for built-in catalog items. */
export function buildCinemaArtworkDataUri(scene: CinemaArtworkScene): string {
  const [top, mid, glow, shapes] = SCENES[scene];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${top}"/><stop offset="100%" stop-color="${mid}"/></linearGradient>` +
    `<radialGradient id="g" cx="72%" cy="34%" r="54%"><stop offset="0%" stop-color="${glow}" stop-opacity=".42"/><stop offset="100%" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="640" height="360" fill="url(#b)"/><rect width="640" height="360" fill="url(#g)"/>${shapes}</svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
