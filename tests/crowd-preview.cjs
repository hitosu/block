const { chromium } = require("playwright-core"),
  fs = require("node:fs");
(async () => {
  const { outputFiles } = await require("esbuild").build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
import {renderer} from "./src/render.js"
import {toggleSound,soundscape} from "./src/sound.js"
const ctx=window.cityAudio=new OfflineAudioContext(2,168*3200,48000)
ctx.resume=()=>{}
let rendered
const {scene,camera,ready,draw,canvas}=renderer()
window.prepare=async()=>{
  await ready
  const pair=scene.userData.testPair
  const audience=scene.userData.extras
  for(const [i,a] of audience.entries()){
    const side=i===0?-1:1
    a.x=i===2?-.25:side*(1.7+a.speed*2.78)
    a.z=i===2?13.6-a.speed*2.78:14.7
    a.wait=0;a.next=1
    Object.assign(a.guest,{stage:"street",goal:"shopping",group:null,rush:false,pickupOrder:null})
    a.route=[[a.x,a.z],i===2?[a.x,25]:[-side*10,a.z],[0,16]]
  }
  for(const o of scene.children)
    if(o.userData.resident!==undefined&&![...pair,...audience].some(a=>a.sprite===o))o.layers.disableAll()
  for(const [i,a] of pair.entries()){
    const side=i?1:-1
    a.x=side*1.72;a.z=16;a.wait=0;a.h=0;a.next=1
    a.route=[[a.x,16],[side*7,16],[side*8,16]]
  }
  scene.userData.startFight(21)
  camera.position.set(0,1.13,18.37)
  camera.lookAt(0,.92,16)
  toggleSound(true)
  soundscape(camera,0)
}
window.shot=async i=>{
  const pause=ctx.suspend((i+.5)/15)
  if(!i)rendered=ctx.startRendering()
  else await OfflineAudioContext.prototype.resume.call(ctx)
  await pause
  draw(i/15)
  for (const a of scene.userData.testPair) {
    if (a.sprite.userData.action==="yowl" && Math.abs(a.sprite.scale.y-a.height*.79)>.001)
      throw Error("Cat changed scale at frame "+i+": "+a.sprite.scale.y+" vs "+a.height*.79)
  }
  return canvas.toDataURL("image/png").split(",")[1]
}
window.mixdown=async()=>{
  await OfflineAudioContext.prototype.resume.call(ctx)
  const out=await rendered
  const pcm=new Int16Array(out.length*2)
  for(let ch=0;ch<2;ch++){
    const samples=out.getChannelData(ch)
    for(let i=0;i<samples.length;i++)pcm[i*2+ch]=samples[i]*32767
  }
  const bytes=new Uint8Array(pcm.buffer)
  let s=""
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(s)
}
`,
    },
    bundle: true,
    write: false,
    minify: true,
    loader: { ".mp3": "dataurl" },
    plugins: [
      {
        name: "arrange-cats",
        setup(b) {
          b.onLoad({ filter: /[\\/]life\.js$/ }, ({ path }) => ({
            contents: fs
              .readFileSync(path, "utf8")
              .replace("fightAudience(scene, walkers)", "fightAudience(scene,scene.userData.extras=[actors[12],actors[23],actors[11]],()=> (crowdSeed=crowdSeed*16807%2147483647)/2147483647)")
              .replace("const audience = fightAudience", "let crowdSeed=5; const audience = fightAudience")
              .replace(
                "const scuffles = catScuffles(scene, cats);",
                "scene.userData.testPair = [cats[0],cats[2]]; let fightSeed=3; const scuffles = scene.userData.startFight = catScuffles(scene,scene.userData.testPair,()=> (fightSeed=fightSeed*16807%2147483647)/2147483647);",
              ),
          }));
        },
      },
      (await import("../textures.mjs")).textures,
    ],
  });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const fixture = require("./fixture.cjs")(outputFiles[0]);
  try {
    const page = await browser.newPage({
      viewport: { width: 960, height: 540 },
    });
    page.on("pageerror", console.error);
    await page.goto(fixture.url);
    await page.evaluate(() => (location.hash = "seed=AAA-001"));
    await page.addScriptTag(fixture.script);
    await page.evaluate(() => window.prepare());
    const frames = [];
    for (let i = 0; i < 168; i++) {
      const frame = Buffer.from(
        await page.evaluate((i) => window.shot(i), i),
        "base64",
      );
      frames.push(frame);
      if ([35, 63, 111, 159].includes(i))
        fs.writeFileSync("tmp/tests/crowd-" + i + ".png", frame);
    }
    const pcm = "tmp/tests/cat-preview.pcm";
    fs.writeFileSync(
      pcm,
      Buffer.from(await page.evaluate(() => window.mixdown()), "base64"),
    );
    const r = require("node:child_process").spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-framerate",
        "15",
        "-f",
        "image2pipe",
        "-i",
        "-",
        "-f",
        "s16le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-i",
        pcm,
        "-filter_complex",
        "[0:v]split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4[gif]",
        "-map",
        "[gif]",
        "-loop",
        "0",
        "tmp/tests/cat-crowd.gif",
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "18",
        "-c:a",
        "aac",
        "-af",
        "volume=12dB",
        "tmp/tests/cat-crowd.mp4",
      ],
      { input: Buffer.concat(frames) },
    );
    fs.unlinkSync(pcm);
    if (r.status) throw Error(r.stderr.toString());
  } finally {
    fixture.close();
    await browser.close();
  }
})();
