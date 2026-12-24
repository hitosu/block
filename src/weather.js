// The camera carries the same weather through block transitions.
export function weather(rng = Math.random) {
  const phases = [0.07, 0.36, 0.88, 0.42, 0];
  let previous = 0,
    now = 0,
    from = 0.48,
    target = 0.48;
  let start = 0,
    transition = 1,
    next = 6,
    phase = 0;
  let strike = -Infinity,
    earliest = 120 + rng() * 65,
    thunderAt = Infinity;
  let fogFrom = 0.1,
    fogTarget = 0.1,
    fogStart = 0,
    fogDuration = 1,
    nextFog = 15 + rng() * 30;
  const state = { fog: 0.1, rain: from, flash: 0, direction: 0 };
  return (time) => {
    now += Math.max(0, time - previous);
    previous = time;
    if (now >= next) {
      from = target;
      const base = phases[phase];
      target = base === 0 ? 0 : base + rng() * 0.12;
      // Only a downpour can turn into a cloudburst.
      if (base === 0.88 && rng() < 0.1) target = 2.6;
      phase = (phase + 1) % phases.length;
      start = now;
      // A cloudburst crosses several ordinary rain levels. Give that larger
      // change proportionally more time, even on the shortest random roll.
      transition = Math.max(10 + rng() * 7, 11 * Math.abs(target - from));
      next = now + transition + 9 + rng() * 18;
    }
    // Mist drifts on a separate clock. A thick bank always clears before another.
    if (now >= nextFog) {
      fogFrom = fogTarget;
      fogTarget =
        fogFrom < 0.3 && rng() < 0.16 ? 0.65 + rng() * 0.35 : rng() * 0.21;
      fogStart = now;
      fogDuration = 17 + rng() * 22;
      nextFog =
        now +
        fogDuration +
        (fogTarget > 0.3 ? 6 + rng() * 12 : 25 + rng() * 55);
    }
    const f = Math.min(1, (now - fogStart) / fogDuration);
    state.fog = fogFrom + (fogTarget - fogFrom) * f * f * (3 - 2 * f);
    const u = Math.min(1, (now - start) / transition);
    state.rain = from + (target - from) * u * u * (3 - 2 * u);
    if (state.rain >= 0.84 && now >= earliest) {
      strike = now;
      earliest = now + 120 + rng() * 125;
      state.direction = rng() * Math.PI * 2;
      thunderAt = now + 1.1 + rng() * 2.1;
    }
    const age = now - strike;
    state.flash = age < 0.55 ? Math.exp(-6 * age) * (1 - age / 0.55) : 0;
    state.thunder = now >= thunderAt && now - thunderAt < 1;
    if (state.thunder) thunderAt = Infinity;
    return state;
  };
}
