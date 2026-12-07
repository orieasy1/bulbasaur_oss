# Module Interfaces

Shared data types are defined in `src/types/game.ts`. This document lists the functions each module exposes so team members can work in parallel.

## Common rules

- All times are in seconds (matches `@tonejs/midi` and `AudioContext.currentTime`). The judgment windows are 0.070 and 0.150 seconds.
- Modules in `src/core/` do not touch the DOM, Canvas, or audio, so they can be tested with Vitest.
- Functions that can fail return `Result<T>` instead of throwing: `{ ok: true, value }` or `{ ok: false, reason }`.
- Status: **In PR** = already implemented. **Proposed** = suggested here; the issue owner must confirm.

## Modules

| Module | Issue | Function | Input | Output | Status |
|---|---|---|---|---|---|
| Key mapping | #10 | `codeToPitchClass` | `code: string` | `number \| null` | In PR #36 |
| Key mapping | #10 | `readKeyDown` | `{ code: string; repeat: boolean }` | `number \| null` | In PR #36 |
| Key mapping | #10 | `pitchClassToCode` | `pitchClass: number` | `string \| null` | In PR (#8) |
| Context-aware octave | #42 | `getOutputPitch` | `inputPitchClass: number, target: GameNote \| null, lastSoundedOctave: number \| null` | `number` (MIDI pitch 0-127) | In PR (#42) |
| MIDI conversion | #8 | `convertMidi` | `data: ArrayBuffer, melodyTrack: number` | `Result<NoteChart>` (`NoteChart` = `{ notes: GameNote[]; backgroundNotes: BackgroundNote[] }`) | In PR (#8) |
| Judgment | #11 | `judgeTiming` | `inputTime: number, noteTime: number` | `Judgment` | Agreed (proposed by pkyeon) |
| Judgment | #11 | `judgeKey` | `notes: GameNote[], states: NoteState[], pitchClass: number, inputTime: number` | `{ noteId: number; judgment: Judgment } \| null` | Agreed (proposed by pkyeon) |
| Judgment | #11 | `collectMissed` | `notes: GameNote[], states: NoteState[], gameTime: number` | `number[]` (note ids) | Agreed (proposed by pkyeon) |
| Score and combo | #12 | `applyJudgment` | `state: PlayState, type: Judgment` | `PlayState` | Proposed |
| Game result | #13 | `buildResult` | `state: PlayState, outcome: 'complete' \| 'fail'` | `GameResult` | Proposed |
| Settings storage | #15 | `getSettings` | none | `Settings` (defaults for anything missing or invalid; `speed` is always the default 1) | Implemented |
| Settings storage | #15 | `saveSettings` | `changes: Partial<Pick<Settings, 'volume' \| 'showNoteNames'>>` | `Result<Settings>` (invalid values are not saved) | Implemented |
| Settings storage | #29 | `onSettingsChange` | `listener: (settings: Settings) => void` | Unsubscribe function `() => void` (called after a successful save) | In PR (#29) |
| Settings overlay | #29 | `openSettings` | `options?: { parent?: HTMLElement; onClose?: () => void }` | `{ close: () => void }` (only one overlay is open at a time) | In PR (#29) |
| Settings overlay | #29 | `isSettingsOpen` | none | `boolean` | In PR (#29) |
| Play keyboard | #29 | `setNoteNamesVisible` | `element: HTMLElement, visible: boolean` | `void` | In PR (#29) |
| Play input | #24 | `onNoteOn` (per play session) | `listener: (pitchClass: number, songTime: number) => void` | Unsubscribe function `() => void` | In PR (#24) |
| Play input | #24 / #25 | `onNoteOff` (per play session) | `listener: (pitchClass: number) => void` | Unsubscribe function `() => void` | In PR (#25) |
| Key sound | #25 | `initAudio` | none | `Promise<Result<void>>` | In PR (#25) |
| Key sound | #25 | `playNote` | `pitch: number, duration: number, velocity: number` | `void` | In PR (#25) |
| Key sound | #25 | `playNotes` | `readonly (MidiSound \| number)[]` (bare MIDI pitches use a 0.25 s tap) | `void` | In PR (#25) |
| Key sound | #25 | `startNotes` | `key: number, sounds: readonly Pick<MidiSound, 'pitch' \| 'velocity'>[]` | `boolean` (started) | In PR (#25) |
| Key sound | #25 | `stopNotes` | `key: number` | `void` | In PR (#25) |
| Key sound | #25 | `setVolume` | `Settings['volume']` (0–100) | `void` | In PR (#25) |
| Key sound | #25 | `stopAll` | none | `void` | In PR (#25) |
| Screen navigation | #14 / #26 | `navigate` | `state: NavState, event: NavEvent, rules?: readonly NavRule[]` | `NavState \| null` | Implemented |
| Gameplay session | #26 | `createPlaySession` | `notes: GameNote[], noteStates: NoteState[]` | Session API described below | Implemented |
| Built-in song catalog | #20 | `getSongs` | none | `readonly DefaultSong[]` in display order | Implemented |
| Song data | #20 | `loadSongData` | `id: string, signal: AbortSignal, options?: { allowDevFixture?: boolean }` | `Promise<Result<SongData>>` with `song`, `bpm`, `beatsPerMeasure`, and `beatUnit` | Implemented |
| Play session loading | #23 / #20 | `loadPlaySong` | `id: string, signal: AbortSignal` | `Promise<Result<{ song: Song; states: NoteState[] }>>` | Implemented |

