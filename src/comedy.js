import { caption, deck } from "./dialogue.js";
import { soundEvent } from "./sound.js";

export function stage(s, x, w, place, light, pos) {
  const width = w * 0.8;
  place("case", x, 0.135, -1.89, width, 0.06, 1.53, 0x774639);
  place("bar", x, 0.155, -1.11, width, 0.024, 0.022, 0xff9466, -2);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 5; k++)
      place(
        "rod",
        x + side * (width * 0.5 - k * 0.11),
        1.38,
        -2.51,
        0.18,
        2.45,
        0.19,
        k % 2 ? 0x8b1436 : 0x531330,
      );
    light(
      x + side * width * 0.35,
      2.15,
      -1.98,
      side === 1 ? 0xff7948 : 0x55cff8,
      2.3,
      0.66,
    );
  }
  const u = x + 0.12;
  place("rod", u, 0.2, -1.37, 0.34, 0.07, 0.34, 0x1a1322);
  place("rod", u, 0.8, -1.37, 0.03, 1.2, 0.03, 0xb2a086);
  place("case", u, 1.39, -1.37, 0.124, 0.17, 0.105, 0x282336);
  for (let j = 0; j < 5; j++)
    place("bar", u, 1.34 + j * 0.025, -1.309, 0.126, 0.012, 0.02, 0xffdb91);
  // A tall stool doubles as the cat's perch beside the microphone.
  place("rod", x - 0.19, 0.19, -1.56, 0.4, 0.05, 0.4, 0x241926);
  place("rod", x - 0.19, 0.6, -1.56, 0.07, 0.82, 0.07, 0x47303c);
  place("rod", x - 0.19, 1.03, -1.56, 0.47, 0.09, 0.47, 0x8b1436);
  const center = pos(x, 0, -1.89);
  s.mic = {
    performerX: 0.54,
    stool: pos(x - 0.19, 1.075, -1.56),
    point: pos(u, 1.38, -1.37),
    elapsed: 0,
    inRoom(p) {
      const dx = p.x - s.entry.x,
        dz = p.z - s.entry.z,
        n = s.normal;
      const depth = -(dx * n.x + dz * n.z);
      return depth > 0 && depth < 3 && Math.abs(dx * n.z - dz * n.x) < w / 2;
    },
    contains(p) {
      const dx = p.x - center.x,
        dz = p.z - center.z,
        n = s.normal;
      return (
        Math.abs(dx * n.z - dz * n.x) <= width / 2 &&
        Math.abs(dx * n.x + dz * n.z) <= 0.765
      );
    },
  };
}
export function comedy(scene, s) {
  if (!s) return () => {};
  const m = s.mic,
    joke = deck(64, Math.random),
    draw = () => {
      const i = joke();
      return (i % 32) + (i >= 32 ? 512 : 0);
    },
    good = deck(12, Math.random),
    bad = deck(12, Math.random),
    impatient = deck(8, Math.random),
    goodbye = deck(8, Math.random),
    thanks = deck(8, Math.random);
  let silence = 0,
    nextCall = 10,
    call,
    reply,
    playerSet = false;
  const extraLine = (speaker, index, camera) =>
    say(speaker, Math.floor(index / 4), index % 4, camera, false, true);
  // A listener still occupies the spot on the tick its wait expires.
  const listening = ([v, spot]) =>
    spot !== 0 && v.nodes.length === 1 && v.nodes[0][2] === 0;
  const say = caption(scene),
    responses = [caption(scene), caption(scene)];
  const stand = {
    sprite: { position: m.point.clone(), scale: { y: 0.18 }, userData: {} },
  };
  function meow(actor) {
    const line = Math.floor(Math.random() * 4);
    soundEvent(m.point, "meow", actor.sprite);
    return 32 + line;
  }
  m.cheer = () => {
    if (!m.comic?.a || reply) return;
    reply = {
      line: m.comic.cat ? meow(m.comic.a) : 480 + thanks(),
      left: 2.25,
    };
    soundEvent(m.point, "select");
  };
  m.start = (v) => {
    if (m.comic || (v && m.player)) return;
    playerSet = !v && m.player;
    call = reply = null;
    silence = 0;
    nextCall = 10;
    m.comic = v ?? stand;
    m.recruit = true;
    m.elapsed = 0;
    m.farewell = null;
    m.jokes = v?.cat ? [] : [draw(), draw()];
    m.reaction = [];
    soundEvent(m.point, "select");
  };
  return (camera, dt) => {
    say();
    responses.forEach((f) => f());
    m.player = m.contains(camera.position);
    if (!m.player && playerSet) {
      m.comic = null;
      playerSet = false;
    }
    if (!m.comic) {
      const waiting = m.player ? [...(s.audience ?? [])].filter(listening) : [];
      if (!waiting.length) {
        silence = 0;
        nextCall = 10;
        call = null;
        return;
      }
      silence += dt;
      if (silence > nextCall) {
        const [v] = waiting[Math.floor(Math.random() * waiting.length)];
        call = { v, line: 472 + impatient(), until: silence + 2.2 };
        nextCall = silence + 7 + Math.random() * 5;
      }
      if (call && silence < call.until && s.audience.has(call.v))
        extraLine(call.v.a, call.line, camera);
      return;
    }
    if (reply) {
      const actor = m.comic.a;
      actor.wait += dt;
      extraLine(actor, reply.line, camera);
      if ((reply.left -= dt) <= 0) reply = null;
      return;
    }
    // A reserved spot or a passer-by on the way is not an audience.
    if (
      m.comic.a &&
      !m.elapsed &&
      !m.inRoom(camera.position) &&
      ![...(s.audience ?? [])].some(listening)
    ) {
      m.comic.a.wait += dt;
      return;
    }
    m.elapsed += dt;
    const set = Math.floor(m.elapsed / 9),
      t = m.elapsed % 9;
    const a = m.comic.a ?? stand;
    if (a === stand) {
      if (m.player) {
        // Keep the player's line in view when facing the crowd past the mic.
        camera
          .getWorldDirection(stand.sprite.position)
          .multiplyScalar(1.65)
          .add(camera.position);
      } else stand.sprite.position.copy(m.point);
    }
    if (set >= (m.comic.cat ? 1 : 2)) {
      if (m.comic.a && !m.comic.cat && m.elapsed < 20.25) {
        m.farewell ??= 488 + goodbye();
        a.wait += dt;
        extraLine(a, m.farewell, camera);
        return;
      }
      m.comic = null;
      return;
    }
    const line = [0, 1.68, 3.27, 5.24].findLastIndex((time) => t >= time);
    if (t < 6.99 && !(t > 4.74 && t < 5.24)) {
      if (m.comic.cat) {
        m.jokes[line] ??= meow(a);
        extraLine(a, m.jokes[line], camera);
      } else say(a, 224 + m.jokes[set], line, camera, false, false, true);
    }
    if (t >= 7) {
      if (!m.reaction[set]) {
        const crowd = [...(s.audience ?? [])].filter(listening).map(([v]) => v);
        m.reaction[set] = crowd.map((v) => [
          v,
          Math.random() < 0.6 ? 96 + good() : 108 + bad(),
        ]);
      }
      m.reaction[set].slice(0, 2).forEach(([v, id], i) => {
        if (t >= 7 + i * 0.36 && s.audience.has(v))
          responses[i](
            v.a,
            192 + Math.floor(id / 4),
            id % 4,
            camera,
            false,
            false,
            true,
          );
      });
    }
  };
}
