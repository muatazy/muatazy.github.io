// Shared deterministic image generator and pixel-only inference. No camera access.
(function (root) {
  'use strict';
  const size = 96;
  const clip = value => Math.round(Math.min(255, Math.max(0, value)));

  function random(seed) {
    // Avalanche consecutive IDs before the first draw. Without this step an
    // LCG would generate almost identical exposures for adjacent fixtures.
    let x = seed >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    x ^= x >>> 16;
    return () => {
      x = (Math.imul(1664525, x) + 1013904223) >>> 0;
      return x / 4294967296;
    };
  }

  // Both labels in a pair share the same geometry, lighting and noise.
  function scene(seed, solid, light = 1, shift = 0, glare = 0) {
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff ||
        typeof solid !== 'boolean' ||
        ![light, shift, glare].every(Number.isFinite) ||
        light < .15 || light > 2 || Math.abs(shift) > 20 || glare < 0 || glare > 1) {
      throw new RangeError('Invalid synthetic scene');
    }
    const rnd = random(seed);
    const cx = 47.5 + shift + 4 * (rnd() - .5), cy = 47.5 + 4 * (rnd() - .5);
    const radius = 32 + 4 * rnd(), hole = 10 + 5 * rnd();
    const angle = 2 * Math.PI * rnd();
    const ax = Math.cos(angle), ay = Math.sin(angle);
    const metal = 119 + 60 * rnd(), floor = 23 + 22 * rnd();
    const pixels = new Uint8Array(size * size);
    for (let y = 0; y < size; ++y) {
      for (let x = 0; x < size; ++x) {
        const dx = x - cx, dy = y - cy;
        const r = Math.sqrt(dx * dx + dy * dy);
        const projection = dx * ax + dy * ay;
        const directional = projection / Math.max(r, .5);
        const grain = (rnd() + rnd() - 1) * 16;
        let value = floor + ((y % 4) - 2) * 1.5;
        if (r <= radius) {
          value = metal * (.73 + .52 * directional ** 2) + 8 * Math.cos(2.6 * r);
          if (r > radius - 2) value = metal * (.85 + .72 * directional);
          else if (r > radius - 3) value *= .55;
          if (!solid) {
            if (r < hole) value = floor * .78;
            else if (r < hole + 2) value = metal * (.8 - .68 * directional);
          }
        } else if ((dx - 2) ** 2 + (dy - 3) ** 2 < (radius + 1) ** 2) {
          value *= .32;
        }
        // A narrow reflection on the imaginary camera cover can cross the bore.
        const flare = glare * 200 * Math.exp(-((projection / 7) ** 2));
        pixels[y * size + x] = clip(light * (value + grain + flare) + 10 * (rnd() - .5));
      }
    }
    return pixels;
  }

  // Sample fixed regions in the fixture frame. No access to generator parameters.
  function features(pixels) {
    if (!(pixels instanceof Uint8Array) || pixels.length !== size * size) {
      throw new TypeError('Expected a 96 by 96 grayscale byte array');
    }
    let center = 0, rim = 0, c = 0, r = 0;
    for (let y = 21; y < 75; ++y) {
      for (let x = 21; x < 75; ++x) {
        const d2 = (x - 47.5) ** 2 + (y - 47.5) ** 2;
        const value = pixels[y * size + x];
        if (d2 <= 8 ** 2) { center += value; c++; }
        if (d2 >= 20 ** 2 && d2 <= 26 ** 2) { rim += value; r++; }
      }
    }
    return [center / c, rim / r];
  }

  function predict(pixels, model) {
    const [center, rim] = features(pixels);
    const z = model.bias + center * model.weights[0] + rim * model.weights[1];
    const score = 1 / (1 + Math.exp(-z));
    return {center, rim, fixed: center >= model.fixed, ratio: center >= model.ratio * rim,
            learned: score >= .5, score};
  }

  const api = { size, scene, features, predict, random };
  if (typeof module !== 'undefined') module.exports = api;
  else root.inspection = api;
})(globalThis);
