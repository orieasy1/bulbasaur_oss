# KeyFall Manual Test Checklist (#31)

- Date:
- Tester:
- Browser and version:
- OS:
- Audio output: Built-in laptop speakers
- Commit hash:

From the repository root, install dependencies with `npm ci`, start the app with
`npm run dev`, and open the URL printed by Vite. Use the laptop's built-in speakers
for every audio check. Record Pass or Fail for each item and add reproduction details
for failures. Stop the development server after the run.

The eight groups below follow the implemented MVP flow and the supplied #58 scope.
The original #58 group labels and #31 acceptance criteria were unavailable during
preparation, so the headings are provisional.

## 1. Launch and title

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 1.1 | Open the app in a fresh browser tab. Click START and wait for the song list. | The title fits the viewport, START responds once, and the song selection screen opens. | | |
| 1.2 | Reload the app. On the title screen, open SETTINGS and click CLOSE. | Settings opens over the title and closes back to it. START is still usable. | | |

Covered by [tests/integration/navigationAndSpeed.test.ts](../tests/integration/navigationAndSpeed.test.ts) for navigation state.

## 2. Song selection

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 2.1 | From the title click START. Select Twinkle Twinkle Little Star, Jingle Bells, Ode to Joy, Greensleeves, and Minuet in G major in order. | All five are present, the selection indicator moves, and the title, details, and preview match each selected song. | | |
| 2.2 | Use Tab to focus the list, then use Up and Down. Change songs rapidly and press Enter. | Navigation stops at the first and last rows. The latest preview matches the selection, and Enter opens play options for that song. | | |
| 2.3 | Narrow the viewport to about 375 CSS pixels. Open the settings gear and close it. | The list and preview stack, the page scrolls, and focus returns to the gear. | | |

Covered by [tests/songSelection.test.ts](../tests/songSelection.test.ts) and [tests/songPreview.test.ts](../tests/songPreview.test.ts) for selection and preview data.

## 3. Play options and speed

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 3.1 | From Song Selection, choose Twinkle and click PLAY THIS SONG. Select 0.5x and click START PLAY. Repeat with 2x. | The speed selection and HUD match. Notes visibly fall more slowly at 0.5x and more quickly at 2x. | | |
| 3.2 | In Play Options inspect the key guide, use SONG SELECT, and reopen options. | The key guide identifies the white and black playing keys. Back returns to the song list. | | |

Covered by [tests/playOptions.test.ts](../tests/playOptions.test.ts) and [tests/integration/navigationAndSpeed.test.ts](../tests/integration/navigationAndSpeed.test.ts) for navigation, speed, and real-time judgment windows.

## 4. Gameplay and audio

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 4.1 | Start Twinkle, Jingle Bells, and Ode to Joy in turn. Play their opening notes; hold and release a playing key on one run. | The HUD names the correct song. Notes fall and the matching keys highlight. Each press produces sound through the built-in speakers; a held voice releases on key-up. | | |
| 4.2 | Start Greensleeves and then Minuet in G major. Reach a pink black-key note in each song and play the matching key. At 1x the first examples are G-sharp (I) near 8.75 seconds and F-sharp (U) near 4.25 seconds of song time. | The black-key lane and key highlight match the note, and sound and judgment occur on the corresponding key. | | |
| 4.3 | In Gameplay, hit two notes on time, then hit slightly late, press a wrong key within a note's window, and deliberately let a note pass. Press a key well outside any note window. | Perfect is green, Good white, and Miss pink. Combo appears from 2. Score uses two decimals, each Miss removes a life, and a targetless press leaves the score and lives alone. Judged notes keep falling, with Miss notes dimmed. | | |
| 4.4 | Watch the HUD at countdown, during play, and near the end. Switch tabs during an active run, then return. | Progress advances during play. Tab switching releases held notes and pauses gameplay. | | |

Covered by [tests/integration/gameplay.test.ts](../tests/integration/gameplay.test.ts), [tests/playHud.test.ts](../tests/playHud.test.ts), and [tests/playScreenAudio.test.ts](../tests/playScreenAudio.test.ts) for gameplay state, HUD values, and audio calls.

