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
// Read legacy seed links before removing tracking parameters from shared URLs.
const entry = new URL(location.href);
const fragment = entry.hash.split("?")[0];
const travel = new URLSearchParams(fragment.slice(1));
const returning = travel.get("menu");
const initial =
  returning || travel.get("seed") || entry.searchParams.get("seed");
entry.search = "";
entry.hash = returning ? "" : fragment;
if (entry.href !== location.href) {
  try {
    history.replaceState(history.state, "", entry.href);
  } catch (error) {
    if (entry.protocol !== "file:") throw error;
    // Local files may only allow changing the fragment.
    history.replaceState(history.state, "", entry.hash || "#");
  }
}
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
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => {
      script.remove();
      resolve();
    };
    script.onerror = () => reject(new Error("Failed to load " + src));
    document.body.append(script);
  });
}
function loadFailed(error) {
  console.error(error);
  start.textContent = "Load failed. Reload to retry.";
}
function downloadPack(url, size, report) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("GET", url);
    request.responseType = "blob";
    request.onprogress = (event) => report(Math.min(size, event.loaded));
    request.onerror = () => reject(new Error("Failed to download " + url));
    request.onload = () => {
      if (request.status !== 200 || request.response.size !== size)
        reject(new Error("Invalid pack " + url));
      else resolve(request.response);
    };
    request.send();
  });
}

// Called by the generated pack list. Only keep a few transfers in flight.
async function loadPacks(files) {
  const total = files.reduce((sum, pack) => sum + pack.size, 0);
  let received = 0,
    percent = 0,
    failed = false;
  window.blockAssets = Object.create(null);
  async function worker() {
    while (!failed && files.length) {
      const { file, size, parts } = files.shift();
      const url = "packs/" + file;
      let previous = 0;
      function report(bytes) {
        received += bytes - previous;
        previous = bytes;
        const next = Math.floor((70 * received) / total);
        if (!failed && next > percent) {
          percent = next;
          start.textContent = "LOADING " + percent + "%";
          start.style.setProperty("--loaded", percent + "%");
        }
      }
      if (parts) {
        const blob = await downloadPack(url, size, report);
        let offset = 0;
        for (const [id, length] of parts) {
          const type = id.endsWith(".mp3") ? "audio/mpeg" : "image/webp";
          const part = blob.slice(offset, offset + length, type);
          window.blockAssets[id] = URL.createObjectURL(part);
          offset += length;
        }
      } else {
        await loadScript(url);
      }
      report(size);
    }
  }
  try {
    await Promise.all(Array.from({ length: 6 }, worker));
    await loadScript("city.min.js");
  } catch (error) {
    failed = true;
    loadFailed(error);
  }
}

const startLabel = start.innerHTML;
let restart;
window.showBlockMenu = (code, onStart) => {
  restart = onStart;
  form.removeAttribute("aria-busy");
  start.innerHTML = startLabel;
  start.style.removeProperty("--loaded");
  reroll.disabled = seedInput.disabled = false;
  update(code);
  document.querySelector("header").before(form);
};

form.onsubmit = (e) => {
  e.preventDefault();
  if (start.disabled) return;
  const seed = seedInput.value;
  if (mobile) {
    document.body.classList.add("touch");
    void fullscreen(true);
  }
  if (restart) {
    form.remove();
    restart(seed);
    return;
  }
  // Unlock audio during the gesture, before the asynchronous city load.
  if (window.AudioContext && navigator.userActivation?.isActive !== false) {
    try {
      window.cityAudio = new AudioContext();
      window.cityAudio.resume().catch(console.warn);
    } catch (error) {
      console.warn(error);
    }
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
  loadScript("packs.js").catch(loadFailed);
};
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
