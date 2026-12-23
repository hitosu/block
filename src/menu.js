const form = document.querySelector("#menu");
const seedInput = form.querySelector("input");
const start = form.querySelector("#start");
const reroll = form.querySelector("#reroll");
const mobile =
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  navigator.userAgentData?.mobile ||
  (navigator.maxTouchPoints > 1 && matchMedia("(pointer: coarse)").matches);
const fullButton = document.querySelector("#full");
const nativeFull = () =>
  !!(document.fullscreenElement || document.webkitFullscreenElement);
let windowMode = false;
let locking = false;

function fitScreen() {
  const sideways =
    mobile && (nativeFull() || windowMode) && innerHeight > innerWidth;
  document.body.classList.toggle("sideways", sideways);
}
function syncFullscreen() {
  const active = nativeFull();
  const expanded = active || windowMode;
  fullButton.title = expanded ? "Exit fullscreen" : "Fullscreen";
  fullButton.setAttribute("aria-label", fullButton.title);
  fullButton.setAttribute("aria-pressed", String(expanded));
  if (active && mobile && !locking && screen.orientation?.lock) {
    locking = true;
    try {
      screen.orientation.lock("landscape").catch(() => {});
    } catch {
      // The rotated layout also works with system rotation disabled.
    }
  } else if (!active && locking) {
    locking = false;
    try {
      screen.orientation.unlock();
    } catch {}
  }
  fitScreen();
}
async function fullscreen(enterOnly = false) {
  if (nativeFull() || windowMode) {
    if (enterOnly) return;
    windowMode = false;
    if (nativeFull()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try {
        await exit.call(document);
      } catch {}
    }
  } else {
    const root = document.documentElement;
    try {
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    } catch {
      // Some mobile browsers reserve native fullscreen for video elements.
      windowMode = mobile;
    }
  }
  syncFullscreen();
}
window.addEventListener("resize", fitScreen);
document.addEventListener("fullscreenchange", syncFullscreen);
document.addEventListener("webkitfullscreenchange", syncFullscreen);
fullButton.onclick = () => fullscreen();
const normalize = (value) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6)
    .replace(/^(.{3})(.+)$/, "$1-$2");
function roll() {
  const bytes = crypto.getRandomValues(new Uint32Array(2));
  const time = Date.now();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = (bytes[0] ^ Math.imul(time, 2654435761) ^ bytes[1]) >>> 0;
  let text = "";
  for (let i = 0; i < 6; i++) {
    text += chars[value & 31];
    value >>>= 5;
  }
  if (!/[0-9]/.test(text)) text = text.slice(0, 5) + (bytes[1] % 10);
  if (!/[A-Z]/.test(text)) text = chars[bytes[0] % 24] + text.slice(1);
  return normalize(text);
}
function update(code) {
  seedInput.value = normalize(code);
  start.disabled = seedInput.value.length !== 7;
  document.title = start.disabled ? "BLOCK" : "BLOCK " + seedInput.value;
}
const returning = new URLSearchParams(location.hash.slice(1)).get("menu");
if (returning) history.replaceState(null, "", location.href.split("#")[0]);
const initial =
  returning ||
  new URLSearchParams(location.hash.slice(1)).get("seed") ||
  new URLSearchParams(location.search).get("seed");
update(
  initial && /^[a-z0-9]{3}-?[a-z0-9]{3}$/i.test(initial) ? initial : roll(),
);
seedInput.oninput = () => {
  const pos = seedInput.selectionStart;
  const prefix = seedInput.value.slice(0, pos).replace(/[^a-z0-9]/gi, "");
  update(seedInput.value);
  const caret = prefix.length + Number(prefix.length > 3);
  seedInput.setSelectionRange(caret, caret);
};
seedInput.onfocus = () => seedInput.select();
reroll.onclick = () => {
  let next = roll();
  while (next === seedInput.value) next = roll();
  update(next);
};
form.onsubmit = (e) => {
  e.preventDefault();
  if (start.disabled) return;
  // Unlock audio during the gesture, before the asynchronous city load.
  if (window.AudioContext && navigator.userActivation?.isActive !== false) {
    try {
      window.cityAudio = new AudioContext();
      window.cityAudio.resume().catch(console.warn);
    } catch (error) {
      console.warn(error);
    }
  }
  const seed = seedInput.value;
  if (mobile) {
    document.body.classList.add("touch");
    void fullscreen(true);
  }
  if (!document.documentElement.dataset.arrival) {
    const url = new URL(location.href);
    url.searchParams.delete("seed");
    url.hash = "seed=" + seed;
    // File URLs only allow same-document history changes in some browsers.
    try {
      history.replaceState(null, "", url.href);
    } catch {
      history.replaceState(null, "", url.hash);
    }
  }
  document.documentElement.dataset.seed = seed;
  document.querySelector("#blockCode").textContent = seed;
  start.disabled = reroll.disabled = seedInput.disabled = true;
  seedInput.blur();
  start.textContent = "LOADING 0%";
  form.setAttribute("aria-busy", "true");
  const script = document.createElement("script");
  script.src = "city.min.js";
  script.onerror = () => {
    start.textContent = "Load failed. Reload to retry.";
  };
  document.body.append(script);
};
const travel = new URLSearchParams(location.hash.slice(1));
if (/^[0-3]-\d+$/.test(travel.get("door")) && seedInput.value === initial) {
  document.documentElement.dataset.arrival = travel.get("door");
  if (travel.get("mute") === "1") {
    const sound = document.querySelector("#sound");
    sound.classList.remove("on");
    sound.setAttribute("aria-pressed", "false");
    document.querySelector("#waves").setAttribute("d", "m16 10 5 5m0-5-5 5");
  }
  form.requestSubmit();
}
