import type { RawMediaItemInput } from '../contract.ts';
import { buildCinemaArtworkDataUri, type CinemaArtworkScene } from '../seedArtwork.ts';
import { OPEN_REFERENCE_STREAM_CATALOG } from '../streamCatalog.ts';

type StreamKey = keyof typeof OPEN_REFERENCE_STREAM_CATALOG;

interface GenreCluster {
  prefix: string;
  kind: string;
  libraryId: string;
  genres: readonly string[];
  streamKey: StreamKey;
  artSlug: string;
  scene: CinemaArtworkScene;
  rating: string;
  titles: ReadonlyArray<readonly [name: string, year: number, mins: number]>;
}

const GENRE_CLUSTERS: ReadonlyArray<GenreCluster> = [
  {
    prefix: 'anime',
    kind: 'ANIME',
    libraryId: 'lib-shows',
    genres: ['Anime', 'Action', 'Fantasy'],
    streamKey: 'sintel',
    artSlug: 'sintel',
    scene: 'sintel',
    rating: 'PG-13',
    titles: [
      ['Blade of the Frozen Pass', 2025, 24],
      ['Iron Dojo Chronicles: Round Zero', 2026, 26],
      ['Sky Citadel: Windborne', 2024, 48],
      ['Crimson Lantern — OVA', 2025, 32],
      ['Starlight Alchemist: Arc I', 2026, 24],
      ['Dragon Valley Legends', 2023, 52],
      ['Chrono Ronin: Eclipse', 2025, 25],
      ['Golden Spirit Tournament', 2026, 28],
      ['Clockwork Valkyrie', 2024, 44],
      ['Forest Guardians: Dawn', 2025, 36],
    ],
  },
  {
    prefix: 'combat',
    kind: 'BOXING',
    libraryId: 'lib-movies',
    genres: ['Boxing', 'Combat', 'Sports'],
    streamKey: 'joeLouis',
    artSlug: 'boxing',
    scene: 'boxing',
    rating: 'PG',
    titles: [
      ['Heavyweight Anthology: 1948 Title Bout', 1948, 64],
      ['Counter-Puncher: Sweet Science Breakdown', 2024, 42],
      ['Canvas & Grit: Golden Gloves Vault', 1956, 58],
      ['Inside the Pocket: Footwork Clinic', 2025, 38],
      ['Ring Generalship: Championship Rounds', 2023, 54],
      ['Submission Grappling Open Finals', 2025, 49],
      ['Greco-Roman Takedown Masterclass', 2024, 44],
      ['Midnight Gym: Road to the Belt', 2026, 62],
      ['Southpaw Traps & Angles', 2025, 34],
    ],
  },
  {
    prefix: 'cyber',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    genres: ['Sci-Fi', 'Cyberpunk', 'Action'],
    streamKey: 'tearsOfSteel',
    artSlug: 'cyberpunk',
    scene: 'cyberpunk',
    rating: 'PG-13',
    titles: [
      ['Neon Canal Protocol', 2026, 94],
      ['Mecha Foundry Sector 9', 2025, 108],
      ['Ghost in the Floodgate', 2026, 86],
      ['Chrome Horizon: Zero Signal', 2024, 112],
      ['Android District 1999', 2025, 98],
      ['Synthetic Rain: Director Cut', 2026, 104],
      ['Orbital Interceptor', 2023, 89],
      ['Silicon Meridian', 2025, 96],
      ['Quantum Relay Breach', 2026, 92],
      ['Tears of Steel: Behind the VFX', 2024, 41],
    ],
  },
  {
    prefix: 'noir',
    kind: 'MOVIE',
    libraryId: 'lib-movies',
    genres: ['Noir', 'Thriller', 'Classic'],
    streamKey: 'superman1941',
    artSlug: 'noir',
    scene: 'fleischer',
    rating: 'PG-13',
    titles: [
      ['Midnight Alibi on Fifth Street', 1949, 88],
      ['Fog Over Union Terminal', 1951, 94],
      ['The Brass Locker Key', 1947, 82],
      ['Rain-Slicked Witness', 1953, 91],
      ['Shadow of the Harbor Clock', 1950, 86],
      ['Last Train from Metro Pier', 1948, 96],
      ['Chiaroscuro Confessions', 1952, 84],
      ['Double Cross at Pier 14', 1946, 89],
      ['The Venetian Blind Clue', 1954, 92],
      ['Cold Espresso at Dawn', 1955, 79],
      ['Detour Through Chinatown', 1949, 95],
      ['Silent Telephone Booth', 1951, 87],
    ],
  },
  {
    prefix: 'cosmos',
    kind: 'DOCUMENTARY',
    libraryId: 'lib-movies',
    genres: ['Documentary', 'Science', 'Space'],
    streamKey: 'heliocentrism',
    artSlug: 'cosmos',
    scene: 'space',
    rating: 'G',
    titles: [
      ['Exoplanet Rings: Deep-Field Atlas', 2026, 56],
      ['Europa Sub-Glacial Ocean', 2025, 52],
      ['Lagrange Point Observatories', 2026, 48],
      ['Telemetry at Light-Minute Scale', 2025, 44],
      ['Solar Wind & Magnetospheres', 2024, 51],
      ['Voyager Golden Record Decoded', 2025, 58],
      ['Orbital Mechanics for Engineers', 2026, 63],
      ['Dark Matter Filaments', 2024, 47],
      ['Mars Perseverance Acoustics', 2025, 39],
      ['Supernova Remnants in 4K', 2026, 54],
    ],
  },
  {
    prefix: 'nature',
    kind: 'DOCUMENTARY',
    libraryId: 'lib-movies',
    genres: ['Documentary', 'Nature', '4K'],
    streamKey: 'bigBuckBunnyHls',
    artSlug: 'nature',
    scene: 'forest',
    rating: 'G',
    titles: [
      ['Glacial Fjords of the High North', 2026, 54],
      ['Golden Hour Over Alpine Ridges', 2025, 49],
      ['Canopy Symphony: Old-Growth Pines', 2025, 52],
      ['Tidal Basins & Kelp Forests', 2024, 46],
      ['Eagles of the Mist Valleys', 2026, 51],
      ['Monsoon Rivers: Seasonal Pulse', 2025, 58],
      ['Arctic Twilight Migration', 2024, 55],
      ['Volcanic Islands Reborn', 2026, 47],
      ['Desert Starfields After Rain', 2025, 43],
      ['Silent Snowline: Winter Survival', 2026, 50],
      ['Coral Atolls at Dawn', 2024, 45],
      ['Highland Winds & Cloud Forests', 2025, 48],
    ],
  },
  {
    prefix: 'concert',
    kind: 'AUDIO',
    libraryId: 'lib-music',
    genres: ['Music', 'Concert', 'Ambient'],
    streamKey: 'bigBuckBunnyHls',
    artSlug: 'concert',
    scene: 'synthwave',
    rating: 'G',
    titles: [
      ['Obsidian Hall: Live Synth & Cello Suite', 2026, 68],
      ['Midnight Modular Sessions Vol. 2', 2025, 54],
      ['Analog Strings: Philharmonic Unplugged', 2026, 72],
      ['Chamber Acoustics for Focus', 2025, 60],
      ['Golden Wind Live in Tokyo (Open Mix)', 2026, 64],
      ['Lo-Fi Broadcast: Rainy Studio Tape', 2024, 48],
      ['Grand Piano Nocturnes in Spatial Audio', 2025, 52],
      ['Modular Brass & Percussion Showcase', 2026, 46],
      ['Ambient Horizon: 60fps Visualizer', 2025, 58],
      ['Electric Cello & Tape Loops', 2024, 44],
      ['Symphony in D-Minor (Open Recording)', 2025, 62],
    ],
  },
  {
    prefix: 'arena',
    kind: 'SPORTS',
    libraryId: 'lib-shows',
    genres: ['Sports', 'Arena', 'Live'],
    streamKey: 'combatWrestling',
    artSlug: 'arena',
    scene: 'live',
    rating: 'PG',
    titles: [
      ['Floodlight Finals: Championship Pitch', 2026, 92],
      ['Overtime Classics: Tactical Film Room', 2025, 48],
      ['Track & Field Sprint Biomechanics', 2025, 42],
      ['Derby Night: Inside the Tunnel', 2026, 56],
      ['Endurance Cycling: Mountain Stage', 2024, 78],
      ['Rowing Eight: Dawn Regatta', 2025, 44],
      ['Matchday 360: Stadium Soundscapes', 2026, 61],
      ['Playoff Comebacks Anthology', 2024, 53],
      ['Goalkeeper Reflex Science', 2025, 39],
      ['Night Stadium: Under the Lights', 2026, 51],
      ['World Athletics Relay Vault', 2025, 47],
    ],
  },
  {
    prefix: 'shorts',
    kind: 'SERIES',
    libraryId: 'lib-shows',
    genres: ['Anime', 'Family', 'Comedy'],
    streamKey: 'elephantsDream',
    artSlug: 'clockwork',
    scene: 'clockwork',
    rating: 'G',
    titles: [
      ['Clockwork Atelier: Miniatures', 2025, 14],
      ['Forest Trail: Animated Vignettes', 2026, 12],
      ['Retro Ink & Paint Restoration', 2024, 18],
      ['The Paper Lantern Express', 2025, 16],
      ['Steam & Gears: Short Anthology', 2026, 22],
      ['Meadow Hopper: 60fps Showcase', 2025, 11],
      ['Sketchbook to Screenplay', 2024, 24],
      ['Sunday Matinee Cartoons Vol. 3', 1943, 19],
      ['Tiny Automata: Stop-Motion Lab', 2025, 15],
      ['Cloud Ship Builders', 2026, 20],
      ['Labyrinth of Brass Gears', 2025, 17],
      ['Starlight Storytime Shorts', 2026, 13],
    ],
  },
];

