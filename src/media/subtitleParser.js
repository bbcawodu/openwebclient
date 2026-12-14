/**
 * Pure plain-JavaScript subtitle parser supporting WebVTT, SRT, and ASS/SSA
 * (production OTT + Jellyfin multi-format subtitle parity) with XSS-safe cue
 * sanitization and live time-window lookup.
 */

function parseTimestampSec(raw) {
  const clean = String(raw || '').trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return NaN;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return NaN;
}

function sanitizeCueText(raw) {
  return String(raw || '')
    .replace(/\{\\[^}]*\}/g, '') // Strip ASS/SSA override tags like {\pos(x,y)} or {\i1}
    .replace(/\\N/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/<[^>]+>/g, '') // Strip inline HTML/VTT tags for safe textContent rendering
    .trim();
}

function parseVttOrSrt(text) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;

    let timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const timeLine = lines[timeLineIdx];
    const [rawStart, rawEndWithSettings] = timeLine.split('-->');
    if (!rawStart || !rawEndWithSettings) continue;

    const rawEnd = rawEndWithSettings.trim().split(/\s+/)[0];
    const startSec = parseTimestampSec(rawStart);
    const endSec = parseTimestampSec(rawEnd);
    if (Number.isNaN(startSec) || Number.isNaN(endSec) || endSec <= startSec) continue;

    const cueText = sanitizeCueText(lines.slice(timeLineIdx + 1).join('\n'));
    if (!cueText) continue;

    cues.push({
      id: timeLineIdx > 0 ? lines[0] : `cue-${cues.length + 1}`,
      startSec,
      endSec,
      text: cueText,
    });
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

function parseAss(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const cues = [];
  let inEvents = false;
  let formatFields = ['Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text'];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('[')) {
      inEvents = line.toLowerCase() === '[events]';
      continue;
    }
    if (!inEvents) continue;

    if (line.startsWith('Format:')) {
      formatFields = line.slice('Format:'.length).split(',').map((f) => f.trim());
      continue;
    }
    if (!line.startsWith('Dialogue:')) continue;

    const payload = line.slice('Dialogue:'.length).trim();
    const parts = [];
    let remaining = payload;
    for (let i = 0; i < formatFields.length - 1; i += 1) {
      const comma = remaining.indexOf(',');
      if (comma === -1) break;
      parts.push(remaining.slice(0, comma).trim());
      remaining = remaining.slice(comma + 1);
    }
    parts.push(remaining.trim());

    const startIdx = formatFields.indexOf('Start');
    const endIdx = formatFields.indexOf('End');
    const textIdx = formatFields.indexOf('Text');
    const startSec = parseTimestampSec(parts[startIdx]);
    const endSec = parseTimestampSec(parts[endIdx]);
    const cueText = sanitizeCueText(parts[textIdx]);

    if (!Number.isNaN(startSec) && !Number.isNaN(endSec) && endSec > startSec && cueText) {
      cues.push({
        id: `ass-${cues.length + 1}`,
        startSec,
        endSec,
        text: cueText,
      });
    }
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

export function detectSubtitleFormat(rawText) {
  const text = String(rawText || '').trimStart();
  if (text.startsWith('WEBVTT')) return 'vtt';
  if (/\[Script Info\]|\[Events\]/i.test(text)) return 'ass';
  if (/\d{2}:\d{2}:\d{2},\d{3}\s*-->/.test(text)) return 'srt';
  return 'vtt';
}

export function parseSubtitles(rawText, format = null) {
  const resolved = format || detectSubtitleFormat(rawText);
  if (resolved === 'ass' || resolved === 'ssa') return parseAss(rawText);
  return parseVttOrSrt(rawText);
}

export function getActiveCues(cues = [], positionSec = 0) {
  const pos = Number(positionSec || 0);
  return cues.filter((cue) => pos >= cue.startSec && pos < cue.endSec);
}

export function formatSubtitleStyleCss(style = {}) {
  const fontSize =
    style.fontSize === 'large' ? '1.35rem' : style.fontSize === 'small' ? '0.85rem' : '1.05rem';
  const bgOpacity = Math.max(0, Math.min(1, Number(style.backgroundOpacity ?? 0.75)));
  const edge =
    style.edgeStyle === 'drop-shadow'
      ? '1px 1px 2px #000, 0 0 4px #000'
      : style.edgeStyle === 'outline'
        ? '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000'
        : 'none';
  return {
    fontSize,
    backgroundColor: `rgba(0, 0, 0, ${bgOpacity})`,
    textShadow: edge,
    color: style.color || '#ffffff',
  };
}
