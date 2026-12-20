export const GAME_W = 480;
export const GAME_H = 270;
export const BELT_TOP = 142;
export const BELT_BOTTOM = 246;
export const GRAVITY = 0.42;
export const FIXED_DT = 1 / 60;

export const STATES = {
  TITLE: 'TITLE',
  SELECT: 'SELECT',
  MAP: 'MAP',
  PLAYING: 'PLAYING',
  BONUS: 'BONUS',
  PAUSED: 'PAUSED',
  STAGE_CLEAR: 'STAGE_CLEAR',
  CONTINUE: 'CONTINUE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
};

export const HERO_IDS = ['cap', 'shangchi', 'thing', 'cyclops'];

export const ENEMY_IDS = [
  'doombot',
  'striker',
  'phalanx',
  'drone',
  'acolyte',
  'sentinel',
  'thief_magic',
  'thief_food',
];

export const BOSS_IDS = [
  'doombot_prime',
  'sentinel_omega',
  'haazareth_coven',
  'doctor_doom',
];

export const MOUNT_IDS = ['war_rhino', 'hover_bike', 'flame_mech'];

export const PICKUP_IDS = [
  'magic_orb',
  'food_small',
  'food_medium',
  'food_large',
  'score_gem',
];

export const PROP_IDS = [
  'crate',
  'barrel',
  'plasma_cell',
  'urn',
  'stasis_conduit',
];