## 5. Pause and resume

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 5.1 | During gameplay press Space, wait, and press playing keys. Click RESUME and press keys again during the countdown. | Pause freezes notes, progress, and score. Keys during pause or countdown do not play or judge notes. After 3-2-1, the song resumes from the same position. | | |
| 5.2 | Pause again. Try START OVER, then on a separate pause try SONG SELECT. | START OVER restarts the same song and speed with fresh state. SONG SELECT returns to selection. | | |
| 5.3 | Pause and open SETTINGS, then CREDITS. Press Space, enter << SETTINGS, click CLOSE, and click RESUME. | Space does not resume behind the overlay. Closing returns to the paused screen, and RESUME continues the same session. | | |

Covered by [tests/pause.test.ts](../tests/pause.test.ts) and [tests/integration/navigationAndSpeed.test.ts](../tests/integration/navigationAndSpeed.test.ts) for clock and navigation behavior. Keyboard blocking is checked here in the browser.

## 6. Results and retry

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 6.1 | Complete a song, using a slower speed if helpful. Compare the final HUD score with the result. | Green COMPLETE appears with the song title, score, exact judgment counts, colored bars, and accuracy. | | |
| 6.2 | Start a song and do not press any keys. After FAIL, click RETRY. | Pink FAIL appears after the eighth missed note, with eight Misses and no extra results. RETRY keeps song and speed, resets the HUD, and makes the notes playable again. | | |
| 6.3 | On separate result screens, click TITLE and SONG SELECT. At a narrow width, check the result panel and all buttons. | Each button opens the named screen. Results stack on narrow screens without clipping the actions. | | |

Covered by [tests/integration/gameplay.test.ts](../tests/integration/gameplay.test.ts), [tests/integration/navigationAndSpeed.test.ts](../tests/integration/navigationAndSpeed.test.ts), and [tests/resultDisplay.test.ts](../tests/resultDisplay.test.ts).

## 7. Settings and persistence

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 7.1 | In SETTINGS set volume to 0 and NOTE NAMES to OFF. Start a song and press a playing key. Raise volume again and switch NOTE NAMES back ON during a paused run. | Volume 0 is silent. The key still reacts. With volume restored, the key is audible after resuming. The note names follow the toggle. | | |
| 7.2 | Set a nondefault volume and turn note names off. Reload the page and reopen settings. | Volume and note-name values persist. The on-screen values match the saved ones. | | |
| 7.3 | Open SETTINGS from Play Options and use Tab and Shift+Tab through its controls. Click CLOSE. | Both directions stay inside the overlay. Closing returns to Play Options without starting gameplay. | | |

Covered by [tests/settings.test.ts](../tests/settings.test.ts) for invalid or corrupt storage and [tests/integration/settingsAndScope.test.ts](../tests/integration/settingsAndScope.test.ts) for restoring settings after reloading the module.

## 8. Credits

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| 8.1 | In SETTINGS click CREDITS. Read TEAM, LIBRARIES, and SONGS. Tab to the song list and scroll to its end. | All three team members, both runtime libraries, the font license, and all five song credits are accessible. Minuet uses its full title in credits. | | |
| 8.2 | Use Tab and Shift+Tab in Credits, click << SETTINGS, then CLOSE. Repeat at narrow width. | Focus stays inside Credits and returns to the CREDITS button in Settings. All panels are accessible on a narrow viewport. | | |

Covered by [tests/credits.test.ts](../tests/credits.test.ts) and [tests/integration/settingsAndScope.test.ts](../tests/integration/settingsAndScope.test.ts) for source data.

## Scope Check

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| S.1 | Use the normal app flow from the title through Song Selection, Play Options, Results, and Credits. | The app offers only the five built-in MIDI songs. No UPLOAD MIDI button or MY UPLOADS section is available in the app flow. | | |
| S.2 | Run `rg -in 'upload\|indexeddb\|background[- ]playback\|bluetooth' src/ README.md docs/` and review the hits. | Record source and documentation remnants separately from live features and historical decisions. Existing hits include UI sample copy, a source type and comment, and planned features in the docs. | | |
| S.3 | Confirm the OS audio output used during every gameplay check. | Built-in laptop speakers are selected throughout. | | |

Covered by [tests/integration/settingsAndScope.test.ts](../tests/integration/settingsAndScope.test.ts) for the five-song inventory. The source-text scan is a separate audit.

## Final Verification

| ID | Procedure | Expected result | Result (Pass/Fail) | Notes |
| --- | --- | --- | --- | --- |
| F.1 | Run `npm run typecheck`, `npm test`, and `npm run build`. | Each command exits successfully. | | |
| F.2 | Review the PR's CI status and the Results and Notes columns above. | CI reports a passing `test` job. Every manual item has a recorded result, and every failure has reproduction notes. | | |
