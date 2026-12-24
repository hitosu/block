import cameraTick from "./audio/tick.mp3";
import shutter from "./audio/shutter.mp3";
import tuning from "./audio/tune.mp3";
import broadcast from "./audio/broadcast.mp3";
import crystal from "./audio/crystal.mp3";
import bass from "./audio/bass.mp3";
import pad from "./audio/pad.mp3";
import { recordSound } from "./records.js";
import { shopAt } from "./shopAt.js";
import { ambience, rooms, streetClips, kitchen, dispenser } from "./foley.js";
const { rainfall, murmur, taxi, scooter, cycle, metro, chime, sole, heel } =
  streetClips;

// Start only the current room. A fast turn or a door transition can
// change tenants while the first two buffers are still decoding.
function roomMix() {
  let current,
    nextUpdate = 0;
  async function start(room) {
    const [main, support, rate, balance] = rooms[room.shop.key];
    const buffers = await Promise.all([decode(main), decode(support)]);
    if (current !== room) return;
    const now = audio.currentTime;
    const filter = audio.createBiquadFilter();
    const pan = audio.createStereoPanner();
    const gain = audio.createGain();
    gain.gain.value = 0;
    filter.Q.value = 0.35;
    filter.connect(pan).connect(gain).connect(master);
    room.gain = gain.gain;
    room.cutoff = filter.frequency;
    room.pan = pan.pan;
    room.sources = buffers.map((buffer, i) => {
      const source = audio.createBufferSource();
      const level = audio.createGain();
      source.buffer = buffer;
      source.loop = true;
      // Different cycle lengths keep the two layers from repeating in sync.
      source.playbackRate.value = i ? 1.27 - rate * 0.28 : rate;
      level.gain.value = (i ? balance : 1) / Math.hypot(1, balance);
      source.connect(level).connect(filter);
      source.start(now, Math.random() * buffer.duration);
      return source;
    });
    nextUpdate = 0;
  }
  return (shop, now, playing) => {
    if (shop !== current?.shop) {
      if (current?.sources) {
        current.gain.setTargetAtTime(0, now, 0.14);
        for (const source of current.sources) source.stop(now + 0.85);
      }
      current = shop ? { shop } : undefined;
      if (current) start(current).catch(console.warn);
    }
    if (!current?.gain || now < nextUpdate) return;
    nextUpdate = now + 0.08;
    const { entry, normal } = shop;
    const outside = Math.max(
      0,
      (listener.position.x - entry.x) * normal.x +
        (listener.position.z - entry.z) * normal.z,
    );
    const proximity = Math.max(0, 1 - outside / 1.5);
    current.gain.setTargetAtTime(
      proximity * (playing ? 0.06 : 0.18),
      now,
      playing ? 0.08 : 0.23,
    );
    current.cutoff.setTargetAtTime(950 + 5200 * proximity, now, 0.12);
    current.pan.setTargetAtTime(
      spatial(shop.host ?? entry).pan * 0.48,
      now,
      0.1,
    );
  };
}

