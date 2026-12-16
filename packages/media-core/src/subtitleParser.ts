import type { SubtitleCue, SubtitleStyleOptions } from './types.ts';

function parseTimestampSec(raw: string | undefined): number {
  const clean = String(raw || '').trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return NaN;
  if (parts.length === 3) return (parts[0] ?? 0) * 3600 + (parts[1] ?? 0) * 60 + (parts[2] ?? 0);
  if (parts.length === 2) return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
  return NaN;
}

function sanitizeCueText(raw: string | undefined): string {
  return String(raw || '')
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/\\N/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function parseVttOrSrt(text: string): SubtitleCue[] {
  const normalized = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0];
    if (!firstLine) continue;
    if (firstLine.startsWith('WEBVTT') || firstLine.startsWith('NOTE')) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const timeLine = lines[timeLineIdx]!;
    const [rawStart, rawEndWithSettings] = timeLine.split('-->');
    if (!rawStart || !rawEndWithSettings) continue;

    const rawEnd = rawEndWithSettings.trim().split(/\s+/)[0];
    const startSec = parseTimestampSec(rawStart);
    const endSec = parseTimestampSec(rawEnd);
    if (Number.isNaN(startSec) || Number.isNaN(endSec) || endSec <= startSec) continue;

    const cueText = sanitizeCueText(lines.slice(timeLineIdx + 1).join('\n'));
    if (!cueText) continue;

    cues.push({
      id: timeLineIdx > 0 ? firstLine : `cue-${cues.length + 1}`,
      startSec,
      endSec,
      text: cueText,
    });
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

function parseAss(text: string): SubtitleCue[] {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const cues: SubtitleCue[] = [];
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

    const parts: string[] = [];
    let remaining = line.slice('Dialogue:'.length).trim();
    for (let i = 0; i < formatFields.length - 1; i += 1) {
      const comma = remaining.indexOf(',');
      if (comma === -1) break;
      parts.push(remaining.slice(0, comma).trim());
      remaining = remaining.slice(comma + 1);
    }
    parts.push(remaining.trim());

    const startSec = parseTimestampSec(parts[formatFields.indexOf('Start')]);
    const endSec = parseTimestampSec(parts[formatFields.indexOf('End')]);
    const cueText = sanitizeCueText(parts[formatFields.indexOf('Text')]);
    if (!Number.isNaN(startSec) && !Number.isNaN(endSec) && endSec > startSec && cueText) {
      cues.push({ id: `ass-${cues.length + 1}`, startSec, endSec, text: cueText });
    }
  }
  return cues.sort((a, b) => a.startSec - b.startSec);
}

export function detectSubtitleFormat(rawText: string): 'vtt' | 'srt' | 'ass' {
  const text = String(rawText || '').trimStart();
  if (text.startsWith('WEBVTT')) return 'vtt';
  if (/\[Script Info\]|\[Events\]/i.test(text)) return 'ass';
  if (/\d{2}:\d{2}:\d{2},\d{3}\s*-->/.test(text)) return 'srt';
  return 'vtt';
}

export function parseSubtitles(rawText: string, format: string | null = null): SubtitleCue[] {
  const resolved = format || detectSubtitleFormat(rawText);
  if (resolved === 'ass' || resolved === 'ssa') return parseAss(rawText);
  return parseVttOrSrt(rawText);
}

export function getActiveCues(cues: ReadonlyArray<SubtitleCue> = [], positionSec = 0): SubtitleCue[] {
  const pos = Number(positionSec || 0);
  return cues.filter((cue) => pos >= cue.startSec && pos < cue.endSec);
}

export function formatSubtitleStyleCss(style: SubtitleStyleOptions = {}) {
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
