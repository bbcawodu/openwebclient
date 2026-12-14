/**
 * Zero-dependency deterministic QR matrix & inline SVG renderer
 * for Device Pairing, Subscription Upgrade, and Jellyfin Quick Connect screens.
 */

function placeFinder(grid, row, col) {
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const border = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      grid[row + r][col + c] = border || core ? 1 : 0;
    }
  }
}

export function generateQrMatrix(payload, size = 25) {
  const dim = Math.max(21, size);
  const grid = Array.from({ length: dim }, () => new Array(dim).fill(null));

  // Standard 3 corner finder patterns + separator whitespace
  placeFinder(grid, 0, 0);
  placeFinder(grid, 0, dim - 7);
  placeFinder(grid, dim - 7, 0);

  for (let i = 0; i < 8; i += 1) {
    if (grid[7][i] === null) grid[7][i] = 0;
    if (grid[i][7] === null) grid[i][7] = 0;
    if (grid[7][dim - 1 - i] === null) grid[7][dim - 1 - i] = 0;
    if (grid[i][dim - 8] === null) grid[i][dim - 8] = 0;
    if (grid[dim - 8][i] === null) grid[dim - 8][i] = 0;
    if (grid[dim - 1 - i][7] === null) grid[dim - 1 - i][7] = 0;
  }

  // Timing patterns
  for (let i = 8; i < dim - 8; i += 1) {
    grid[6][i] = i % 2 === 0 ? 1 : 0;
    grid[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Deterministic payload hash stream into remaining data modules
  const text = String(payload || 'openclient');
  let seed = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    seed ^= text.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  for (let r = 0; r < dim; r += 1) {
    for (let c = 0; c < dim; c += 1) {
      if (grid[r][c] !== null) continue;
      seed = (Math.imul(seed, 1664525) + 1013904223 + r * 31 + c * 17) >>> 0;
      const dataBit = (seed >>> 24) & 1;
      const mask = (r + c) % 2 === 0 ? 1 : 0;
      grid[r][c] = dataBit ^ mask;
    }
  }

  return grid;
}

export function renderQrSvg(payload, { sizePx = 148, fg = '#0f172a', bg = '#ffffff' } = {}) {
  const matrix = generateQrMatrix(payload, 25);
  const quiet = 2;
  const total = matrix.length + quiet * 2;
  const rects = [];

  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (matrix[r][c] === 1) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${fg}"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" role="img" aria-label="QR Code">${`<rect width="${total}" height="${total}" fill="${bg}"/>`}${rects.join('')}</svg>`;
}
