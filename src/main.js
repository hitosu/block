import { blockMap } from "./blockMap.js";
import { seed } from "./routes.js";
import { servicePrompt } from "./services.js";
import { toggleSound, soundscape } from "./sound.js";
import { renderer } from "./render.js";
import { passable } from "./footTraffic.js";
import { gates, walls } from "./district.js";

if (!document.createElement("canvas").getContext("webgl2")) {
  document.querySelector("#menu").remove();
  document.querySelector("footer").style.display = "flex";
  document.querySelector("footer").textContent =
    "WebGL 2 is required. Enable hardware acceleration.";
  throw new Error("WebGL 2 unavailable");
}
const loadingButton = document.getElementById("start");
let percent = 0;
function progress(value) {
  const next = Math.floor(value);
  if (next <= percent) return;
  percent = next;
  loadingButton.textContent = "LOADING " + next + "%";
  loadingButton.style.setProperty("--loaded", next + "%");
}
progress(72);
const engine = renderer(progress);
const { camera, canvas, ready } = engine;

const map = blockMap(camera);
const pos = camera.position;
let service,
  changing = false;
function turn(y, p) {
  yaw = y;
  pitch = p;
  camera.rotation.set(p, y, 0, "YXZ");
}
const $ = (s) => document.querySelector(s);
const clamp = (x, m) => Math.max(-m, Math.min(m, x));
let yaw = 0,
  pitch = 0.052,
  step = 0,
  look = null,
  move = null,
  dx = 0,
  dz = 0;