function streetMix() {
  const bus = audio.createGain();
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  bus.gain.value = 0;
  bus.connect(filter).connect(master);
  const events = [
    [taxi, 0.105],
    [scooter, 0.078],
    [cycle, 0.085],
    [metro, 0.068],
  ];
  let nextPass = audio.currentTime + 7,
    previous,
    sheltered;
  function loop(url, volume) {
    const level = audio.createGain();
    level.gain.value = volume;
    level.connect(bus);
    decode(url)
      .then((buffer) => {
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(level);
        source.start(0, Math.random() * buffer.duration);
      })
      .catch(console.warn);
    return level.gain;
  }
  loop(rainfall, 0.095);
  const voices = loop(murmur, 0);
  const strides = new WeakMap();
  let nextStep = 0,
    nextChime = 0,
    nextCrowdUpdate = 0;
  return (inside, now, walkers, shop) => {
    if (now >= nextCrowdUpdate) {
      nextCrowdUpdate = now + 0.12;
      let density = 0,
        closest = 16,
        walker,
        foot;

      for (const person of walkers) {
        const dx = listener.position.x - person.x;
        const dz = listener.position.z - person.z;
        const distance2 = dx * dx + dz * dz;
        density += Math.max(0, 1 - distance2 / 64);
        if (!person.streetWalking || distance2 >= 16 || inside) {
          strides.delete(person);
          continue;
        }
        const phase = Math.floor(person.pace * 1.52);
        const previousStep = strides.get(person);
        strides.set(person, phase);
        if (
          previousStep !== undefined &&
          phase !== previousStep &&
          distance2 < closest
        ) {
          closest = distance2;
          walker = person;
          foot = phase % 2 ? sole : heel;
        }
      }
      if (walker && now >= nextStep) {
        nextStep = now + 0.17;
        localClip(foot, walker, 0.057).catch(console.warn);
      }
      const volume = 0.105 + 0.066 * Math.min(1, density / 3);
      voices.setTargetAtTime(volume, now, 0.85);
    }
    if (inside !== sheltered) {
      if (
        inside &&
        sheltered === false &&
        now >= nextChime &&
        shop.format === "market" &&
        listener.position.distanceToSquared(shop.entry) < 9
      ) {
        nextChime = now + 5;
        localClip(chime, shop.entry, 0.083).catch(console.warn);
      }
      sheltered = inside;
      bus.gain.setTargetAtTime(inside ? 0.23 : 1, now, 0.38);
      filter.frequency.setTargetAtTime(inside ? 860 : 6900, now, 0.28);
    }
    if (inside || now < nextPass) return;
    const choices = events.filter(([url]) => url !== previous);
    const [url, volume] = choices[Math.floor(Math.random() * choices.length)];
    previous = url;
    nextPass = now + 11 + Math.random() * 15;
    decode(url)
      .then((buffer) => {
        if (!active || sheltered) return;
        const source = audio.createBufferSource(),
          pan = audio.createStereoPanner(),
          gain = audio.createGain();
        source.buffer = buffer;
        source.playbackRate.value = 0.94 + Math.random() * 0.12;
        const side =
          (Math.random() < 0.5 ? -1 : 1) * (url === metro ? 0.28 : 0.76);
        pan.pan.setValueAtTime(side, audio.currentTime);
        pan.pan.linearRampToValueAtTime(
          -side,
          audio.currentTime + buffer.duration / source.playbackRate.value,
        );
        gain.gain.value = volume;
        source.connect(pan).connect(gain).connect(bus);
        source.start();
      })
      .catch(console.warn);
  };
}
// A slow electric piano line. Schedule from the audio clock so uneven
// rendering never plays a backlog of notes after a pause.
function nightMusic() {
  const level = audio.createGain();
  level.gain.value = 0;
  level.connect(master);
  const chords = [
    [38, 53, 57, 60, 64],
    [34, 53, 57, 62, 65],
    [41, 52, 57, 60, 67],
    [36, 52, 55, 62, 64],
    [38, 53, 57, 60, 65],
    [31, 53, 58, 62, 69],
    [34, 53, 57, 60, 62],
    [33, 52, 55, 61, 64],
  ];
  const phrases = [
    [69, 0, 72, 0, 0, 76, 74, 0],
    [0, 0, 69, 0, 65, 0, 0, 0],
    [67, 0, 69, 72, 0, 0, 0, 0],
    [0, 67, 0, 64, 0, 62, 0, 0],
    [0, 0, 65, 0, 69, 0, 72, 0],
    [74, 0, 0, 0, 70, 0, 69, 0],
    [0, 65, 0, 0, 62, 0, 60, 0],
    [61, 0, 64, 0, 0, 0, 0, 0],
  ];
  function key(midi, at, duration, gain, pan) {
    const stereo = audio.createStereoPanner();
    stereo.pan.value = pan;
    stereo.connect(level);
    for (const [ratio, strength, tail] of [
      [1, 1, 1],
      [2.006, 0.21, 0.32],
    ]) {
      const tone = audio.createOscillator(),
        envelope = audio.createGain();
      tone.frequency.value = 440 * 2 ** ((midi - 69) / 12) * ratio;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(gain * strength, at + 0.024);
      envelope.gain.exponentialRampToValueAtTime(0.00001, at + duration * tail);
      tone.connect(envelope).connect(stereo);
      tone.start(at);
      tone.stop(at + duration * tail + 0.01);
    }
  }
  const step = 30 / 76;
  let tick = 0,
    at = audio.currentTime + 0.12,
    previous;
  return (now, inside, record) => {
    const target = record ? 0 : inside ? 0.65 : 1;
    if (target !== previous) {
      level.gain.setTargetAtTime(target, now, target < previous ? 0.1 : 0.55);
      previous = target;
    }
    if (at < now) at = now + 0.03;
    while (at < now + 0.45) {
      const bar = Math.floor(tick / 8) % chords.length,
        beat = tick % 8;
      const chord = chords[bar];
      if (!beat) {
        key(chord[0], at, 3.6, 0.023, 0);
        for (let i = 1; i < 5; i++)
          key(chord[i], at + i * 0.032, 3.9, 0.012, (i - 2.5) * 0.25);
      }
      const pitch = phrases[bar][beat];
      if (pitch && (tick < 64 || beat % 2 === 0))
        key(pitch, at, 2.25, 0.032, 0.14);
      if (tick >= 64 && beat % 2 === 1)
        key(chord[1 + (beat >> 1)], at, 1.6, 0.016, -0.28);
      tick = (tick + 1) % 128;
      at += step;
    }
  };
}
let street, score;
const clips = new Map();
function decode(url) {
  if (!clips.has(url))
    clips.set(
      url,
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((data) => audio.decodeAudioData(data)),
    );
  return clips.get(url);
}
let cats = [],
  rumble;
