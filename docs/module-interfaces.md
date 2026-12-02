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
| Context-aware octave | I-32 | `getOutputPitch` | `inputPitchClass: number, targetPitch: number` | `number` (MIDI pitch 0-127) | Proposed (design doc 5.5) |
| MIDI conversion | #8 | `convertMidi` | `data: ArrayBuffer, melodyTrack: number` | `Result<Song>` | Proposed |
| Judgment | #11 | `judge` | `note: GameNote, inputPitchClass: number, inputTime: number` | `JudgmentResult` | Proposed |
| Score and combo | #12 | `applyJudgment` | `state: PlayState, type: Judgment` | `PlayState` | Proposed |
| Game result | #13 | `buildResult` | `state: PlayState, outcome: 'complete' \| 'fail'` | `GameResult` | Proposed |
| Settings storage | #15 | `loadSettings` / `saveSettings` | none / `Settings` | `Settings` / `Result<void>` | Proposed |
| Key sound | #25 | `playNote` | `pitch: number, duration: number, velocity: number` | `void` | Proposed |
| Screen navigation | #14 | TBD | | | Owner to define |

## Open questions

- Fail condition: the 8th or the 9th miss (see decision log, Open Questions).
- Accuracy formula (design doc 13.2).
- Whether background notes need their own type (design doc 6.1 `BackgroundNote`).