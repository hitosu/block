const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {renderer} from "./src/render.js"
 import {toggleSound,soundscape} from "./src/sound.js"
 const {camera,ready,draw,scene,canvas}=renderer()
 const phases=[["Dry spell",0],["Drizzle",.13],["Steady rain",.42],["Downpour",.94],["Cloudburst",2.6],["Easing rain",.48],["Dry / fog bank",0]]
 const out=document.createElement('canvas'),c=out.getContext('2d')
 function rainAt(t){
   const k=Math.min(phases.length-1,Math.floor((t+6)/15))
   if(!k)return 0
   const u=Math.min(1,(t+6-k*15)/12)
   const a=phases[k-1][1], b=phases[k][1]
   return a+(b-a)*u*u*(3-2*u)
 }
 const fps=24
 window.setup=async()=>{
   await ready
   out.width=1280;out.height=720
   camera.position.set(0,1.58,12)
   camera.lookAt(0,2,-12)
   let ctx
   window.AudioContext=class extends OfflineAudioContext{
     constructor(){super(2,44100*105,44100);ctx=this}
     resume(){}
   }
   toggleSound(true)
   await new Promise(r=>setTimeout(r,1200))
   window.mix=async()=>{
     const pauses=[]
     for(let i=1;i<1050;i++)pauses.push(ctx.suspend(i/10))
     const rendered=ctx.startRendering()
     for(const pause of pauses){
       await pause
       const t=ctx.currentTime
       camera.userData.weather={rain:rainAt(t),thunder:Math.abs(t-69.6)<.04}
       soundscape(camera,t,scene.userData.walkers)
       await OfflineAudioContext.prototype.resume.call(ctx)
     }
     const b=await rendered
     const l=b.getChannelData(0),r=b.getChannelData(1)
     const pcm=new Int16Array(l.length*2)
     for(let i=0;i<l.length;i++){
       pcm[i*2]=Math.min(32767,Math.max(-32768,l[i]*32767))
       pcm[i*2+1]=Math.min(32767,Math.max(-32768,r[i]*32767))
     }
     const bytes=new Uint8Array(pcm.buffer)
     let data=""
     for(let k=0;k<bytes.length;k+=32768)data+=String.fromCharCode(...bytes.subarray(k,k+32768))
     return btoa(data)
   }
 }
 window.shot=i=>{
   const t=i/fps,k=Math.floor(t/15)
   const f=Math.max(0,Math.min(1,(t-81)/17))
   window.showWeather={rain:rainAt(t),fog:.07+.88*f*f*(3-2*f),direction:0,flash:t<68?0:Math.exp(-7*(t-68))}
   draw(t)
   if(i%120===0){
     const sheltered=scene.userData.walkers.filter(a=>a.shelter?.waiting)
     console.log(t,"sheltered",sheltered.length,"in front",sheltered.filter(a=>Math.abs(a.x)<5&&a.z<9&&a.z>-14).length)
   }
   c.drawImage(canvas,0,0)
   c.fillStyle="rgba(7,11,26,.75)"
   c.fillRect(30,30,228,46)
   c.fillStyle="#ffa7c1"
   c.fillRect(30,30,4,46)
   c.font="bold 17px monospace"
   c.fillText("0"+(k+1),48,59)
   c.fillStyle="white"
   c.fillText(phases[k][0].toUpperCase(),88,59)
   return out.toDataURL('image/jpeg',.94).split(',')[1]
   }`,
    },
    write: false,
    bundle: true,
    minify: true,
    loader: { ".mp3": "dataurl" },
    plugins: [
      {
        name: "fixture",
        setup(b) {
          b.onLoad({ filter: /render[.]js$/ }, ({ path }) => ({
            contents: require("fs")
              .readFileSync(path, "utf8")
              .replace(
                "const storm = forecast(t);",
                "const storm = window.showWeather;",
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
    for (const seed of ["AAA-004"]) {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
      });
      page.on("pageerror", console.error);
      page.on("console", (m) => console.log(m.text().slice(0, 550)));
      await page.goto(fixture.url);
      await page.setContent(
        "<style>body{margin:0}</style><button id='service'><span></span></button><svg id='note'></svg>",
      );
      await page.evaluate((seed) => (location.hash = "seed=" + seed), seed);
      await page.addScriptTag(fixture.script);
      await page.evaluate(() => window.setup());
      const fs = require("fs"),
        { spawn } = require("child_process"),
        { once } = require("events");
      const folder = fs.mkdtempSync("tmp/weather-");
      console.log(folder);
      if (process.argv.includes("--preview"))
        for (let k = 0; k < 7; k++) {
          const jpg = Buffer.from(
            await page.evaluate((i) => window.shot(i), k * 360),
            "base64",
          );
          fs.writeFileSync(folder + "/phase" + k + ".jpg", jpg);
        }
      if (process.argv.includes("--preview")) return;
      const pcm = folder + "/street.pcm";
      fs.writeFileSync(
        pcm,
        Buffer.from(await page.evaluate(() => window.mix()), "base64"),
      );
      const proc = spawn(
        "ffmpeg",
        [
          "-v",
          "error",
          "-framerate",
          "24",
          "-f",
          "image2pipe",
          "-i",
          "-",
          "-f",
          "s16le",
          "-ac",
          "2",
          "-ar",
          "44100",
          "-i",
          pcm,
          "-c:v",
          "libx264",
          "-preset",
          "veryfast",
          "-crf",
          "17",
          "-pix_fmt",
          "yuv420p",
          "-c:a",
          "aac",
          "-b:a",
          "144k",
          "-af",
          "volume=9dB,alimiter=limit=0.93:latency=1,afade=t=out:st=104:d=1",
          "-movflags",
          "+faststart",
          folder + "/BLOCK-weather.mp4",
        ],
        { stdio: ["pipe", "ignore", "inherit"] },
      );
      for (let i = 0; i < 2520; i++) {
        const jpg = Buffer.from(
          await page.evaluate((i) => window.shot(i), i),
          "base64",
        );
        if (!proc.stdin.write(jpg)) await once(proc.stdin, "drain");
        if (i % 120 === 0) console.log("Frame", i);
      }
      proc.stdin.end();
      const [code] = await once(proc, "exit");
      if (code) throw Error("ffmpeg " + code);
      fs.unlinkSync(pcm);
      await page.close();
    }
  } finally {
    fixture.close();
    await browser.close();
  }
})();