export function trackCats(sprites) {
  cats = sprites;
}

// The same short sine syllables as dialogue, with a rising and falling glide.
const pitches = [392, 329.63, 440, 369.99];
function meow(p, voice, output = master) {
  const root = pitches[voice] * (0.94 + Math.random() * 0.12);
  const pace = 0.85 + Math.random() * 0.36;
  const crest = 1.16 + Math.random() * 0.24;
  const tail = 0.57 + Math.random() * 0.32;
  note(p, root * 0.78, 0.24 * pace, 0.058, "sine", 0, 1.4, output);
  note(p, root * crest, 0.44 * pace, 0.079, "sine", 0.094 * pace, tail, output);
  note(
    p,
    root * crest * 2,
    0.26 * pace,
    0.008 + voice * 0.002,
    "sine",
    0.094 * pace,
    tail,
    output,
  );
  if (Math.random() < 0.44)
    note(
      p,
      root * crest * tail,
      0.19 * pace,
      0.034,
      "sine",
      0.29 * pace,
      1.14,
      output,
    );
}

// Two close pitches beat together to form the trill. Keep the oscillators
// phase-continuous while changing pitch and breath rate between phrases.
function makePurr() {
  const gain = audio.createGain(),
    pan = audio.createStereoPanner();
  gain.gain.value = 0;
  gain.connect(pan).connect(master);
  const tones = [1, 0.58, 0.17].map((level) => {
    const osc = audio.createOscillator(),
      mix = audio.createGain();
    mix.gain.value = level;
    osc.connect(mix).connect(gain);
    osc.start();
    return osc;
  });
  return { gain, pan, tones };
}
function catPurring() {
  const now = performance.now(),
    t = audio.currentTime;
  let nearest,
    level = 0;
  for (const cat of cats) {
    const pet = cat.userData.purrUntil > now;
    if (!pet && cat.userData.action !== "sleep") continue;
    const d = cat.position.distanceTo(listener.position);
    const volume = pet
      ? 0.049 * Math.max(0, 1 - d / 5.5)
      : 0.024 * Math.max(0, 1 - d / 3.4) ** 1.5;
    if (volume > level) {
      nearest = cat;
      level = volume;
    }
  }
  if (!nearest) {
    if (rumble?.cat) {
      rumble.gain.gain.setTargetAtTime(0, t, 0.085);
      rumble.cat = null;
    }
    return;
  }
  const v = (rumble ??= makePurr());
  const pet = nearest.userData.purrUntil;
  if (v.cat !== nearest || v.pet !== pet || t >= v.next) {
    const hz = pitches[cats.indexOf(nearest)] * (0.36 + Math.random() * 0.04);
    const pulse = 17 + Math.random() * 8;
    v.cat = nearest;
    v.pet = pet;
    v.start = t;
    v.next = t + 0.58 + Math.random() * 0.52;
    v.bend = 0.88 + Math.random() * 0.21;
    v.tones.forEach((osc, i) => {
      const pitch = [hz, hz + pulse, 2 * hz][i];
      osc.frequency.cancelScheduledValues(t);
      osc.frequency.setTargetAtTime(pitch, t, 0.036);
      osc.frequency.setTargetAtTime(pitch * v.bend, t + 0.25, 0.18);
    });
  }
  const x = nearest.position.x - listener.position.x,
    z = nearest.position.z - listener.position.z,
    yaw = listener.rotation.y;
  v.pan.pan.setTargetAtTime(
    (x * Math.cos(yaw) - z * Math.sin(yaw)) / (Math.hypot(x, z) + 0.5),
    t,
    0.04,
  );
  const breath =
    0.74 + 0.26 * Math.sin((2 * Math.PI * (t - v.start)) / (v.next - v.start));
  v.gain.gain.setTargetAtTime(level * breath, t, 0.065);
}
async function localClip(url, point, volume, duration = Infinity, delay = 0) {
  const buffer = await decode(url);
  if (!active || !listener) return;
  const { pan, level } = spatial(point);
  if (!level) return;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  const stereo = audio.createStereoPanner();
  source.buffer = buffer;
  source.playbackRate.value = 0.92 + Math.random() * 0.16;
  gain.gain.value = volume * level;
  stereo.pan.value = pan;
  source.connect(gain).connect(stereo).connect(master);
  const start = audio.currentTime + delay;
  if (buffer.duration / source.playbackRate.value > duration) {
    gain.gain.setValueAtTime(gain.gain.value, start + duration - 0.06);
    gain.gain.linearRampToValueAtTime(0, start + duration);
  }
  source.start(start);
  if (Number.isFinite(duration)) source.stop(start + duration);
}

