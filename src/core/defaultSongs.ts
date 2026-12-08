export interface DefaultSong {
  readonly id: string;
  readonly title: string;
  readonly originalTitle?: string;
  readonly file: string;
  readonly melodyTrack: number;
  readonly composer: string;
  readonly compositionSource: string;
  readonly bpm: number;
  readonly duration: number;
}

const songs: readonly DefaultSong[] = [
  {
    id: 'twinkle', title: 'Twinkle Twinkle Little Star', file: 'twinkle-twinkle-little-star.mid',
    melodyTrack: 0, composer: 'Traditional', bpm: 100, duration: 57.6,
    compositionSource: '(French melody “Ah! vous dirai-je, maman”, 18th century)',
  },
  {
    id: 'jingle-bells', title: 'Jingle Bells', file: 'jingle-bells.mid',
    melodyTrack: 0, composer: 'James Lord Pierpont', bpm: 120, duration: 64,
    compositionSource: '(1857)',
  },
  {
    id: 'ode-to-joy', title: 'Ode to Joy', file: 'ode-to-joy.mid',
    melodyTrack: 0, composer: 'Ludwig van Beethoven', bpm: 120, duration: 64,
    compositionSource: '(Symphony No. 9, 1824)',
  },
  {
    id: 'greensleeves', title: 'Greensleeves', file: 'greensleeves.mid',
    melodyTrack: 0, composer: 'Traditional English', bpm: 120, duration: 48.5,
    compositionSource: '(16th century)',
  },
  {
    id: 'minuet-in-g', title: 'Minuet in G major', file: 'minuet-in-g.mid',
    melodyTrack: 0, composer: 'Christian Petzold', bpm: 120, duration: 48,
    originalTitle: 'Minuet in G major, BWV Anh. 114',
    compositionSource: '(formerly attributed to J. S. Bach), from the 1725 Notebook for Anna Magdalena Bach',
  },
];

export function getSongs(): readonly DefaultSong[] {
  return songs;
}