const held = new Set();
function reset() {
  service.stand();
  pos.set(0, 1.58, 10.75);
  yaw = 0;
  pitch = 0.052;
}
enterBlock(document.documentElement.dataset.arrival);
function enterBlock(door) {
  service = servicePrompt(camera, engine.scene, turn, travel);
  reset();
  const arrival = gates.find((g) => g.key === door);
  if (arrival) {
    const [x, z] = arrival.point;
    pos.set(x, 1.58, z).addScaledVector(arrival.normal, 1.18);
    yaw = Math.atan2(-arrival.normal.x, -arrival.normal.z);
    camera.rotation.set(pitch, yaw, 0, "YXZ");
  }
  canvas.dataset.seed = seed;
}
function leaveBlock() {
  changing = true;
  service.dispose();
  map.show(false);
  held.clear();
  look = move = null;
  $("i").style.transform = "";
  step = dx = dz = 0;
  setSprint(false);
}
function travel({ code, door }) {
  if (changing) return;
  leaveBlock();
  return loadScene(code, door);
}
async function loadScene(code, door) {
  $("#travel strong").textContent = "BLOCK " + code;
  $("#travel").hidden = false;
  const mute = $("#sound").classList.contains("on") ? 0 : 1;
  const hash = "#seed=" + code + (door ? "&door=" + door + "&mute=" + mute : "");
  try {
    // Let the browser paint the destination before the synchronous build.
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await engine.changeBlock(code);
    enterBlock(door);
    document.documentElement.dataset.seed = code;
    if (door) document.documentElement.dataset.arrival = door;
    document.title = "BLOCK " + code;
    clearTimeout(feedback);
    codeButton.textContent = code;
    history.replaceState(history.state, "", hash);
    // The next RAF timestamp can predate the end of scene construction.
    epoch = null;
    changing = false;
  } catch (error) {
    console.error(error);
    $("#travel").hidden = true;
    footer.textContent = "Could not enter block. Reload to retry.";
    footer.style.opacity = 1;
  }
}
function hide() {
  $("footer").style.opacity = 0;
}
// Capture typing before the gameplay listeners, including the E action.
window.addEventListener(
  "keydown",
  (e) => {
    if (!map.open) return;
    const query = map.query;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (query !== null) e.stopImmediatePropagation();
      return;
    }
    if (query === null && e.key !== "?") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (query === null) {
      if (!e.repeat) {
        held.clear();
        map.filter("");
      }
    } else if (["?", "Enter", "Tab", "Escape"].includes(e.key)) {
      if (!e.repeat) map.filter(null);
    } else if (e.key === "Backspace") {
      map.filter(Array.from(query).slice(0, -1).join(""));
    } else if (Array.from(e.key).length === 1) {
      map.filter(query + e.key);
    }
  },
  true,
);
window.onkeydown = (e) => {
  if (document.getElementById("menu") || changing) return;
  if (e.code === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!e.repeat) map.show(!map.open);
    hide();
    return;
  }
  if (e.code === "Escape") {
    if (e.repeat) return;
    map.show(false);
    if (locked()) document.exitPointerLock();
    return;
  }
  held.add(e.code);
  hide();
  if (e.code === "KeyR") reset();
};
window.onkeyup = (e) => held.delete(e.code);
window.onblur = () => {
  held.clear();
  dx = dz = 0;
  setSprint(false);
};
const locked = () => document.pointerLockElement === canvas;
const footer = $("footer");
const hints = footer.innerHTML;
function rotate(x, y) {
  yaw -= x * 0.004;
  pitch = clamp(pitch - y * 0.004, 1.38);
}
document.addEventListener("pointerlockchange", () => {
  if (!locked() && map.query !== null) map.filter(null);
  look = null;
  footer.innerHTML = hints;
  footer.style.opacity = locked() ? 0 : 1;
});
document.addEventListener("mousemove", (e) => {
  if (locked()) rotate(e.movementX, e.movementY);
});
canvas.onpointerdown = async (e) => {
  if (changing) return;
  if (e.pointerType === "mouse") {
    if (e.button !== 0) return;
    if (locked()) return service.vend();
    try {
      await canvas.requestPointerLock();
    } catch {
      footer.textContent =
        "Mouse capture unavailable. Click to retry or use arrow keys.";
      footer.style.opacity = 1;
    }
    return;
  }
  if (look) {
    look.tap = false;
    return;
  }
  canvas.setPointerCapture(e.pointerId);
  look = {
    pointerId: e.pointerId,
    start: e.timeStamp,
    x: e.clientX,
    y: e.clientY,
    tap: true,
  };
  hide();
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== look?.pointerId) return;
  const x = e.clientX - look.x,
    y = e.clientY - look.y;
  if (look.tap && Math.hypot(x, y) < 10) return;
  look.tap = false;
  $("#aim").style.opacity = 0;
  if (document.body.classList.contains("sideways")) rotate(y, -x);
  else rotate(x, y);
  look.x = e.clientX;
  look.y = e.clientY;
};
canvas.onpointerup = (e) => {
  if (e.pointerId !== look?.pointerId) return;
  const gesture = look;
  look = null;
  if (
    !gesture.tap ||
    e.timeStamp - gesture.start > 400 ||
    Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) >= 10
  )
    return;
  const [x, y] = localPoint(e, canvas);
  service.tap(
    (2 * x) / canvas.clientWidth - 1,
    1 - (2 * y) / canvas.clientHeight,
  );
};
// Invert the clockwise CSS rotation before hit testing or moving the stick.
function localPoint(e, element) {
  const box = element.getBoundingClientRect();
  return document.body.classList.contains("sideways")
    ? [e.clientY - box.top, box.right - e.clientX]
    : [e.clientX - box.left, e.clientY - box.top];
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === look?.pointerId) look = null;
};
let sprint = false;
function setSprint(on) {
  sprint = on;
  $("#run").classList.toggle("on", on);
  $("#run").setAttribute("aria-pressed", String(on));
}
function touchMode() {
  document.body.classList.add("touch");
  if (locked()) document.exitPointerLock();
}
window.addEventListener("touchstart", touchMode, {
  passive: true,
  capture: true,
});
window.addEventListener(
  "pointerdown",
  (e) => {
    if (e.pointerType === "touch") touchMode();
    if (e.pointerType === "mouse" && e.target === canvas) {
      document.body.classList.remove("touch");
      setSprint(false);
    }
  },
  true,
);
$("#run").onclick = () => setSprint(!sprint);
$("#reset").onclick = () => {
  reset();
  setSprint(false);
};
const stick = $("#stick");
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId);
  move = e.pointerId;
  stick.onpointermove(e);
};
stick.onpointermove = (e) => {
  if (e.pointerId !== move) return;
  const [x, y] = localPoint(e, stick);
  dx = clamp((x - 54) / 36, 1);
  dz = clamp((y - 54) / 36, 1);
  $("i").style.transform = "translate(" + dx * 36 + "px," + dz * 36 + "px)";
};
stick.onlostpointercapture = () => {
  dx = dz = 0;
  move = null;
  $("i").style.transform = "";
};
function free(x, z) {
  return (
    Math.abs(x) < 34 &&
    Math.abs(z) < 50 &&
    passable(pos, x, z, engine.scene.userData.walkers) &&
    !walls.some(([l, r, b, t]) => x > l && x < r && z > b && z < t)
  );
}
let last = performance.now(),
  epoch = last;
