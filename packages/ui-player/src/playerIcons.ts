/** Monochrome 1.75px-stroke SVG data-URIs used as CSS masks on cinema player icon controls. */
function svgMask(paths: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Encoded monochrome SVG CSS mask URIs for `SbcVideoPlayer` transport and HUD icon controls. */
export const PLAYER_ICON_MASKS = Object.freeze({
  play: svgMask('<polygon points="6,4 20,12 6,20" fill="#fff"/>'),
  pause: svgMask('<rect x="6" y="4" width="4" height="16" rx="1" fill="#fff"/><rect x="14" y="4" width="4" height="16" rx="1" fill="#fff"/>'),
  back10: svgMask('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M9.5 15v-5l-1.5 1"/><circle cx="14.5" cy="12.5" r="2.2"/>'),
  fwd10: svgMask('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M9.5 15v-5l-1.5 1"/><circle cx="14.5" cy="12.5" r="2.2"/>'),
  volOn: svgMask('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#fff"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/>'),
  volMute: svgMask('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#fff"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>'),
  pip: svgMask('<rect x="2" y="4" width="20" height="16" rx="2"/><rect x="11" y="11" width="8" height="6" rx="1" fill="#fff"/>'),
  fsEnter: svgMask('<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  fsExit: svgMask('<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  link: svgMask('<path d="M10 13a5 5 0 0 0 7.5 0l2-2a5 5 0 0 0-7-7l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.5 0l-2 2a5 5 0 0 0 7 7l1.1-1.1"/>'),
  stats: svgMask('<polyline points="4 18 9 11 13 15 20 6"/><line x1="3" y1="21" x2="21" y2="21"/>'),
  download: svgMask('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
});