// Follow simulation time so pauses and queued orders cannot replay earlier cues.
const cookingProgress = new WeakMap();
function kitchenSounds(shop, now) {
  const sounds = kitchen.get(shop.id);
  if (!sounds) return;
  const cafe = shop.kind === "cafe";
  const elapsed = cafe ? shop.task?.elapsed : shop.refill || undefined;
  const end = cafe ? 3 : 3.5;
  if (elapsed == null || elapsed >= end) {
    cookingProgress.delete(shop);
    return;
  }
  const previous = cookingProgress.get(shop) ?? -1;
  cookingProgress.set(shop, elapsed);
  const times = cafe ? [0, 1.03, 2.42] : [0.32, 1.48, 2.96];
  for (let i = 0; i < times.length; i++) {
    const at = times[i];
    if (
      elapsed < at ||
      elapsed - at > 0.3 ||
      (previous <= elapsed && previous >= at)
    )
      continue;
    const point = shop.cookPosition ?? shop.host;
    if (listener.position.distanceToSquared(point) > 36) return;
    localClip(sounds[i], point, 0.39, end - elapsed).catch(console.warn);
    lastEvent = now;
  }
}

async function nearbySound(shop) {
  const urls = ambience[shop.id];
  const index = shop.soundIndex ?? Math.floor(Math.random() * urls.length);
  const url = urls[index];
  if (shop.display) {
    if (!shop.display.plan)
      soundEvent(shop.display.point, "installation", shop.exhibit);
    return;
  }
  shop.soundIndex =
    (index + 1 + Math.floor(Math.random() * (urls.length - 1))) % urls.length;
  const buffer = await decode(url);
  if (!active || !listener) return;
  const x = shop.host.x - listener.position.x,
    z = shop.host.z - listener.position.z;
  const d = Math.hypot(x, z);
  if (d > 6.8) return;
  const source = audio.createBufferSource(),
    gain = audio.createGain(),
    pan = audio.createStereoPanner();
  source.buffer = buffer;
  // Per-shop pitch and room colour keep shared recordings distinct.
  source.playbackRate.value = 0.86 + ((shop.id * 17) % 31) * 0.01;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1400 + ((shop.id * 37) % 72) * 58;
  const yaw = listener.rotation.y;
  pan.pan.value = (x * Math.cos(yaw) - z * Math.sin(yaw)) / (d + 0.5);
  gain.gain.value = 0.13 * (1 - d / 6.8) ** 1.4;
  source.connect(filter).connect(gain).connect(pan).connect(master);
  source.start();
}
import { brightness, shops } from "./shops.js";
let audio,
  master,
  roomTone,
  fightBus,
  active,
  nextDrop = 0,
  listener,
  rain,
  hum,
  next = 0,
  lastEvent = -Infinity;
export function toggleSound(on) {
  active = on;
  if (!on) stopMarch();
  if (on) {
    next = 0;
    nextDrop = 0;
  }
  if (!audio) {
    audio = window.cityAudio ?? new AudioContext();
    master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);
    fightBus = audio.createGain();
    fightBus.gain.value = 2.5;
    fightBus.connect(master);
    street = streetMix();
    roomTone = roomMix();
    score = nightMusic();
    const buf = audio.createBuffer(1, audio.sampleRate * 13, audio.sampleRate);
    const samples = buf.getChannelData(0);
    let low = 0;
    for (let i = 0; i < samples.length; i++) {
      const n = Math.random() - 0.5;
      low = 0.968 * low + 0.032 * n;
      samples[i] =
        low *
        (0.39 +
          0.07 * Math.sin((4 * Math.PI * i) / samples.length) +
          0.04 * Math.sin((10 * Math.PI * i) / samples.length));
    }
    rain = audio.createGain();
    const src = audio.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const high = audio.createBiquadFilter(),
      soft = audio.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 130;
    high.Q.value = 0.45;
    soft.type = "lowpass";
    soft.frequency.value = 980;
    soft.Q.value = 0.48;
    rain.gain.value = 0;
    src.connect(high).connect(soft).connect(rain).connect(master);
    src.start();
    const buzz = audio.createOscillator();
    buzz.type = "sine";
    buzz.frequency.value = 106;
    hum = audio.createGain();
    hum.gain.value = 0;
    buzz.connect(hum).connect(master);
    buzz.start();
  }
  master.gain.cancelScheduledValues(audio.currentTime);
  master.gain.setTargetAtTime(
    active ? 0.57 : 0,
    audio.currentTime,
    active ? 0.22 : 0.032,
  );
  if (active) audio.resume();
  else
    setTimeout(() => {
      if (!active) audio.suspend();
    }, 180);
}
const fightRange = 10;
function spatial(p, output) {
  const x = p.x - listener.position.x,
    z = p.z - listener.position.z,
    d = Math.hypot(x, z),
    yaw = listener.rotation.y;
  return {
    pan: (x * Math.cos(yaw) - z * Math.sin(yaw)) / (d + 0.5),
    level: Math.max(0, 1 - d / (output === fightBus ? fightRange : 6.5)) ** 2,
  };
}

