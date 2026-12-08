import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CREDIT_FONT, CREDIT_LIBRARIES, CREDIT_SONGS, TEAM_MEMBERS, TEAM_NAME } from '../src/core/credits';
import { getSongs } from '../src/core/defaultSongs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

it('lists Team Bulbasaur members and their student IDs in display order', () => {
  expect(TEAM_NAME).toBe('Team Bulbasaur');
  expect(TEAM_MEMBERS).toEqual([
    { name: 'Lee Jiwon', studentId: '22102009' },
    { name: 'Park Kyeongyeon', studentId: '25101926' },
    { name: 'Kim Minseo', studentId: '25101920' },
  ]);
});

it('matches the declared runtime dependencies, their locked versions, and installed licenses', () => {
  const { dependencies } = JSON.parse(read('package.json'));
  const { packages } = JSON.parse(read('package-lock.json'));
  expect(CREDIT_LIBRARIES.map(({ packageName }) => packageName).sort()).toEqual(Object.keys(dependencies).sort());
  expect(packages[''].dependencies).toEqual(dependencies);
  for (const { packageName, version, license } of CREDIT_LIBRARIES) {
    const path = `node_modules/${packageName}`;
    expect(packages[path].version).toBe(version);
    expect(JSON.parse(read(`${path}/package.json`))).toMatchObject({ version, license });
  }
});

it('credits Press Start 2P under the bundled SIL OFL notice', () => {
  expect(CREDIT_FONT).toEqual({
    name: 'Press Start 2P', license: 'SIL Open Font License 1.1', noticePath: 'fonts/OFL.txt',
  });
  const notice = read(`public/${CREDIT_FONT.noticePath}`);
  expect(notice).toContain('Press Start 2P');
  expect(notice).toContain('SIL Open Font License, Version 1.1');
});

it('matches the five built-in songs to their documented titles, sources, and status', () => {
  const songs = getSongs();
  const documentedRows = read('docs/default-songs.md').split(/\r?\n/).filter((line) => line.startsWith('| '));
  expect(CREDIT_SONGS.map(({ id }) => id)).toEqual(['twinkle', 'jingle-bells', 'ode-to-joy', 'greensleeves', 'minuet-in-g']);
  expect(CREDIT_SONGS.map(({ id, title, composer }) => [id, title, composer])).toEqual(
    songs.map(({ id, title, originalTitle, composer }) => [id, originalTitle ?? title, composer]),
  );
  for (const { id, title, composer, compositionSource, status, midiCredit } of CREDIT_SONGS) {
    const song = songs.find((entry) => entry.id === id)!;
    const row = documentedRows.find((line) => line.includes(`\`${song.file}\``));
    expect(row?.split('|').slice(1, 5).map((cell) => cell.trim())).toEqual([
      title, `\`${song.file}\``, `${composer} ${compositionSource}`, status,
    ]);
    expect(status).toBe('Public domain');
    expect(midiCredit).toBe('MIDI produced by Team Bulbasaur');
  }
});
