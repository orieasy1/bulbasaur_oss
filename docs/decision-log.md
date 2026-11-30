# Decision log

Record important decisions here: scope changes, technology choices, interface agreements, and reviews that changed the result. Newest entries go at the top.

| Date | Decision | Related issue / PR | Notes |
|---|---|---|---|
| 2026-11-30 | Proposed Tone.PolySynth for the MVP and Tone.Sampler with Salamander piano samples as a later upgrade | #6 | Pending team confirmation of perceived delay |
| 2026-11-27 | Proposed TypeScript and Vite as the initial technology stack | #ISSUE_NUMBER | Pending team approval |
| 2026-11-19 | Adopted collaboration rules (CONTRIBUTING.md) and repository setup | - | Initial setup |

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

### Team Approval

- [ ] Review the candidate technology stacks.
- [ ] Confirm team experience with the proposed technologies.
- [ ] Agree on the final technology stack at a team meeting.

**Status:** Proposed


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

Background accompaniment is not needed for the MVP. The melody track is not played automatically, and a speed change only rescales note start times and durations, so pitch does not change. This is a design-based conclusion and has not been tested.

### Volume Control

A 0-100 slider can be connected to `Tone.Destination.volume`, which uses decibels. In the experiment the slider was mapped to -40..0 dB (0 = mute) and changed the volume while playing. The final mapping curve is decided in the implementation issue (I-24).

### Audio Source and Licenses

| Item | Used when | License | Obligation |
|---|---|---|---|
| Tone.js | MVP | MIT | Keep the license notice and list it in README |
| Salamander Grand Piano v3 (Alexander Holm) | Only if Tone.Sampler is adopted | CC BY 3.0 Unported | Credit the author, name the license with a link, and note any changes |

Sources: github.com/Tonejs/Tone.js, github.com/sfzinstruments/SalamanderGrandPiano, creativecommons.org/licenses/by/3.0/

If the sampler is adopted, both licenses apply, and both must be listed in README (Third-Party Materials) and on the Credits screen.

Not verified: the license and modification status of the Salamander subset hosted at `tonejs.github.io/audio/salamander/`, and the actual sample size and load time.

### Verification

- Experimental page: `piano-test.html` (Tone.PolySynth, volume slider, Shift = one octave higher).
- Author: sound plays on key press and the volume slider changes the volume while playing. Browser and audio device: Edge, speakers. Perceived delay: immediate
- Tone.Sampler was not tested.
- To run: `npm ci`, `npm run dev`, then open `http://localhost:5173/piano-test.html`.

**Status:** Proposed