/** Deterministic 97-title multi-genre demo fixture expansion bringing DEFAULT_SEED_ITEMS to 108 distinct titles. */
export const EXPANDED_DEMO_CATALOG: ReadonlyArray<RawMediaItemInput> = Object.freeze(
  GENRE_CLUSTERS.flatMap((cluster, cIdx) => {
    const stream = OPEN_REFERENCE_STREAM_CATALOG[cluster.streamKey];
    const fallbackArt = buildCinemaArtworkDataUri(cluster.scene);

    return cluster.titles.map(([title, year, mins], tIdx) => {
      const seq = String(tIdx + 1).padStart(2, '0');
      const resumeSec = tIdx === 0 && cIdx < 7 ? Math.round(mins * 60 * (0.22 + cIdx * 0.08)) : 0;

      return {
        id: `${cluster.prefix}-${seq}`,
        title,
        kind: cluster.kind,
        libraryId: cluster.libraryId,
        rating: cluster.rating,
        year,
        genres: [...cluster.genres],
        durationSec: mins * 60,
        resumeSec,
        streamUrl: stream.url,
        streamFormat: stream.format,
        posterUrl: fallbackArt,
        backdropUrl: fallbackArt,
        artSlug: cluster.artSlug,
        synopsis: `${title} (${year}) — ${cluster.genres.join(' · ')} showcase stream (${stream.format.toUpperCase()}) for realistic multi-rail UI, search, and ABR playback demos.`,
        communityRating: Number((4.4 + (((cIdx * 12 + tIdx) * 7) % 6) * 0.1).toFixed(1)),
      };
    });
  }),
);

/** Generates a deterministic N-item catalog for high-volume Browse, RecyclerRail, and memory-reclamation load tests. */
export function buildLoadTestCatalog(
  baseItems: ReadonlyArray<RawMediaItemInput>,
  targetCount: number,
): RawMediaItemInput[] {
  const safeTarget = Math.max(baseItems.length, Math.min(2000, Math.floor(targetCount)));
  if (safeTarget <= baseItems.length || baseItems.length === 0) return [...baseItems];

  const out: RawMediaItemInput[] = [...baseItems];
  let idx = 0;

  while (out.length < safeTarget) {
    const src = baseItems[idx % baseItems.length]!;
    const cycle = Math.floor(idx / baseItems.length) + 2;
    out.push({
      ...src,
      id: `${src.id}-vol${cycle}-${out.length}`,
      title: `${src.title} — Vol. ${cycle}`,
      resumeSec: 0,
    });
    idx += 1;
  }

  return out;
}