// A short breath of noise through a moving band, softened at both ends.
let breath;
function hiss(p) {
  if (!breath) {
    breath = audio.createBuffer(
      1,
      Math.ceil(audio.sampleRate * 0.5),
      audio.sampleRate,
    );
    const samples = breath.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain(),
    pan = audio.createStereoPanner(),
    at = audio.currentTime,
    length = 0.19 + Math.random() * 0.14,
    mix = spatial(p, fightBus);
  src.buffer = breath;
  filter.type = "bandpass";
  filter.Q.value = 1.65;
  filter.frequency.setValueAtTime(4400 + Math.random() * 1300, at);
  filter.frequency.exponentialRampToValueAtTime(2100, at + length);
  pan.pan.value = mix.pan;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(0.105 * mix.level, at + 0.025);
  gain.gain.linearRampToValueAtTime(0, at + length);
  src.connect(filter).connect(gain).connect(pan).connect(fightBus);
  src.start(at, Math.random() * 0.15, length);
}
// A sustained, wavering version of each cat's two-part meow.
function yowl(p, voice) {
  const mix = spatial(p, fightBus),
    pan = audio.createStereoPanner();
  pan.pan.value = mix.pan;
  pan.connect(fightBus);
  const root = pitches[voice] * (0.97 + Math.random() * 0.06);
  const t = audio.currentTime;
  for (const partial of [1, 2]) {
    const osc = audio.createOscillator(),
      env = audio.createGain();
    osc.type = partial === 1 ? "triangle" : "sine";
    const level = mix.level * (partial === 1 ? 0.122 : 0.024);
    for (let i = 0; i <= 96; i++) {
      const u = i / 96;
      const pitch =
        0.81 +
        0.57 * Math.sin(Math.PI * u) +
        0.11 * Math.sin(10 * u + voice) +
        0.042 * Math.sin((69 + voice * 3) * u);
      osc.frequency.linearRampToValueAtTime(
        root * partial * pitch,
        t + 1.96 * u,
      );
    }
    env.gain.setValueAtTime(0, t);
    for (const [at, gain] of [
      [0.1, 1],
      [0.72, 0.75],
      [1, 0.33],
      [1.19, 1],
      [1.77, 0.72],
      [1.96, 0],
    ])
      env.gain.linearRampToValueAtTime(level * gain, t + at);
    osc.connect(env).connect(pan);
    osc.start(t);
    osc.stop(t + 1.97);
  }
}
function note(
  p,
  hz,
  duration,
  volume,
  wave = "sine",
  delay = 0,
  bend = 1,
  output = master,
) {
  if (!active || !listener) return;
  const mix = spatial(p, output);
  if (!mix.level) return;
  const t = audio.currentTime + delay;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    pan = audio.createStereoPanner();
  pan.pan.value = mix.pan;
  o.type = wave;
  o.frequency.setValueAtTime(hz, t);
  if (bend !== 1)
    o.frequency.exponentialRampToValueAtTime(hz * bend, t + duration * 0.55);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume * mix.level, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.00001, t + duration);
  o.connect(g).connect(pan).connect(output);
  o.start(t);
  o.stop(t + duration + 0.01);
}
// Non-harmonic partials decay independently after an impact.
function strike(p, frequency, level, decay, delay = 0) {
  const f = frequency * (0.95 + Math.random() * 0.1);
  for (const [ratio, gain, tail] of [
    [1, 1, 1],
    [1.58, 0.39, 0.52],
    [2.73, 0.25, 0.27],
    [3.91, 0.11, 0.12],
  ]) {
    note(p, f * ratio, decay * tail, level * gain, "sine", delay);
  }
}
// Each stand has one playback channel, including while its files decode.
const channels = new WeakMap();
async function playStand(p, type, d) {
  const previous = channels.get(d);
  if (previous) for (const source of previous) source.stop();
  const sources = [];
  channels.set(d, sources);
  const radio = type === "receiver";
  if (radio && d.pick !== 1) return;
  const clips = radio
    ? [[tuning, 0, 0.85, 0, 0.24], [broadcast, (d.frequency ?? 2) * 4, 4, 0.85, 0.48]]
    : [[[crystal, bass, pad][d.pick], 0, 5, 0, 0.48]];
  const buffers = await Promise.all(clips.map(([url]) => decode(url)));
  if (!active || !listener || channels.get(d) !== sources) return;
  const { pan, level } = spatial(p);
  const start = audio.currentTime;
  clips.forEach(([, offset, duration, delay, volume], i) => {
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const stereo = audio.createStereoPanner();
    const at = start + delay;
    source.buffer = buffers[i];
    stereo.pan.value = pan;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume * level, at + 0.015);
    gain.gain.setValueAtTime(volume * level, at + duration - 0.08);
    gain.gain.linearRampToValueAtTime(0, at + duration);
    source.connect(gain).connect(stereo).connect(master);
    source.start(at, offset, duration);
    sources.push(source);
  });
}

