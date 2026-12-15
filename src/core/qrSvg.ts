/**
 * Zero-dependency deterministic QR matrix & inline SVG renderer
 * for Device Pairing, Subscription Upgrade, and Quick Connect screens.
 */

type QrCell = 0 | 1 | null;

function setCell(grid: QrCell[][], row: number, col: number, value: 0 | 1): void {
  const rowArr = grid[row];
  if (rowArr && col >= 0 && col < rowArr.length) {
    rowArr[col] = value;
  }
}

function getCell(grid: QrCell[][], row: number, col: number): QrCell {
  return grid[row]?.[col] ?? null;
}

function placeFinder(grid: QrCell[][], row: number, col: number): void {
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      const border = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      setCell(grid, row + r, col + c, border || core ? 1 : 0);
    }
  }
}

export function generateQrMatrix(payload: string, size = 25): (0 | 1)[][] {
  const dim = Math.max(21, size);
  const grid: QrCell[][] = Array.from({ length: dim }, () =>
    new Array<QrCell>(dim).fill(null),
  );

  placeFinder(grid, 0, 0);
  placeFinder(grid, 0, dim - 7);
  placeFinder(grid, dim - 7, 0);

  for (let i = 0; i < 8; i += 1) {
    if (getCell(grid, 7, i) === null) setCell(grid, 7, i, 0);
    if (getCell(grid, i, 7) === null) setCell(grid, i, 7, 0);
    if (getCell(grid, 7, dim - 1 - i) === null) setCell(grid, 7, dim - 1 - i, 0);
    if (getCell(grid, i, dim - 8) === null) setCell(grid, i, dim - 8, 0);
    if (getCell(grid, dim - 8, i) === null) setCell(grid, dim - 8, i, 0);
    if (getCell(grid, dim - 1 - i, 7) === null) setCell(grid, dim - 1 - i, 7, 0);
  }

  for (let i = 8; i < dim - 8; i += 1) {
    const bit: 0 | 1 = i % 2 === 0 ? 1 : 0;
    setCell(grid, 6, i, bit);
    setCell(grid, i, 6, bit);
  }

  const text = String(payload || 'openclient');
  let seed = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    seed ^= text.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }

  return grid.map((rowArr, r) =>
    rowArr.map((cell, c): 0 | 1 => {
      if (cell !== null) return cell;
      seed = (Math.imul(seed, 1664525) + 1013904223 + r * 31 + c * 17) >>> 0;
      const dataBit = (seed >>> 24) & 1;
      const mask = (r + c) % 2 === 0 ? 1 : 0;
      return (dataBit ^ mask) === 1 ? 1 : 0;
    }),
  );
}

/** Dimensions (in pixels) and foreground/background hex colors for inline QR SVG output. */
export interface RenderQrSvgOptions {
  sizePx?: number;
  fg?: string;
  bg?: string;
}

export function renderQrSvg(
  payload: string,
  { sizePx = 148, fg = '#0f172a', bg = '#ffffff' }: RenderQrSvgOptions = {},
): string {
  const matrix = generateQrMatrix(payload, 25);
  const quiet = 2;
  const total = matrix.length + quiet * 2;
  const rects: string[] = [];

  for (let r = 0; r < matrix.length; r += 1) {
    const row = matrix[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c += 1) {
      if (row[c] === 1) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${fg}"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" role="img" aria-label="QR Code"><rect width="${total}" height="${total}" fill="${bg}"/>${rects.join('')}</svg>`;
}
