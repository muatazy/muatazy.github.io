// SI units. Shared by the offline demo and the Node test suite.
(function (root) {
  'use strict';
  function range(value, min, max) {
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError('Value outside the simulation domain');
    }
  }

  // Exact constant-speed solution, starting at (0,0) and facing east.
  function drive(left, right, track, duration) {
    range(left, -2, 2);
    range(right, -2, 2);
    range(track, 0.1, 2);
    range(duration, 0.01, 30);
    const v = (left + right) / 2;
    const omega = (right - left) / track;
    // Keep the angular separation small even when tracing multiple circles.
    const n = Math.max(200, Math.ceil(Math.abs(omega) * duration / 0.04));
    const points = [];
    for (let i = 0; i <= n; ++i) {
      const t = duration * i / n;
      const yaw = omega * t;
      const a = yaw / 2;
      const chord = v * t * (Math.abs(a) < 1e-5 ? 1 - a * a / 6 : Math.sin(a) / a);
      points.push({ t, x: chord * Math.cos(a), y: chord * Math.sin(a), yaw });
    }
    return { points, v, omega, distance: Math.abs(v) * duration };
  }

  // 1 kg mass, viscous damping 1 N s/m, unit position step, no integral windup in saturation.
  function pid(kp, ki, kd, dt = 0.01) {
    range(kp, 0, 40);
    range(ki, 0, 15);
    range(kd, 0, 12);
    range(dt, 0.001, 0.02);
    const n = Math.round(8 / dt);
    if (Math.abs(n * dt - 8) > 1e-10) throw new RangeError('dt must divide eight seconds');
    let x = 0, v = 0, integral = 0, peak = 0, iae = 0, saturated = 0;
    const points = [{ t: 0, x, v }];
    for (let i = 1; i <= n; ++i) {
      const error = 1 - x;
      const trial = integral + ki * error * dt;
      const command = kp * error + trial - kd * v;
      const force = Math.max(-6, Math.min(6, command));
      if ((command - force) * error <= 0) integral = trial;
      if (force !== command) saturated++;
      iae += Math.abs(error) * dt;
      // Semi-implicit Euler: update velocity before position.
      v += (force - v) * dt;
      x += v * dt;
      peak = Math.max(x, peak);
      points.push({ t: i * dt, x, v, force });
    }
    return { points, iae, overshoot: 100 * Math.max(0, peak - 1), error: 1 - x, saturated };
  }
  const api = { drive, pid };
  if (typeof module !== 'undefined') module.exports = api;
  else root.models = api;
})(globalThis);
