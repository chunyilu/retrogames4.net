// Avengers: Doomsday — High-Detail 16-Bit Arcade Art Asset Loader
// Graceful, idempotent loader safe in both Browser and Node environments.

export const ASSET_MANIFEST = {
  stage1_bg: './assets/bg/stage1_bg.jpg',
  stage2_bg: './assets/bg/stage2_bg.jpg',
  stage3_bg: './assets/bg/stage3_bg.jpg',
  stage4_bg: './assets/bg/stage4_bg.jpg',
  campfire_bg: './assets/bg/campfire_bg.jpg',
  map_bg: './assets/bg/map_bg.jpg',
  portrait_shangchi: './assets/portraits/shangchi.jpg',
  portrait_sentinel_omega: './assets/portraits/sentinel_omega.jpg',
  portrait_doctor_doom: './assets/portraits/doctor_doom.jpg',
};

const _cache = new Map();
const _total = Object.keys(ASSET_MANIFEST).length;
let _loaded = 0;
let _settled = 0;
let _loadPromise = null;

export function loadAssets() {
  if (_loadPromise) return _loadPromise;

  if (typeof Image === 'undefined') {
    _settled = _total;
    _loadPromise = Promise.resolve();
    return _loadPromise;
  }

  const entries = Object.entries(ASSET_MANIFEST);
  const promises = entries.map(([key, src]) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      _loaded += 1;
      _settled += 1;
      resolve();
    };
    img.onerror = () => {
      _settled += 1;
      resolve();
    };
    _cache.set(key, img);
    img.src = src;
  }));

  _loadPromise = Promise.all(promises).then(() => undefined);
  return _loadPromise;
}

export function getAsset(key) {
  const img = _cache.get(key);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function getLoadProgress() {
  return {
    loaded: _loaded,
    total: _total,
    ready: _settled >= _total,
  };
}