export function soundEvent(p, type, cat) {
  const fighting =
    type === "yowl" ||
    type === "hiss" ||
    type === "swat" ||
    type === "fightMeow";
  if (
    !active ||
    !listener ||
    listener.position.distanceToSquared(p) > (fighting ? fightRange ** 2 : 30)
  )
    return;
  lastEvent = audio.currentTime;
  if (type === "shutter" || type === "cameraTick") {
    const snap = type === "shutter";
    localClip(snap ? shutter : cameraTick, p, snap ? 1.15 : 0.25).catch(console.warn);
    return;
  }
  if (type === "patch" || type === "receiver") {
    playStand(p, type, cat).catch(console.warn);
    if (type === "patch" || cat.pick === 1) return;
    type = "demo";
  }
  if (type === "guitar") {
    const { selected: index, beat } = cat;
    const riff = [
      [0, 7, 12, 14, 19, 16],
      [12, 10, 7, 10, 12, 15, 12],
      [0, 0, 3, 0, 5, 6, 5],
      [0, 7, 11, 14, 18, 19],
    ][index];
    const root = [164.81, 146.83, 82.41, 110][index];
    riff.forEach((step, i) => {
      const f = root * 2 ** (step / 12),
        at = (i * beat) / 1000;
      const sustain = i === riff.length - 1 ? 1.25 : 0.55;
      note(p, f, sustain, 0.105, "triangle", at);
      note(
        p,
        f * 1.003,
        sustain * 0.72,
        index === 2 ? 0.054 : 0.022,
        "sawtooth",
        at,
      );
      note(p, f * 3, 0.14, 0.036, "sine", at);
      if (index === 2) note(p, f * 1.5, 0.34, 0.045, "square", at);
      if (index === 3) note(p, f * 2, 0.7, 0.042, "sine", at + 0.21);
    });
    return;
  }
  if (type === "demo") {
    const { tile, count } = cat;
    const f = [
      880, 392, 196, 740, 165, 262, 1120, 440, 330, 1230, 294, 554, 784, 659,
      587, 330,
    ][tile];
    if (tile === 9 || tile === 0) {
      strike(p, f, 0.06, 1.2);
      strike(p, f * 1.12, 0.048, 0.9, 0.15);
    } else if (tile === 6) {
      // Prime the shutter during the countdown so it fires on the exposure.
      decode(shutter).catch(console.warn);
    } else if (tile === 5 || tile === 10 || tile === 7) {
      const notes = [
        [0, 4, 7, 12, 7, 4],
        [12, 10, 7, 3, 0, 7],
        [0, 5, 9, 14, 12, 9],
        [7, 12, 10, 3, 5, 7],
      ][count % 4];
      notes.forEach((n, i) =>
        note(
          p,
          f * 2 ** (n / 12),
          0.5,
          0.066,
          tile === 5 ? "triangle" : "sine",
          i * (tile === 7 ? 0.25 : 0.14),
        ),
      );
    } else note(p, f, 0.7, 0.07, "triangle", 0, 1 + (count % 3) * 0.45);
  } else if (type === "press") {
    for (let i = 0; i < 4; i++)
      strike(p, i === 3 ? 216 : 318, 0.035, 0.14, i * 0.35);
  } else if (type === "cloth") {
    strike(p, 768, 0.014, 0.11);
    strike(p, 1014, 0.012, 0.14, 0.09);
  } else if (type === "installation") {
    const tunes = [
      [392, 587, 784, 988],
      [1150, 145, 220],
      [340, 489, 620],
      [349, 440, 523, 659],
      [633, 503, 392, 311],
    ];
    tunes[cat].forEach((hz, i) =>
      note(
        p,
        hz,
        cat === 1 ? 0.068 : 0.33,
        0.034,
        cat === 1 ? "triangle" : "sine",
        i * (cat === 1 ? 0.052 : 0.118),
        [1.01, 0.55, 1.63, 0.96, 0.78][cat],
      ),
    );
  } else if (type === "melody") {
    for (const [i, hz] of [
      293.66, 369.99, 440, 554.37, 493.88, 440,
    ].entries()) {
      note(p, hz, 0.5, 0.05, "triangle", i * 0.19);
      note(p, hz / 2, 0.56, 0.025, "sine", i * 0.19);
    }
  } else if (type === "arcade") {
    // Two chiptune attacks and a ringing upper partial.
    if (Math.random() < 0.2) {
      note(p, 932.33, 0.105, 0.056, "square");
      note(p, 1396.91, 0.49, 0.084, "triangle", 0.086);
      note(p, 2793.82, 0.24, 0.024, "sine", 0.086);
      return;
    }
    const game = cat ?? 0;
    const tune = [
      [0, 3, 7, 10],
      [19, 12, 0],
      [7, 11, 14],
      [0, 0, 7, 12, 7],
      [12, 7, 15],
      [0, 4, 7, 12],
      [5, 0, -7],
      [12, 16],
      [0, 7, 9, 14],
      [12, 19, 24, 16],
    ][game];
    const base =
      293.66 * 2 ** ([0, 3, 5, 7][Math.floor(Math.random() * 4)] / 12);
    const beat = 0.072 + Math.random() * 0.04;
    for (const [i, step] of tune.entries())
      note(
        p,
        base * 2 ** (step / 12),
        0.145,
        0.068,
        game % 3 === 2 ? "sine" : "triangle",
        i * beat,
        [1.3, 0.5, 1.08, 1, 1.2, 1, 0.7, 0.98, 1.03, 0.92][game],
      );
  } else if (type === "yowl") {
    yowl(p, Math.max(0, cats.indexOf(cat)));
  } else if (type === "hiss") {
    hiss(p);
  } else if (type === "swat") {
    const f = 245 + Math.random() * 155;
    note(p, f, 0.19, 0.15, "triangle", 0, 0.28, fightBus);
    note(p, f * 3.5, 0.083, 0.063, "sine", 0, 0.41, fightBus);
    if (Math.random() < 0.45)
      note(p, f * 1.4, 0.14, 0.084, "sine", 0.085, 1.85, fightBus);
  } else if (type === "meow" || type === "fightMeow") {
    meow(p, Math.max(0, cats.indexOf(cat)), fighting ? fightBus : master);
  } else if (type === "bar") {
    strike(p, 1156, 0.014, 0.72);
    strike(p, 1460, 0.008, 0.44, 0.19);
  } else if (["washer", "cleaner"].includes(type)) {
    note(p, 108, 1, 0.014, "sine", 0, 1.45);
  } else if (type === "barber") {
    note(p, 288, 0.29, 0.022, "triangle", 0, 1.37);
    strike(p, 1350, 0.017, 0.16, 0.23);
  } else if (["repair", "radio", "drone", "bike", "watch"].includes(type)) {
    strike(p, 537, 0.038, 0.34);
    strike(p, 680, 0.029, 0.31, 0.18);
  } else if (type === "nails" || type === "ink") {
    strike(p, 1090, 0.028, 0.21);
    note(p, 192, 0.42, 0.015, "triangle", 0.15);
  } else if (
    [
      "skewer",
      "sushi",
      "cafe",
      "bread",
      "food",
      "dumpling",
      "mochi",
      "melon",
      "boba",
    ].includes(type)
  )
    strike(p, 819, 0.023, 0.51);
  else if (["keys", "record"].includes(type))
    note(p, 220 * 1.5 ** Math.floor(Math.random() * 3), 1.66, 0.023);
  if (type === "select") note(p, 623, 0.24, 0.029, "sine", 0, 1.24);
  if (type === "denied") {
    note(p, 148, 0.24, 0.042, "sawtooth", 0, 0.68);
    note(p, 154, 0.23, 0.039, "triangle", 0.012, 0.69);
  }
  if (type === "vend") {
    localClip(dispenser.click, p, 0.34).catch(console.warn);
    localClip(dispenser.vend, p, 0.29, 0.68, 0.12).catch(console.warn);
    note(p, 171, 0.42, 0.044, "triangle", 0, 0.47);
    strike(p, 403, 0.029, 0.35, 0.17);
  }
  if (type === "drop") {
    strike(p, 730, 0.035, 0.27);
    strike(p, 760, 0.015, 0.19, 0.126);
    strike(p, 750, 0.006, 0.17, 0.195);
  }
}
// Two short phrases in the projector's synthetic brass voice.
let march, lastProjection;
function stopMarch() {
  if (!march) return;
  march.level.gain.setTargetAtTime(0, audio.currentTime, 0.025);
  march = null;
}
function planMusic(display, now) {
  if (
    march &&
    (!display?.plan || display.value !== lastProjection || now >= march.end)
  )
    stopMarch();
  if (
    !display?.plan ||
    display.value === lastProjection ||
    listener.position.distanceToSquared(display.point) > 30
  )
    return;
  lastProjection = display.value;
  const level = audio.createGain();
  level.connect(master);
  const beat = 0.39;
  const rhythm = [1, 1, 1, 0.75, 0.25, 1, 0.75, 0.25, 2];
  let at = 0.24;
  for (const phrase of [
    [55, 55, 55, 51, 58, 55, 51, 58, 55],
    [62, 62, 62, 63, 58, 54, 51, 58, 55],
  ]) {
    phrase.forEach((midi, i) => {
      const hz = 440 * 2 ** ((midi - 69) / 12),
        duration = beat * rhythm[i];
      note(display.point, hz, duration * 1.65, 0.079, "triangle", at, 1, level);
      note(
        display.point,
        hz * 2,
        duration * 1.25,
        0.032,
        "sawtooth",
        at,
        1,
        level,
      );
      at += duration;
    });
  }
  march = { level, end: now + at };
  lastEvent = now;
}
// One melodic cue per cut. Only the screen in focus gets the audio channel.
const themes = [
  [146.83, "triangle", [0, 7, 0, 10, 9, 3, 7, 14, 12]],
  [196, "sine", [0, 4, 7, 9, 2, 7, 11, 14, 12]],
  [293.66, "sine", [12, 7, 3, 2, 7, 0, 10, 15, 7]],
  [110, "sawtooth", [0, 12, 3, 7, 0, 7, 10, 15, 12]],
  [130.81, "triangle", [0, 12, 7, 6, 3, -5, 2, 7, 14]],
];
let lastScreen, lastCut;
function trailerMusic(track) {
  if (!track) {
    lastScreen = null;
    return false;
  }
  if (track === lastScreen && track.frame === lastCut) return true;
  lastScreen = track;
  lastCut = track.frame;
  const { point, film, frame } = track;
  const [root, wave, melody] = themes[film];
  const hz = root * 2 ** (melody[frame] / 12);
  const end = frame === 8;
  note(point, hz, end ? 1.8 : 0.96, film === 3 ? 0.057 : 0.12, wave);
  note(point, hz * 2.003, 0.38, 0.036, "sine", 0.025);
  if (frame === 0 || frame === 4 || end)
    note(point, root / 2, 1.3, 0.16, "sine", 0, 0.97);
  if (film === 2 || film === 4)
    note(point, hz * 1.5, 0.73, 0.046, "sine", 0.24);
  if (film === 3) note(point, 125, 0.24, 0.14, "sine", 0, 0.34);
  return true;
}
export function soundscape(camera, t, walkers = []) {
  if (!active) return;
  listener = camera;
  catPurring();
  let best = Infinity,
    shop;
  for (const s of shops) {
    kitchenSounds(s, audio.currentTime);
    const d = camera.position.distanceToSquared(s.entry);
    if (d < best) {
      best = d;
      shop = s;
    }
  }

  const room = shopAt(shops, camera.position);
  if (room && room !== shop) {
    shop = room;
    best = camera.position.distanceToSquared(shop.entry);
  }
  const inside =
    !!room && camera.position.clone().sub(shop.entry).dot(shop.normal) < 0;
  street(inside, audio.currentTime, walkers, shop);
  rain.gain.setTargetAtTime(inside ? 0.025 : 0.065, audio.currentTime, 0.26);
  hum.gain.setTargetAtTime(
    (0.003 * brightness(shop, t)) / (1 + best * 0.075),
    audio.currentTime,
    0.046,
  );
  const now = audio.currentTime;
  if (next === 0) {
    next = now + 2 + Math.random() * 3;
    nextDrop = now + 2 + Math.random() * 4;
  }
  planMusic(shop.exhibit === 0 ? shop.display : null, now);
  const playing =
    !!march ||
    trailerMusic(shop.trailer) ||
    (shop.vinyl && recordSound(shop.vinyl, note));
  roomTone(room, now, playing);
  score(now, inside, playing);
  if (playing) return;
  if (now - lastEvent < 2) return;
  if (now >= next && best < 4.8 ** 2 && !cookingProgress.has(shop)) {
    next = now + 5 + Math.random() * 7;
    lastEvent = now;
    nearbySound(shop).catch(() => {});
  } else if (!inside && now > nextDrop) {
    nextDrop = now + 4 + Math.random() * 9;
    const theta = Math.random() * Math.PI * 2;
    const drop = {
      x: camera.position.x + Math.sin(theta) * 2,
      z: camera.position.z + Math.cos(theta) * 2,
    };
    const f = 470 + Math.random() * 340;
    note(drop, f, 0.14, 0.009, "sine", 0, 1.84);
    note(drop, f * 1.43, 0.19, 0.003, "sine", 0.023, 1.52);
  }
}

// Short voiced syllables with a different contour on each new speech bubble.
let lastSpeech = -Infinity,
  previousPattern = -1;
export function speech(point, voice) {
  if (!active || !listener || point.distanceTo(listener.position) > 5.5) return;
  if (audio.currentTime - lastSpeech < 0.32) return;
  lastSpeech = audio.currentTime;
  let pattern = Math.floor(Math.random() * 125);
  if (pattern === previousPattern) pattern = (pattern + 1) % 125;
  previousPattern = pattern;
  const root = 196 * 2 ** ((voice % 9) / 12);
  let delay = 0;
  for (let i = 0; i < 3; i++) {
    const step = [-2, 0, 2, 5, 7][pattern % 5];
    pattern = Math.floor(pattern / 5);
    note(
      point,
      root * 2 ** (step / 12),
      0.145 + Math.random() * 0.065,
      0.12,
      "sine",
      delay,
      i === 2 ? 0.92 : 1.045,
    );
    delay += 0.085 + Math.random() * 0.062;
  }
}
