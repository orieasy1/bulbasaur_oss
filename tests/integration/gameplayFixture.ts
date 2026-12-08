import { readFileSync } from 'node:fs';
import { Midi } from '@tonejs/midi';
import type { DefaultSong } from '../../src/core/defaultSongs';
import { createGameClock } from '../../src/core/gameClock';
import { createNoteStates } from '../../src/core/judgment';
import { convertMidi } from '../../src/core/midiConvert';
import { createPlayInput } from '../../src/core/playInput';
import { createPlaySession } from '../../src/core/playSession';

export const LEAD_IN = 2;

export function loadChart(song: DefaultSong) {
  const bytes = Uint8Array.from(readFileSync(new URL(`../../public/resources/songs/${song.file}`, import.meta.url))).buffer;
  const chart = convertMidi(bytes, song.melodyTrack);
  if (!chart.ok) throw new Error(`${song.id}: ${chart.reason}`);
  return { notes: chart.value.notes, duration: new Midi(bytes).duration };
}

export function startGameplay(song: DefaultSong, speed = 1) {
  const { notes, duration } = loadChart(song);
  const states = createNoteStates(notes);
  let realTime = 0;
  const clock = createGameClock(() => realTime, duration, LEAD_IN, speed);
  const session = createPlaySession(notes, states, speed);
  const input = createPlayInput(clock, duration);
  input.onNoteOn((pitchClass, time) => session.judgeInput(pitchClass, time));
  clock.start();

  return {
    notes, states, duration, clock, session,
    setRealTime(time: number) { realTime = time; },
    tap(code: string) {
      input.press({ code, repeat: false });
      input.release(code);
    },
    frame: () => session.updateFrame(clock.now(), clock.takeEndSignal),
  };
}
