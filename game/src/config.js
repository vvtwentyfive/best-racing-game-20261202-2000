// Harbor Kart Rush — every tuning number and colour in one place.
// The world is measured in pixels; the camera shows a fixed 1280x720 logical view.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const TOTAL_LAPS = 3;
export const FIELD_SIZE = 8;

export const TRACK = {
  halfWidth: 86,
  kerbWidth: 10,
  sampleStep: 14,
};

export const CAR = {
  length: 34,
  width: 18,
  radius: 15,
  accel: 210,
  brake: 340,
  reverseMax: 70,
  maxSpeed: 335,
  offRoadMax: 150,
  drag: 0.55,
  grip: 7.5,
  driftGrip: 2.1,
  steerRate: 2.9,
  kmhPerPx: 0.55,
};

export const AI = {
  lookahead: 130,
  rubberBand: 0.22,
  brakeLookahead: 210,
};

export const COUNTDOWN_SECONDS = 3.4;
export const SMOKE_POOL = 240;

export const PALETTE = {
  grass: '#3f8f46',
  grassDark: '#357c3c',
  sand: '#d9c48f',
  asphalt: '#4a4f57',
  asphaltEdge: '#3c4046',
  kerbRed: '#d8443c',
  kerbWhite: '#f2f2f2',
  line: '#e8e8e8',
  hudPanel: 'rgba(12,16,22,0.78)',
  hudText: '#f5f7fa',
  hudMuted: '#aeb8c6',
  hudAccent: '#ffd23e',
  water: '#3e7cb1',
  dock: '#8a6b4a',
};

export const CAR_COLORS = [
  { body: '#e63b2e', trim: '#ffd23e', name: 'YOU' },
  { body: '#2e7de6', trim: '#ffffff', name: 'Milo' },
  { body: '#37b24d', trim: '#10240f', name: 'Sana' },
  { body: '#f59f00', trim: '#3a2a00', name: 'Bram' },
  { body: '#9775fa', trim: '#ffffff', name: 'Ivy' },
  { body: '#f06595', trim: '#3a0a1e', name: 'Nora' },
  { body: '#22b8cf', trim: '#062a30', name: 'Finn' },
  { body: '#e9ecef', trim: '#212529', name: 'Otto' },
];

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'harbor-kart-rush.best-lap';