function frame(now) {
  if (changing) {
    requestAnimationFrame(frame);
    return;
  }
  if (epoch === null) epoch = last = now;
  const dt = Math.max(0, Math.min(0.064, (now - last) / 1000));
  last = now;
  const key = (k) => Number(held.has(k));
  yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 1.85;
  camera.rotation.set(pitch, yaw, 0, "YXZ");
  const x = dx + key("KeyD") - key("KeyA"),
    z = dz + key("KeyS") - key("KeyW") + key("ArrowDown") - key("ArrowUp");
  if (x || z) service.stand();
  const speed =
    (dt * (sprint || key("ShiftLeft") || key("ShiftRight") ? 6 : 3.15)) /
    Math.max(1, Math.hypot(x, z));
  const u = pos.x + speed * (x * Math.cos(yaw) + z * Math.sin(yaw));
  const v = pos.z + speed * (z * Math.cos(yaw) - x * Math.sin(yaw));
  if (free(u, pos.z)) {
    step += Math.abs(u - pos.x);
    pos.x = u;
  }
  if (free(pos.x, v)) {
    step += Math.abs(v - pos.z);
    pos.z = v;
  }
  if (!service.getSeat()) pos.y = 1.58 + 0.027 * Math.sin(step * 3.2);
  const pose = JSON.stringify([pos.x, pos.z, yaw]);
  if (canvas.dataset.pose !== pose) canvas.dataset.pose = pose;
  if (map.open) map.locate();
  service(now);
  soundscape(camera, now * 0.001, engine.scene.userData.walkers);
  engine.draw((now - epoch) * 0.001);
  if (now === epoch) $("#travel").hidden = true;

  requestAnimationFrame(frame);
}
ready
  .then(async () => {
    engine.draw(0);
    progress(100);
    await new Promise(requestAnimationFrame);
    requestAnimationFrame((now) => {
      epoch = last = now;
      if ($("#sound").classList.contains("on") && window.cityAudio)
        toggleSound(true);
      frame(last);
      document.getElementById("menu")?.remove();
    });
  })
  .catch((error) => {
    percent = 100;
    loadingButton.textContent = "Load failed. Reload to retry.";
    console.error(error.message);
  });
// Retry on a direct gesture when autoplay policy suspended the context.
window.addEventListener(
  "click",
  (event) => {
    if (
      !event.isTrusted ||
      event.target.closest("#sound") ||
      !$("#sound").classList.contains("on")
    )
      return;
    if (!window.cityAudio || window.cityAudio.state === "suspended")
      toggleSound(true);
  },
  { once: true },
);
$("#sound").onclick = () => {
  const on = $("#sound").classList.toggle("on");
  toggleSound(on);
  $("#sound").setAttribute("aria-pressed", String(on));
  $("#waves").setAttribute(
    "d",
    on ? "M16 9q3 3 0 6m3-9q6 6 0 12" : "m16 10 5 5m0-5-5 5",
  );
};

$("#home").onclick = () => {
  if (changing || $("#menu")) return;
  leaveBlock();
  if (locked()) document.exitPointerLock();
  if (window.cityAudio) toggleSound(false);
  delete document.documentElement.dataset.arrival;
  history.replaceState(history.state, "", "#");
  window.showBlockMenu(seed, (code) => {
    if ($("#sound").classList.contains("on")) toggleSound(true);
    footer.innerHTML = hints;
    footer.style.opacity = 1;
    return loadScene(code);
  });
};
const codeButton = $("#blockCode");
let feedback;
codeButton.onclick = async () => {
  const url = new URL(location.href);
  url.search = "";
  url.hash = "seed=" + seed;
  try {
    await navigator.clipboard.writeText(url.href);
    codeButton.textContent = "Copied!";
  } catch {
    const input = document.createElement("input");
    document.body.append(input);
    input.value = url.href;
    input.select();
    if (document.execCommand("copy")) codeButton.textContent = "Copied!";
    else window.prompt("Copy block link", url.href);
    input.remove();
  }
  clearTimeout(feedback);
  feedback = setTimeout(() => (codeButton.textContent = seed), 1250);
};
