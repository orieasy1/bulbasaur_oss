# KeyFall Manual Test Checklist (#31)

- Date:
- Tester:
- Browser and version:
- OS:
- Audio output: Built-in laptop speakers
- Commit hash:

## #31 Acceptance Criteria

### 01 Core (Week 14 MVP)

| # | Acceptance criterion | Automated test | Manual checklist item |
| --- | --- | --- | --- |
| 01 | The following user flow works correctly: Title → Song Selection → Gameplay → Result → RETRY. | [`tests/integration/navigationAndSpeed.test.ts`](../tests/integration/navigationAndSpeed.test.ts) — carries a real session result through the app rules and clears it on every exit | 5.1, 6.2, 7.1, 6.6 |
| 02 | All five built-in songs can be played from beginning to end. | [`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — completes $id with every real MIDI note judged Perfect | 6.7 |
| 03 | Notes fall in the correct lanes, including black-key notes on lane boundaries. | [`tests/noteGeometry.test.ts`](../tests/noteGeometry.test.ts) — places white notes at lane centers and black notes on boundaries | 6.4 |
| 04 | Each key plays a sound while held and stops when released; a correct key plays the note's original pitch. | [`tests/piano.test.ts`](../tests/piano.test.ts) — holds a group at its original velocities and releases only the selected key<br>[`tests/playScreenAudio.test.ts`](../tests/playScreenAudio.test.ts) — uses the MIDI pitch and octave for %s | 4.1, 4.2 |
| 05 | Judgment feedback, combo, score (000.00 PT), progress bar, and lives update during play. | [`tests/playHud.test.ts`](../tests/playHud.test.ts) — renders score, remaining lives, and progress from lead-in to song end<br>[`tests/playHud.test.ts`](../tests/playHud.test.ts) — replaces judgment feedback immediately and hides it 600 ms after the latest judgment | 6.5 |
| 06 | A key press with no judgment target does not count as a Miss. | [`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — scores mixed input against the real melody and preserves lives for a targetless key | 3.1 |
| 07 | The eighth Miss triggers the FAIL result screen. | [`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — fails without input on the eighth overdue MIDI note and delivers the result once | 6.6 |
| 08 | Completing a song shows the COMPLETE result screen, and the score, counts, and accuracy match the final HUD values. | [`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — scores mixed input against the real melody and preserves lives for a targetless key<br>[`tests/resultDisplay.test.ts`](../tests/resultDisplay.test.ts) — shows the completion title, success style, message, song, and formatted score | 6.7, 6.8 |
| 09 | RETRY resets the score, combo, remaining lives, and note states. | [`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — retries the same song and speed with fresh play and note states | 6.6 |
| 10 | TITLE and SONG SELECT on the result screen open the matching screens. | [`tests/integration/navigationAndSpeed.test.ts`](../tests/integration/navigationAndSpeed.test.ts) — carries a real session result through the app rules and clears it on every exit | 6.9 |

### 02 Full Features (Week 15)

| # | Acceptance criterion | Automated test | Manual checklist item |
| --- | --- | --- | --- |
| 11 | The following user flow works correctly: Song Selection → Play Options → Gameplay. | [`tests/integration/navigationAndSpeed.test.ts`](../tests/integration/navigationAndSpeed.test.ts) — carries a real session result through the app rules and clears it on every exit | 6.2, 7.1 |
| 12 | The selected playback speed is correctly applied during gameplay, and RETRY keeps the same speed. | [`tests/integration/navigationAndSpeed.test.ts`](../tests/integration/navigationAndSpeed.test.ts) — keeps real-time judgment windows and uses the MIDI timeline at $speed x<br>[`tests/integration/gameplay.test.ts`](../tests/integration/gameplay.test.ts) — retries the same song and speed with fresh play and note states | 7.1, 6.6 |
| 13 | The countdown runs before play starts and before play resumes. | [`tests/pause.test.ts`](../tests/pause.test.ts) — counts 3, 2, 1, then ends after 3 seconds (countdown calculation) | 7.3 |
| 14 | Gameplay can be paused, volume can be adjusted through the settings overlay, and gameplay can then be resumed from the same position. | [`tests/integration/navigationAndSpeed.test.ts`](../tests/integration/navigationAndSpeed.test.ts) — preserves clock position and judgments across paused frames then accepts the next real note (clock and judgments) | 7.4 |
| 15 | Switching to another browser tab during play opens the pause screen. | — | 7.5 |
| 16 | The settings overlay opens from the title, song selection, play options, and pause screens, and CLOSE returns to the same screen. | — | 7.6 |
| 17 | Volume and note-name display persist after refreshing the page. A volume of 0 mutes the first key. | [`tests/integration/settingsAndScope.test.ts`](../tests/integration/settingsAndScope.test.ts) — restores saved mute and note-name settings after reloading the storage module<br>[`tests/piano.test.ts`](../tests/piano.test.ts) — plays a group at one instant and applies mute across playback sessions | 7.9, 7.10 |
| 18 | The credits view opens from the settings overlay, shows the team, all five built-in songs, and the libraries and font used in the project, and << SETTINGS returns to the settings. | [`tests/credits.test.ts`](../tests/credits.test.ts) — lists Team Bulbasaur members and their student IDs in display order<br>[`tests/credits.test.ts`](../tests/credits.test.ts) — matches the declared runtime dependencies, their locked versions, and installed licenses<br>[`tests/credits.test.ts`](../tests/credits.test.ts) — credits Press Start 2P under the bundled SIL OFL notice<br>[`tests/credits.test.ts`](../tests/credits.test.ts) — matches the five built-in songs to their documented titles, sources, and status | 7.11, 7.12 |
| 19 | Opening settings and credits while paused does not restart the song. | — | 7.8 |

### Scope Check

| # | Acceptance criterion | Automated test | Manual checklist item |
| --- | --- | --- | --- |
| 20 | No MIDI upload button, uploaded-song section, or upload-related text appears anywhere in the app. | — | S.1, S.2 |
| 21 | The README and docs describe only the final scope in #58. | — | S.3 |

### Final Verification

| # | Acceptance criterion | Automated test | Manual checklist item |
| --- | --- | --- | --- |
| 22 | The final submission version passes the required CI `test` check. | — | F.1, F.2 |
| 23 | All items in `docs/manual-checklist.md` have been verified on the final submission version. | — | 8.1, F.3 |

From the repository root, install dependencies with `npm ci`, start the app with
`npm run dev`, and open the URL printed by Vite. Use the laptop's built-in speakers
for every audio check. Record Pass or Fail for each item and add reproduction details
for failures. Stop the development server after the run.

## 1. Project base (#2, #3, #4, #5, #6, #7)

Covered by [tests/smoke.test.ts](../tests/smoke.test.ts) and [tests/dependencies.test.ts](../tests/dependencies.test.ts). Verify setup and CI in F.1–F.2.

## 2. Song data (#8, #17)

Covered by [tests/defaultSongs.test.ts](../tests/defaultSongs.test.ts) and [tests/integration/settingsAndScope.test.ts](../tests/integration/settingsAndScope.test.ts). Check the visible catalog in 6.1 and play all five songs in 6.7.

## 3. Game rules (#10, #11, #12, #13)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 3.1 | After the 3-2-1 countdown, during the early note lead-in, press a playing key while the nearest note is still well outside its judgment window. Compare the HUD before and after. | The key can sound and highlight. Score, combo, and lives stay the same, and no Miss appears. | |  |

Covered by [tests/keyMapping.test.ts](../tests/keyMapping.test.ts), [tests/judgment.test.ts](../tests/judgment.test.ts), [tests/scoring.test.ts](../tests/scoring.test.ts), and [tests/result.test.ts](../tests/result.test.ts).

## 4. Sound (#42, #25)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 4.1 | Start Twinkle, Jingle Bells, and Ode to Joy in turn. Play the opening notes through the built-in laptop speakers. On one run, hold a playing key and release it after the sound starts. | Each pressed playing key sounds. The held sound sustains and releases when the key is lifted. | |  |
| 4.2 | Start Twinkle at 1x. Press A as the first C note reaches the line. Compare the pitch with C4 from the built-in MIDI using a tuner or reference tone. | The correct key plays the original C4 pitch. | |  |

Covered by [tests/piano.test.ts](../tests/piano.test.ts) and [tests/playScreenAudio.test.ts](../tests/playScreenAudio.test.ts) for audio calls and target pitches.

## 5. Screen flow and shared UI (#14, #18, #19)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 5.1 | Open the app in a fresh browser tab. Click START and wait for the song list. | The title fits the viewport, START responds once, and the song selection screen opens. | |  |

Covered by [tests/integration/navigationAndSpeed.test.ts](../tests/integration/navigationAndSpeed.test.ts) for navigation state and [tests/uiSegments.test.ts](../tests/uiSegments.test.ts) for shared segment behavior.

## 6. Game screens (#23, #24, #20, #26, #28)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 6.1 | From the title click START. Select Twinkle Twinkle Little Star, Jingle Bells, Ode to Joy, Greensleeves, and Minuet in G major in order. | All five are present, the selection indicator moves, and the title, details, and preview match each selected song. | |  |
| 6.2 | Use Tab to focus the list, then use Up and Down. Change songs rapidly and press Enter. | Navigation stops at the first and last rows. The latest preview matches the selection, and Enter opens play options for that song. | |  |
| 6.3 | Narrow Song Selection to about 375 CSS pixels. Scroll through the song list and preview. | The list and preview stack and remain accessible by scrolling. | |  |
| 6.4 | Start Greensleeves and then Minuet in G major. Reach a pink black-key note in each song and play the matching key. At 1x the first examples are G-sharp (I) near 8.75 seconds and F-sharp (U) near 4.25 seconds of song time. | White-key notes fall in lane centers. The pink black-key notes center on lane boundaries and highlight and sound the matching key when played. | |  |
| 6.5 | In Gameplay, hit two notes on time, hit one slightly late, press a wrong key in a note window, then let one note pass. Watch progress from the countdown through play. | Perfect is green, Good white, and Miss pink. Combo appears from 2. Score follows the 000.00 PT format. Each Miss removes one life. Progress advances during play. Judged notes keep falling, with Miss notes dimmed. | |  |
| 6.6 | Start a song at a nondefault speed and do not press any keys. After FAIL, click RETRY and check the HUD speed. | Pink FAIL appears after the eighth missed note, with eight Misses and no extra results. RETRY keeps song and speed, resets the HUD, and makes the notes playable again. | |  |
| 6.7 | From Song Selection, play Twinkle Twinkle Little Star, Jingle Bells, Ode to Joy, Greensleeves, and Minuet in G major to the end. Use a slower speed if needed and record each outcome. | Each song starts with the correct title and can reach the green COMPLETE screen. | |  |
| 6.8 | On a completed run, record the final HUD score and tally Perfect, Good, and Miss feedback. Compare the result screen score and counts with the recording and tally. Use the tally to calculate accuracy as (5 × Perfect + 3 × Good) ÷ (5 × total judgments) × 100, rounded to one decimal place. | The result score matches the HUD score. Counts match the recorded judgments, and accuracy matches the tally-based calculation. | | The HUD does not display aggregate counts or accuracy. Record this discrepancy when assessing criterion 08 as written. |
| 6.9 | On separate result screens, click TITLE and SONG SELECT. At a narrow width, check the result panel and all buttons. | Each button opens the named screen. Results stack on narrow screens without clipping the actions. | |  |

Covered by [tests/songSelection.test.ts](../tests/songSelection.test.ts), [tests/songPreview.test.ts](../tests/songPreview.test.ts), [tests/playHud.test.ts](../tests/playHud.test.ts), and [tests/resultDisplay.test.ts](../tests/resultDisplay.test.ts).

## 7. Play control and settings (#43, #27, #15, #29, #22, #30)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 7.1 | From Song Selection, choose Twinkle and click PLAY THIS SONG. Select 0.5x and click START PLAY. Repeat with 2x. | The speed selection and HUD match. Notes visibly fall more slowly at 0.5x and more quickly at 2x. | |  |
| 7.2 | In Play Options inspect the key guide, use SONG SELECT, and reopen options. | The key guide identifies the white and black playing keys. Back returns to the song list. | |  |
| 7.3 | Click START PLAY and watch the countdown. In Gameplay press Space, wait, press playing keys, then click RESUME and press playing keys during the second countdown. | 3-2-1 runs before starting and before resuming. Keys are blocked during pause and countdown. Notes, progress, and score freeze and resume from the same position. | |  |
| 7.4 | During a song, pause with Space. Note a visible note position and the progress bar. Open SETTINGS, adjust volume, click CLOSE, then click RESUME. | The PAUSE screen stays open after CLOSE. The song resumes from the same position after the countdown, and the new volume is audible. | |  |
| 7.5 | While a note is held during active play, switch browser tabs and return. | The held sound releases and the PAUSE overlay is visible on return. | |  |
| 7.6 | Open SETTINGS from the title, Song Selection, Play Options, and PAUSE in separate runs. Click CLOSE each time. | The settings overlay opens from all four screens and closes back to the same screen without advancing the flow. | |  |
| 7.7 | Pause again. Try START OVER, then on a separate pause try SONG SELECT. | START OVER restarts the same song and speed with fresh state. SONG SELECT returns to selection. | |  |
| 7.8 | Pause and open SETTINGS, then CREDITS. Press Space, click << SETTINGS, click CLOSE, and click RESUME. | Space does not resume behind the overlay. Closing returns to the paused screen, and RESUME continues the same session. | |  |
| 7.9 | Set volume to 0 and NOTE NAMES to OFF in SETTINGS and reload. Start a song without changing its volume. After the countdown, press the first matching key. Pause, restore volume and turn NOTE NAMES back ON, then resume. | The first key is silent and can still be judged. Note names start hidden, then reappear, and keys are audible after the volume is restored. | |  |
| 7.10 | Set a nondefault volume and turn note names off. Reload the page and reopen settings. | Volume and note-name values persist. The on-screen values match the saved ones. | |  |
| 7.11 | In SETTINGS click CREDITS. Read TEAM, LIBRARIES, and SONGS. Tab to the song list and scroll to its end. | All three team members, both runtime libraries, the font license, and all five song credits are accessible. Minuet uses its full title in credits. | |  |
| 7.12 | Use Tab and Shift+Tab in Credits, click << SETTINGS, then CLOSE. Repeat at narrow width. | Focus stays inside Credits and returns to the CREDITS button in Settings. All panels are accessible on a narrow viewport. | |  |
| 7.13 | Open SETTINGS from Play Options and use Tab and Shift+Tab through its controls. Click CLOSE. | Both directions stay inside the overlay. Closing returns to Play Options without starting gameplay. | |  |

Covered by [tests/playOptions.test.ts](../tests/playOptions.test.ts), [tests/pause.test.ts](../tests/pause.test.ts), [tests/settings.test.ts](../tests/settings.test.ts), and [tests/credits.test.ts](../tests/credits.test.ts).

## 8. Final check (#31)

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 8.1 | Record the final submission commit hash at the top of this document. Run all applicable numbered checks against that version and complete Final Verification. | The commit tested matches the final submission. Every applicable check has a recorded result and each failure has reproduction notes. | |  |

## Scope Check

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| S.1 | Use the normal app flow from the title through Song Selection, Play Options, Gameplay, Results, Settings, and Credits. | Only the five built-in songs are offered. No MIDI upload controls, uploaded-song section, or upload-related text is visible. | |  |
| S.2 | Inspect the separate UI sample (`/ui-sample.html`). Run `rg -in upload src/` and distinguish visible copy from types and comments. | Record any visible upload text or controls and flag remaining source references for follow-up. | | Known remnants for follow-up: upload strings in `src/ui/sample.ts`, the upload example comment in `src/ui/components.ts`, and `'uploaded'` in `src/types/game.ts`. The UI sample is a separate entry point. |
| S.3 | Review README.md and docs against the #58 final scope. Check current feature descriptions and distinguish historical decisions. | Current descriptions match the final scope. Record any stale claims as discrepancies. | | Known discrepancies for follow-up: README plans for MIDI upload and “Every key press shows a result.”; background playback in `docs/module-interfaces.md`. Historical decision-log entries can remain. |
| S.4 | Confirm the OS audio output used during every gameplay check. | Built-in laptop speakers are selected throughout. | |  |

Covered by [tests/integration/settingsAndScope.test.ts](../tests/integration/settingsAndScope.test.ts) for the five-song inventory.

## Final Verification

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| F.1 | Run `npm run typecheck`, `npm test`, and `npm run build`. | Each command exits successfully. | |  |
| F.2 | On the final submission PR, compare the commit hash with the checklist and inspect the required CI `test` check. | The required `test` check passes on that commit. | |  |
| F.3 | Review Pass/Fail and Notes for all checklist items against the final commit hash. | Each item has a result and each failure has reproduction notes. | |  |
