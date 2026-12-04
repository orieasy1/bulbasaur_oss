/** All times are in seconds (matches @tonejs/midi and AudioContext.currentTime). */

/** Success with data, or failure with a reason. Modules return this instead of throwing. */
export type Result<T> = { ok: true; value: T } | { ok: false; reason: string };

/** One original MIDI note sounded when a game note is hit. */
export interface MidiSound {
  pitch: number; // MIDI pitch, integer 0-127
  duration: number; // seconds, > 0
  velocity: number; // 0-1
}

/** One note the player must hit. Notes with the same start time and pitch class are grouped. */
export interface GameNote {
  id: number; // unique within a song
  pitchClass: number; // integer 0-11 (0 = C)
  key: string; // KeyboardEvent.code, e.g. "KeyA"
  startTime: number; // seconds at 1x speed, when the note reaches the judgment line
  sounds: MidiSound[]; // at least one
}

/** A chord tone that is not played by the player; the game plays it as background audio. */
export interface BackgroundNote {
  pitch: number; // MIDI pitch, integer 0-127
  startTime: number; // seconds at 1x speed
  duration: number; // seconds, > 0
  velocity: number; // 0-1
}

export interface TrackInfo {
  index: number; // track number in the MIDI file
  name: string;
  noteCount: number;
  isDrum: boolean;
}

export interface Song {
  id: string;
  title: string;
  source: 'default' | 'uploaded';
  notes: GameNote[]; // sorted by startTime, 1x speed
  duration: number; // seconds at 1x speed
  tracks: TrackInfo[]; // all tracks in the file
  melodyTrack: number; // index of the track converted to notes
}

export type Judgment = 'perfect' | 'good' | 'miss';

export interface JudgmentResult {
  noteId: number;
  type: Judgment;
  timeDiff: number; // seconds, input time minus note time (negative = early)
}

/** Per-play state of one note, kept separate from the song so a retry only resets this. */
export interface NoteState {
  noteId: number;
  status: 'pending' | Judgment;
}

export interface JudgmentCounts {
  perfect: number;
  good: number;
  miss: number;
}

export interface PlayState {
  score: number; // >= 0, shown with 2 decimals
  combo: number; // integer >= 0
  counts: JudgmentCounts;
  lives: number; // integer 0-8, starts at 8, one per miss; the song fails when it reaches 0 (the 8th miss)
}

export interface GameResult {
  outcome: 'complete' | 'fail';
  score: number;
  accuracy: number; // 0-100, formula is defined in the result issue (I-12, #13)
  counts: JudgmentCounts;
}

export type PlaybackSpeed = 0.25 | 0.5 | 0.75 | 1 | 1.25 | 1.5 | 1.75 | 2;

export interface Settings {
  volume: number; // integer 0-100, default 70
  showNoteNames: boolean; // default true
  speed: PlaybackSpeed; // default 1
} //데이터가 어떤 모양이어야하는지 적어둔 양식