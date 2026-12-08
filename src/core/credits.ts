import { getSongs } from './defaultSongs';

export const TEAM_NAME = 'Team Bulbasaur';

export const TEAM_MEMBERS = [
  { name: 'Lee Jiwon', studentId: '22102009' },
  { name: 'Park Kyeongyeon', studentId: '25101926' },
  { name: 'Kim Minseo', studentId: '25101920' },
] as const;

export const CREDIT_LIBRARIES = [
  { packageName: 'tone', name: 'Tone.js', version: '15.1.22', license: 'MIT' },
  { packageName: '@tonejs/midi', name: '@tonejs/midi', version: '2.0.28', license: 'MIT' },
] as const;

export const CREDIT_FONT = {
  name: 'Press Start 2P',
  license: 'SIL Open Font License 1.1',
  noticePath: 'fonts/OFL.txt',
} as const;

export const CREDIT_SONGS = getSongs().map((song) => ({
  id: song.id,
  title: song.originalTitle ?? song.title,
  composer: song.composer,
  compositionSource: song.compositionSource,
  status: 'Public domain',
  midiCredit: `MIDI produced by ${TEAM_NAME}`,
}));
