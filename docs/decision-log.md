# Decision log

Record important decisions here: scope changes, technology choices, interface agreements, and reviews that changed the result. Newest entries go at the top.

| Date | Decision | Related issue / PR | Notes |
|---|---|---|---|
| 2026-12-09 | Open credits inside the settings overlay | #30 | Keep the current screen and pause state. See “Credits.” |
| 2026-12-07 | Open the settings as an overlay on top of the current screen instead of a screen change | #29 | Keeps the paused play screen (#27) alive. Agreed with the pause screen design in PR #66. See “Settings Overlay.” |
| 2026-12-07 | START OVER on the pause screen restarts the same song from the beginning (like RETRY); the pause screen is an overlay on the play screen | #27 | Agreed in PR review |
| 2026-12-07 | Judgment windows stay fixed in real time at every playback speed (song-time difference ÷ speed) | #43 | Agreed in PR review |
| 2026-12-05 | Confirmed result screen copy, judgment bars, and accuracy display | #28 | See “Result Screen Display.” |
| 2026-12-05 | Confirmed gameplay judgment, HUD, and result delivery | #26 | See “Gameplay Judgment and HUD.” |
| 2026-12-05 | Confirmed the built-in song selection layout, preview, and controls | #20 | See “Song Selection.” |
| 2026-12-04 | Set performance tempos for all five default songs and regenerate them from explicit in-repository note lists | #17 | Preserve pitches and beat timing. See “Default Song Tempos and MIDI Generation.” |
| 2026-12-04 | Key sounds sustain while the key is held and release when the key is lifted | #25 | Note-off releases only the voices started by that key. Focus loss, a hidden tab, and play session teardown silence all voices. Judgment still uses key-down timing. |
| 2026-12-04 | Use the last sounded octave when there is no target | #25 / #42 | Start in octave 4. For a correct group, remember its highest original pitch. For a fallback sound, remember the emitted pitch after MIDI range correction. |
| 2026-12-03 | Judgment target rule: same pitch class within ±150 ms first, otherwise the nearest note within ±150 ms becomes a wrong-key Miss, otherwise no target | #11 | Confirmed in PR #38 review |
| 2026-12-01 | Updated the sound experiment page: removed Shift octave, applied Context-aware Octave (design doc, section 5) | #6 | Accepted (PR #35) |
| 2026-11-30 | Set initial upload limits: 5 MB file size, 10-minute song length | I-08 | Adjust after testing real MIDI files |
| 2026-11-30 | Defined the shared game data model (GameNote with grouped sounds, NoteState, Song, Result-style errors) | I-06 | Accepted (PR #37) |
| 2026-11-30 | Adopted MIDI conversion rules: track selection, note grouping, highest-note chord reduction, tap notes only | I-04 | See "MIDI Conversion and Game Data Model" |
| 2026-11-30 | Removed Shift octave switching; adopted Pitch Class Mapping (12 keys, original pitch preserved, no 2-octave limit) | I-04 | Scope change from the functional specification |
| 2026-11-30 | Proposed Tone.PolySynth for the MVP and Tone.Sampler with Salamander piano samples as a later upgrade | #6 | Issue #6 records that at least two team members confirmed that the perceived delay did not interfere with judgment. |
| 2026-11-27 | Proposed TypeScript and Vite as the initial technology stack | #2 | Accepted (PR #32) |
| 2026-11-19 | Adopted collaboration rules (CONTRIBUTING.md) and repository setup | - | Initial setup |

## Internal issue references

- `I-04` → #5, Investigate MIDI file parsing. Issue #8 lists #5 and `I-04` together in its dependencies.
- `I-06` → #7, Define the song and note data model and module interfaces. Issue #12 also names this correspondence in its dependencies.
- `I-08` → #9, Validate uploaded MIDI files. Issues #16 and #21 use `I-08` for file validation.
- `I-12` → #13, Miss lives, failure condition, and result summary. The source comment for `GameResult.accuracy` names both identifiers.
- `I-24` → #25, Key sound playback. Issue #6 refers to `I-24` as the audio implementation, and issue #25 specifies moving the sound experiment into the game.
- `I-36` → #46, Background playback. Issue #8 uses `I-36` for playback of background notes, which issue #46 describes.

---

## Settings Overlay

- Open the settings as an overlay on top of the current screen, not as a screen change. The screen
  manager replaces the whole screen on every move, and the play screen cleans up its session when it
  is removed. A screen change would restart the song after opening and closing settings from the
  pause screen (#27), which keeps the play screen alive to preserve the play state.
- `openSettings()` can be called from any screen: title, song selection, play options (#22), and
  pause (#27). Only one overlay is open at a time. CLOSE removes the overlay and the screen below
  stays as it was. No screen transition rules are added.
- Show a ten-cell volume bar (0–100) with the current value and a note-name on/off toggle. Clicking
  a cell fills the bar up to it. Clicking the last filled cell lowers the volume by one step, so 0
  can be reached. CREDITS stays disabled until #30.
- Apply and save each change at once. Saved settings notify `onSettingsChange` listeners, and a
  running play screen updates the keyboard note names without redrawing. The play options screen
  reads the saved values again when the overlay closes.
- While the overlay is open, the play screen ignores all keys (including SPACE, which would
  otherwise resume the paused song), and Tab stays inside the overlay. The overlay is drawn above
  the pause screen and the countdown.
- Do not save the playback speed in this change. `getSettings()` always returns the default speed
  (1). Saving the speed is left to a later issue.
- Replace the #29 acceptance criterion about unit tests for new screen transition rules with unit
  tests for the volume step rule and the settings listeners, plus browser checks.

---

## Song Selection

- Show the five built-in songs in this order: Twinkle Twinkle Little Star, Jingle Bells, Ode to Joy,
  Greensleeves, and Minuet in G major. Exclude MIDI upload controls. The shared settings button
  opens the settings overlay (#29).
- Show the selected title, composer credit, BPM, and duration. The static seven-lane preview uses
  the selected MIDI's first two measures. Fetch only the current selection and abort superseded
  requests or requests still pending when the screen closes. Keep the play button available while
  the preview loads and after a preview failure.
- Show all five rows without an internal scrollbar. Stack the list and panel on narrow screens
  and let the page scroll.
- Restore the built-in song ID carried by navigation. Select Twinkle Twinkle Little Star when no
  known ID is available.
- Handle Up, Down, and Enter within the focused list. Stop arrow navigation at the first and last
  rows. Tab moves from the list to the play button. Remove listeners when the screen closes.

---

## Technology Stack Selection

### Context

KeyFall is a locally running piano rhythm game designed for beginners.

The technology stack should support simple user interfaces, real-time rendering, audio playback, and automated testing while remaining understandable and maintainable by all team members.

### Alternatives Considered

| Component | TypeScript + Vite | Python + Pygame | C# + Unity |
|---|---|---|---|
| Application Type | Local Web | Desktop | Desktop |
| Language | TypeScript | Python | C# |
| UI | HTML/CSS | Pygame | Unity UI |
| Rendering | Canvas API | Pygame | Unity 2D |
| MIDI Library | @tonejs/midi | Mido | DryWetMIDI |
| Audio Library | Tone.js | FluidSynth / Pygame | Unity Audio |
| Testing | Vitest | pytest | Unity Test Framework |
| Package Management | npm | pip | UPM / NuGet |
| Setup Complexity | Low | Low | Relatively high |
| UI Development | Straightforward | Requires manual implementation | Integrated tools |
| Project Suitability | High | High | Moderate |

### Selected Technology Stack

| Component | Technology |
|---|---|
| Programming Language | TypeScript |
| Application Type | Local Web Application |
| User Interface | Vanilla TypeScript, HTML/CSS |
| Game Rendering | Canvas API |
| Development and Build Tool | Vite |
| Testing Framework | Vitest |
| Package Management | npm |
| Runtime | Node.js |
| MIDI Library | @tonejs/midi |
| Audio Library | Tone.js |
| Version Control | Git and GitHub |

### Selection Rationale

- **TypeScript:** Provides static type checking and supports maintainable, shared data structures.
- **Local Web Application:** Runs locally in a browser without requiring an external backend server.
- **HTML/CSS:** Provides a straightforward approach to implementing menus and application interfaces.
- **Canvas API:** Supports lightweight 2D game rendering without requiring a dedicated game engine.
- **Vite:** Provides a lightweight development server and production build tooling.
- **Vitest:** Supports automated testing and integrates with the Vite development environment.
- **npm:** Provides dependency management and reproducible installations through `package-lock.json`.
- **@tonejs/midi and Tone.js:** Provide suitable libraries for future MIDI processing and audio features.

Python and Pygame are viable alternatives but may require additional effort for application UI development and audio integration.

Unity provides comprehensive game development tools but introduces additional complexity that is unnecessary for the current project scope.

### Project Structure

The project separates core logic, UI, audio, storage, shared types, tests, and resources.

Empty directories are preserved using `.gitkeep` files until feature implementation begins.

### Development Environment

- The Node.js version is recorded in `.nvmrc`.
- Dependencies are recorded in `package.json`.
- Exact dependency versions are recorded in `package-lock.json`.
- Team members install dependencies using `npm ci`.
- Development and testing commands are documented in `README.md` and `docs/local-setup.md`.

### Scope

This decision establishes the initial technology stack, project structure, and development environment.

Actual gameplay implementation, MIDI conversion, audio playback, rendering, and game logic are outside the scope of the initial setup issue.

Detailed technical decisions will be recorded when the corresponding features are designed and implemented.


**Status:** Accepted


---

## Piano Sound Playback

### Context

KeyFall needs to play a piano-like sound when a key is pressed. MIDI files contain note information only, so the game must generate or play back the sound itself. The sound must not feel late, because judgment uses a window of ±70 ms (Perfect) and ±150 ms (Good).

### Alternatives Considered

| Option | Implementation | Audio files | License | Notes |
|---|---|---|---|---|
| Synthesizer | Tone.PolySynth | None | Tone.js: MIT | Sound is synthetic, not a real piano. Plays several notes at once. |
| Sample audio | Tone.Sampler + Salamander Grand Piano v3 | Required | Tone.js: MIT, samples: CC BY 3.0 | Natural piano sound. Needs sample loading and author credit. |
| SoundFont | Extra SoundFont player library | Required (.sf2) | Varies per file | Needs an extra library and per-file license checks. Not adopted. |

### Proposed Decision

- **MVP:** Tone.PolySynth. No audio files and no sample license are needed.
- **Upgrade (if time allows):** Tone.Sampler with Salamander Grand Piano v3.
- **Not adopted:** SoundFont.

### Rationale

- PolySynth plays several notes at once, which is needed when one key maps to notes in more than one octave.
- Synthesized sound avoids file loading and extra license obligations.
- Tone.Sampler is a Tone.js feature, so switching later does not change the audio library.
- SoundFont adds a library and per-file license checks without a clear benefit for the MVP.

### Speed Change and Accompaniment

Background accompaniment is not part of the MVP (default songs are playable with the melody only). It is planned for the MIDI upload phase (design doc, section 19). When added, it uses the same Game Clock and the same speed ratio as game notes. Drum tracks are excluded because Tone.PolySynth cannot reproduce them.

The melody track is not played automatically, and a speed change only rescales note start times and durations, so pitch does not change. This is a design-based conclusion and has not been tested.

### Volume Control

A 0-100 slider can be connected to `Tone.Destination.volume`, which uses decibels. In the experiment the slider was mapped to -40..0 dB (0 = mute) and changed the volume while playing. The final mapping curve is decided in the implementation issue (I-24).

### Audio Source and Licenses

| Item | Used when | License | Obligation |
|---|---|---|---|
| Tone.js | MVP | MIT | Keep the license notice and list it in README |
| Salamander Grand Piano v3 (Alexander Holm) | Only if Tone.Sampler is adopted | CC BY 3.0 Unported | Credit the author, name the license with a link, and note any changes |

Sources: github.com/Tonejs/Tone.js, github.com/sfzinstruments/SalamanderGrandPiano, creativecommons.org/licenses/by/3.0/

If the sampler is adopted, both licenses apply, and both must be listed in README (Third-Party Materials) and on the Credits screen.

Verified: the original Salamander Grand Piano v3 (Alexander Holm) is CC BY 3.0 (github.com/sfzinstruments/SalamanderGrandPiano).

Decision: if Tone.Sampler is adopted, use the original files, not the Tone.js-hosted subset, whose license notice could not be confirmed. Note any changes (e.g., trimming, mp3 conversion) in the credits.

Not measured: sample size and load time (to be measured in I-24).

### Verification

- Experimental page: `piano-test.html` (Tone.PolySynth, volume slider, target note selector with Context-aware Octave; Shift is no longer used).
- Author: Kim Minseo. Browser and audio device: Edge, computer speakers. Perceived delay: almost none
- Checked cases: target C5 + A -> MIDI 72 (C5); target C5 + S -> MIDI 74 (D5); target C3 + A -> MIDI 48 (C3); target None after playing a C3 note, press A -> MIDI 48 (C3)
- To run: `npm ci`, `npm run dev`, then open `http://localhost:5173/piano-test.html`.

**Status:** Accepted

---

## MIDI Conversion and Game Data Model

### Context

The original functional specification used 12 keys plus Shift to raise one octave, which limited playable notes to two octaves. MIDI files often use a wider range, and uploaded files may contain several tracks and chords. The technical design document (Investigate MIDI file parsing) refined these rules.

### Decisions

**Input mapping (scope change)**

- The player uses 12 fixed keys mapped to pitch classes (`MIDI pitch mod 12`).
- The original MIDI pitch is kept for playback. No octave folding, no global transposition, no Shift.
- Files are not rejected only because they exceed two octaves.
- A wrong key plays the input pitch class in the target note's octave (Context-aware Octave).

**Conversion rules**

- Track selection: built-in songs use a preassigned melody track. Uploaded songs use a selected track, excluding drum tracks.
- Notes with the same start time and the same pitch class are grouped into one game note with several sounds.
- When notes with different pitch classes start together, the highest note is kept.
- MVP uses tap notes only. Duration is used only for audio length.

**Data model**

- `GameNote` stores pitch class, input key, start time, and a `sounds` array of original pitches.
- Times are stored in seconds, matching `@tonejs/midi` and `AudioContext.currentTime`.
- Charts are stored at 1× speed. Playback speed is applied at play time.
- Per-play judgment state (`NoteState`) is kept separate from chart data, so a retry only resets state.
- Each stored chart has a chart version, so charts can be regenerated when the conversion changes.
- Module functions return "success + data" or "failure + reason" instead of throwing.

**Upload validation**

- Validation checks the MIDI format itself, not only the file extension.
- Initial limits: 5 MB file size, 10-minute song length.

### Rationale

- Pitch class mapping keeps the original melody and supports the full MIDI range with 12 keys, which is simpler for beginners than switching octaves.
- Grouping same-pitch-class notes avoids requiring the same key twice at the same moment.
- Keeping one melody track and reducing chords keeps the game playable on a computer keyboard and avoids keyboard rollover limits.
- Storing charts at 1× speed lets one stored chart serve all eight speeds.

### Open Questions

- Threshold values for chord complexity and note density in upload validation.

**Status:** Proposed

PR #40 merged MIDI conversion for issue #8. Upload validation (issue #9) was excluded by the scope decision in issue #58. TODO(verify): Confirm whether the full proposal was accepted before that scope change.


## Falling Notes and Song Clock (#23)

- Seven white-key lanes span the canvas. Narrow pink blocks for black keys are centered on the corresponding boundaries.
- One song clock reads monotonic seconds from `performance.now() / 1000`. Tests inject a time source. Each frame derives note positions from song time, including after a background tab resumes. The clock provides one completion signal.
- The clock starts at -2 seconds to give the first note a full approach. A block's leading edge reaches the yellow line at its start time. Its visible length uses the longest sound in the group. Judgment still uses the note start time.
- The built-in song loader uses the assigned melody track and creates fresh note states on each play. Issue #23 used test MIDI files while the built-in songs from issue #17 were pending (merged in PR #48). In development mode, the play loader can still use `tests/test-midi/basic-melody.mid` when a built-in MIDI is missing.

## Play Keyboard and Input (#24)

- The keyboard uses DOM elements beneath the falling-note canvas. Seven equal-width white keys align with the lane centers, and five black keys overlay the matching lane boundaries. Physical key labels come from the shared mapping. English note names are enabled by default and controlled by one `showNoteNames` value.
- Each play session exposes `onNoteOn` with an unsubscribe function. It publishes the pitch class and current song-clock time in seconds once per new press, including negative lead-in times and excluding inputs at or after the song ends. MVP tap notes use a note-on event only.
- Cmd, Ctrl, and Alt combinations are ignored on keydown. Keyup still releases held keys. Window blur, a hidden document, and leaving or finishing the play screen release all held keys.


## Credits

- Open credits inside the existing settings overlay. Returning to settings reuses its controls
  and keeps the underlying screen in place.
- Display direct runtime dependencies and the bundled font. Record development dependencies in
  [Third-Party Licenses](third-party-licenses.md).
- Use [Default Songs](default-songs.md) for composition titles, composer credits, and public-domain
  status. Use the full Minuet title in credits and the shorter catalog title during play.

## Result Screen Display

- Use the built-in title for the navigation song ID. If the result is missing, display an
  unavailable message with TITLE and SONG SELECT actions.
- FAIL displays “Ended after 8 misses.” and “Here is your record up to that point.”
- Show each judgment as a share of recorded judgments, including only judgments made before
  failure. Multiply each share by ten and round once to get the number of filled cells. Fill
  at least one cell for a positive count and none for zero. Place the exact count beside each bar.
- Display the supplied accuracy with one decimal place. An empty record has three empty bars,
  zero counts, and 0.0% accuracy.

## Gameplay Judgment and HUD

- A key press without a judgment target plays a sound and highlights the key. Score, combo,
  judgment counts, lives, and accuracy are unaffected. This applies during lead-in as well.
  A note within the existing judgment window can still be judged before time zero.
- Judge each key press once and use the chosen note for audio. Input and frame misses update the
  same note states used for rendering. Both use the same score, combo, counts, and lives path.
  Note blocks keep falling after judgment and disappear once fully below the lanes. Missed blocks
  are dimmed for the rest of their fall.
- Process overdue notes before checking the clock end signal. The eighth Miss triggers failure
  immediately. Otherwise, the song clock determines completion. Stop frames, input, and audio
  before delivering the result once. Retry reloads fresh note states and starts a new play state.
- Show each judgment for 600 ms, replacing it on the next judgment. Use green for Perfect,
  white for Good, and pink for Miss. Show the white combo label at two or more. Display 24
  progress cells driven by song time and eight indicators for remaining lives.
- Pass the summary as `FINISH.result`. The temporary result screen and #28 read
  `NavState.result`. Leaving the result screen clears the summary. Retry keeps the song ID.

## Default Song Tempos and MIDI Generation

- **Twinkle Twinkle Little Star (100 BPM)** uses a common moderate tempo for the children's song.
- **Jingle Bells (120 BPM)** uses a common lively tempo for the chorus.
- **Ode to Joy (120 BPM)** uses the upper end of the 100–120 BPM range for single-line piano versions. Beethoven's marking is half note = 80.
- **Greensleeves (120 BPM)** suits the ballad's slow character. The previous 160 BPM caused some adjacent judgment windows to overlap.
- **Minuet in G major (120 BPM)** sits within the moderate minuet range of about 110–130 BPM.

The earlier Greensleeves and Minuet MIDI files came from the Mutopia Project. The team now generates all five files from explicit note lists so the default collection has a repeatable build and consistent MIDI metadata. The regeneration preserves the melody lines already in the repository and omits LilyPond and Mutopia text. See [Default Songs](default-songs.md) for the arrangement provenance and regeneration command.