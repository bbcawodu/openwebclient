/** Single story-beat tuple rendered into a parametric multi-panel comic or manga page. */
export type ComicBeatTuple = readonly [act: string, heading: string, dialogue: string, sfx: string];

/** Fixture specification describing a full-length comic or manga demo volume. */
export interface ComicVolumeSpec {
  id: string;
  title: string;
  kind: 'MANGA' | 'COMIC';
  readingDirection: 'rtl' | 'ltr';
  accent: string;
  bg: string;
  badge: string;
  summary: string;
  beats: ReadonlyArray<ComicBeatTuple>;
}

/** Six full-length comic & manga demo volume specifications (132 illustrated pages total). */
export const DEMO_COMIC_VOLUME_SPECS: ReadonlyArray<readonly [ComicVolumeSpec, number]> = [
  [{
    id: 'manga-iron-dojo',
    title: 'Iron Fist Dojo — Ch. 1: Awakening of the Golden Spirit (Manga)',
    kind: 'MANGA',
    readingDirection: 'rtl',
    accent: '#e5a93c',
    bg: '#1c1528',
    badge: 'OPEN MANGA · RTL',
    summary: '24-page right-to-left shonen martial arts tournament chapter with kinetic battle spreads.',
    beats: [
      ['ACT I', 'IRON FIST DOJO #1', 'Before dawn, the mountain arena echoes with spirit energy.', 'GONG — DOOOOM!'],
      ['ACT I', 'THE CHALLENGE SCROLL', '"Only fighters who master breath control survive round three."', 'WHOOSH!'],
      ['ACT II', 'FOOTWORK & STANCE', 'Ren shifts weight onto his lead heel, reading the shoulder twitch.', 'STEP — SNAP!'],
      ['ACT II', 'SLIP & GOLDEN HOOK', 'A razor-thin slip under the jab opens the counter-strike lane!', 'CRACK!!'],
      ['ACT III', 'THE SECOND WIND', 'Dust settles as the defending champion smiles and raises his guard.', 'RUMBLE...'],
      ['ACT III', 'SPIRIT BARRAGE', 'Six-beat combination drives the challenger to the cedar ropes!', 'BAM! BAM! BAM!'],
      ['ACT IV', 'QUIET BEFORE IMPACT', 'Heartbeat slows. Time narrows to a single sunlit millimeter.', 'SHING—'],
      ['ACT IV', 'FINALS AWAIT', 'Next Chapter: The Underground Grappling Champion enters the bracket.', 'TO BE CONTINUED'],
    ],
  }, 24],
  [{
    id: 'comic-golden-guardian',
    title: 'Golden Age Action Comics #1 — The Sky Sentinel',
    kind: 'COMIC',
    readingDirection: 'ltr',
    accent: '#38bdf8',
    bg: '#111e38',
    badge: 'GOLDEN AGE · LTR',
    summary: '24-page left-to-right 1941-inspired superhero & retro-futuristic harbor adventure.',
    beats: [
      ['ISSUE #1', 'THE SKY SENTINEL', 'Metro Harbor, 1941 — searchlights sweep the midnight fog.', 'KLAXON!'],
      ['ISSUE #1', 'SIGNAL IN THE FOG', 'A brass mechanical dreadnought rises beside Pier 14!', 'CLANK — HISS!'],
      ['ISSUE #1', 'NEWSROOM ALERT', '"Lois, hold the front page — the skyline turbines are failing!"', 'RING! RING!'],
      ['ISSUE #1', 'LEAP ABOVE THE SPIRE', 'With a golden flash, the Sentinel vaults thirty stories into the gale.', 'FWOOSH!'],
      ['ISSUE #1', 'RAY-BEAM DEFLECTION', 'Chromium shields scatter the dreadnought arc across the bay.', 'ZAP — KRAAK!'],
      ['ISSUE #1', 'TITAN IMPACT!', 'One thunderous uppercut shatters the turbine core in mid-air!', 'KABOOM!!'],
      ['ISSUE #1', 'RESCUE ON THE BRIDGE', 'Steel cables snap — the Sentinel catches the suspension tram in time.', 'CREAK — CLANG!'],
      ['ISSUE #1', 'DAWN OVER METRO', 'The harbor calms as the morning edition hits every corner stand.', 'END OF ISSUE #1'],
    ],
  }, 24],
  [{
    id: 'manga-ringside-legend',
    title: 'Ringside Legend — Vol. 1: Heavyweight Footwork (Boxing Manga)',
    kind: 'MANGA',
    readingDirection: 'rtl',
    accent: '#ef4444',
    bg: '#241118',
    badge: 'BOXING MANGA · RTL',
    summary: '22-page right-to-left boxing manga breaking down jab cadence, peek-a-boo defense, and liver shots.',
    beats: [
      ['ROUND 1', 'BELL TO BELL', 'Measure distance with the double jab and command center ring.', 'DING! DING!'],
      ['ROUND 3', 'INSIDE THE POCKET', 'Step off the centerline, roll the cross, rip the left hook downstairs.', 'THUD!'],
      ['ROUND 6', 'CORNER ADVICE', '"Keep your chin tucked — he drops his right hand after the feint."', 'BREATHE...'],
      ['ROUND 9', 'CHAMPIONSHIP GRIT', 'Canvas glare blurs under floodlights as both fighters dig deep.', 'WHOOSH — SNAP!'],
      ['ROUND 11', 'COUNTER UPPERCUT', 'Timed to the split-second exhale, the short uppercut lands flush!', 'BOOM!!'],
      ['ROUND 12', 'FINAL BELL', 'Both corners roar — the judges tally a classic twelve-round war.', 'BELL RINGS!'],
    ],
  }, 22],
  [{
    id: 'comic-orbital-horizon',
    title: 'Orbital Horizon #1 — Signal from Europa',
    kind: 'COMIC',
    readingDirection: 'ltr',
    accent: '#60a5fa',
    bg: '#0c182c',
    badge: 'SCI-FI COMIC · LTR',
    summary: '22-page hard sci-fi graphic novel following a deep-space relay crew decoding a sub-glacial beacon.',
    beats: [
      ['CH. 1', 'EUROPA RELAY NINE', 'Six hundred million kilometers from Earth, the ice crust hums.', 'BEEP... BEEP...'],
      ['CH. 1', 'TELEMETRY ANOMALY', '"Commander, this modulation pattern is prime-number gated."', 'STATIC—'],
      ['CH. 2', 'EVA DESCENT', 'Thrusters pulse cyan as the probe drops through the ridge fissure.', 'PSSHHH!'],
      ['CH. 2', 'SUB-GLACIAL SEA', 'Bioluminescent currents illuminate a kilometers-wide glass vault.', 'HUMMM...'],
      ['CH. 3', 'FIRST CONTACT LOG', 'Every frame caches locally as solar flare interference cuts the uplink.', 'CRACKLE!'],
      ['CH. 3', 'HORIZON VECTOR', 'The vault opens — revealing a star chart older than Jupiter.', 'TO BE CONTINUED'],
    ],
  }, 22],
  [{
    id: 'manga-cyber-ronin',
    title: 'Neon Canal Ronin — Ch. 1: Ghost in the Floodgate',
    kind: 'MANGA',
    readingDirection: 'rtl',
    accent: '#22d3ee',
    bg: '#0d1c24',
    badge: 'CYBER MANGA · RTL',
    summary: '20-page cyberpunk manga set across rain-soaked canal districts and rogue autonomous locks.',
    beats: [
      ['SECTOR 4', 'RAIN ON CANAL SEVEN', 'Lantern reflections flicker across dark water and rusted cranes.', 'DRIP... DRIP...'],
      ['SECTOR 4', 'OVERRIDE KEY', '"Someone patched the floodgate firmware from inside the relay."', 'CLACK-CLACK!'],
      ['SECTOR 5', 'MECHA SHADOW', 'A retired salvage walker wakes along the stone bridge pilings.', 'WHIRRR—'],
      ['SECTOR 5', 'ARC BLADE PARRY', 'Sparks arc across wet cobblestones as the courier leaps clear!', 'CLANG!!'],
      ['SECTOR 6', 'SIGNAL SEVERED', 'The lock gates close at sunrise — but the ghost packet escaped.', 'NEXT CHAPTER'],
    ],
  }, 20],
  [{
    id: 'comic-noir-alibi',
    title: 'Midnight Alibi #1 — Rain on Fifth Street',
    kind: 'COMIC',
    readingDirection: 'ltr',
    accent: '#f59e0b',
    bg: '#18181f',
    badge: 'NOIR COMIC · LTR',
    summary: '20-page classic black-and-amber detective noir mystery across rainy 1950s downtown alleys.',
    beats: [
      ['CASE 01', 'RAIN ON FIFTH STREET', 'The streetlamp buzzed like a witness who knew too much.', 'FZZZT...'],
      ['CASE 01', 'THE MISSING LEDGER', '"Three shipping manifests vanished before the midnight freight left."', 'FLIP...'],
      ['CASE 02', 'HEADLIGHTS IN THE FOG', 'A black coupe idles at the alley mouth — engine purring low.', 'VROOM...'],
      ['CASE 02', 'THE DOCKSIDE KEY', 'Stamped brass #408: locker seven at Union Terminal.', 'CLINK!'],
      ['CASE 03', 'CASE OPEN', 'Every alibi checked out except the one with dry shoes in a storm.', 'CONTINUED IN #2'],
    ],
  }, 20],
];