`getSongs()` in `src/core/defaultSongs.ts` provides the ID, title, file name, melody track, composer
credit, BPM, and duration in seconds. Both song selection and the song loader use this catalog.
`loadSongData()` in `src/ui/playSong.ts` fetches the MIDI and converts the melody track for both
screens. `loadPlaySong()` uses that result to create fresh judgment states and retains the
development fixture fallback.

## Gameplay session and result delivery

- `createPlaySession(notes, noteStates)` initializes a fresh `PlayState` and updates the
  `NoteState[]` created by `loadPlaySong()` for that play.
- `getState(): PlayState` returns the current score, combo, counts, and lives.
- `judgeInput(pitchClass: number, time: number)` returns `{ noteId, judgment }` or `null`.
  The caller uses the returned note ID for audio. A judgment updates the session state once.
- `updateFrame(time: number, takeEndSignal: () => boolean): number` applies overdue misses and
  returns how many misses were counted. It checks the clock's end signal after miss processing
  if lives remain.
- `takeResult(): GameResult | null` consumes the summary once. The play screen stops its frame
  and input handlers, releases audio, and calls `onFinish(result: GameResult)`.
- The app dispatches `go({ type: 'FINISH', result })`. The transition requires the payload and
  stores it on `NavState.result` for #28. Leaving the result screen clears the payload.
  `RETRY` keeps `NavState.songId` and creates a new play screen.

## Settings overlay (#29)

- The settings open as an overlay on top of the current screen, not as a screen change, so the
  screen below keeps its state. A screen with a settings button calls `openSettings()` from the
  button. The title, song selection, play options, and pause screens do this.
- Pass `onClose` to put the focus back on the button after the overlay closes.
- Only one overlay is open at a time. While it is open, `isSettingsOpen()` returns `true`. A screen
  that listens to keys on `window` must ignore them while it is `true`. The play screen does this
  so SPACE does not resume a paused song behind the overlay.
- A screen that shows a saved value either reads it again with `getSettings()` when the overlay
  closes (the play options screen does this) or subscribes with `onSettingsChange` while the screen
  exists (the play screen updates the keyboard note names this way). Unsubscribe when the screen
  is removed.
- The overlay saves the volume and the note-name setting at once and applies the volume with
  `setVolume`. The playback speed is not saved: `getSettings()` always returns the default speed,
  and the selected speed is kept in the navigation state (#22).

## Decisions and deferred items

- Fail condition: `PlayState.lives` starts at 8 and the song fails when it reaches 0 (the 8th miss), matching the 8-life UI.
- Accuracy formula: defined in the result issue (I-12, #13). `GameResult.accuracy` only holds the value.
- `BackgroundNote`: added to `src/types/game.ts` by #8, because the MIDI conversion returns it. Playing it is the job of the background playback issue (I-36).