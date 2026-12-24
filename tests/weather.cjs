const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {renderer} from "./src/render.js"
 import {weather} from "./src/weather.js"
 import * as T from "three"
 const {camera,ready,draw,scene,canvas,animate}=renderer()
 window.check=async()=>{
 await ready
 const result=[]
 const advance=weather(()=>.5)
 let last=-999, count=0, booms=0
 for(let i=0;i<12000;i++){
   const w=advance(i*.1)
   if(w.flash===1){
     if(i*.1-last<120||w.rain<.84)throw Error("Unexpected strike")
     last=i*.1;count++
   }
   if(w.thunder){
     if(i*.1-last<1||i*.1-last>3.3)throw Error("Thunder timing")
     booms++
   }
 }
 if(count<3||booms!==count)throw Error("Missing storm")
 const extreme=weather(()=>0)
 let peak=0
 let previous=.48
 for(let i=0;i<3000;i++){
   const rain=extreme(i*.1).rain
   if(Math.abs(rain-previous)>.014)throw Error("Rain jump")
   previous=rain
   peak=Math.max(peak,rain)
 }
 if(peak!==2.6)throw Error("Missing cloudburst")
 const fogTest=weather(()=>.08)
 let maxFog=0,prev=.1,dryFog=false
 for(let i=0;i<6000;i++){
   const w=fogTest(i*.1)
   if(Math.abs(prev-w.fog)>.01)throw Error("Fog jump")
   prev=w.fog
   maxFog=Math.max(maxFog,w.fog)
   if(!w.rain&&w.fog>.3)dryFog=true
 }
 if(maxFog<.6||!dryFog)throw Error("Missing independent fog")
 const road=scene.children.find(o=>o.material?.fragmentShader?.includes("vec2 rings("))
 const material=road.material
 const gl=canvas.getContext("webgl2")
 const pixels=new Uint8Array(4)
 camera.position.set(1.4,1.58,16)
 camera.lookAt(1.4,0,13)
 for(const t of [0,6,20,38,52,70,84,102,116,134,148,166,180,198,212,230,244]){
   draw(t)
   const w=camera.userData.weather
   if(t===148){
     if(w.rain!==0||scene.children.find(o=>o.isLineSegments&&o.material?.vertexShader?.includes("gl_VertexID%2")).geometry.drawRange.count!==0)throw Error("Rain during dry spell")
     result.push(["dry",canvas.toDataURL()])
     const cables=scene.getObjectByName("Overhead cables")
     if(!cables.material.fragmentShader.includes("haze("))throw Error("Cables missing haze")
     let props=0
     scene.traverse(({material:m})=>{
       if(!m?.isMeshMatcapMaterial||!m.depthTest)return
       if(!m.customProgramCacheKey().startsWith("city-haze-"))throw Error("Missing prop haze")
       props++
     })
     if(!props)throw Error("No shop equipment tested")
     camera.position.set(0,1.58,13)
     camera.lookAt(0,3.6,-3);draw(t)
     result.push(["cables",canvas.toDataURL()])
     camera.position.set(1.4,1.58,16)
     camera.lookAt(1.4,4,15);draw(t)
     result.push(["clouds",canvas.toDataURL()])
     camera.lookAt(1.4,0,13)
   }
   if(t===20||t===84)result.push([t===20?"drizzle":"rain",canvas.toDataURL()])
   if(w.flash){
     camera.lookAt(1.4+Math.sin(w.direction),2.55,16-Math.cos(w.direction))
     draw(t)
     result.push(["bolt",canvas.toDataURL()])
     break
   }
 }
 if(!result.some(([name])=>name==="bolt"))throw Error("No lightning")
 camera.lookAt(1.4,0,13)
 const off=new T.ShaderMaterial({uniforms:material.uniforms,vertexShader:material.vertexShader,fragmentShader:material.fragmentShader.replace("ring=rings(q,pool,dist)","ring=vec2(0.)")})
 const bench=new T.Scene()
 const floor=road.clone()
 bench.add(floor)
 // Compare the same puddles at the same instant with identical reflections.
 const wetPixels=(rain)=>{
   material.uniforms.intensity.value=rain
   const frame=mat=>{
     floor.material=mat
     window.renderRoad(bench,camera)
     const data=new Uint8Array(canvas.width*canvas.height*4)
     gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
     return data
   }
   const a=frame(material),b=frame(off)
   let n=0
   for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+2]-b[i+2])>2)n++
   return n
 }
 const coverage=[0,.13,.42,.94].map(wetPixels)
 console.log("Ring pixels dry/light/medium/heavy "+coverage)
 if(coverage[0]||!coverage[1]||coverage.some((v,i)=>i&&v<=coverage[i-1]))throw Error("Ring density")
 const measure=(mat)=>{
   floor.material=mat
   const start=performance.now()
   for(let j=0;j<6;j++)window.renderRoad(bench,camera)
   gl.readPixels(1,1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   return (performance.now()-start)/6
 }
 measure(material);measure(off)
 const samples=[[],[]]
 for(let j=0;j<12;j++){
   const n=(j+Math.floor(j/2))%2
   samples[n].push(measure(n?material:off))
 }
 console.log("Road ms off/on "+JSON.stringify(samples))
 const walkers=scene.userData.walkers
 camera.userData.weather={rain:2.6,fog:.06}
 const seen=new Set()
 for(let j=1;j<=180;j++){
   animate(camera,245+j*.1)
   const occupied=new Set()
   for(const a of walkers){
     if(!a.shelter||a.shelter.returning)continue
     if(occupied.has(a.shelter.slot))throw Error("Shared shelter slot")
     occupied.add(a.shelter.slot)
     if(a.shelter.waiting)seen.add(a)
   }
 }
 if(!seen.size)throw Error("Nobody took shelter")
 camera.userData.weather={rain:0,fog:.9}
 for(let j=1;j<=90;j++)animate(camera,263+j*.1)
 if(walkers.some(a=>a.shelter))throw Error("Shelter not released")
 console.log("Sheltered and resumed",seen.size)
 return result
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
                "const forecast = weather();",
                "window.renderRoad=(s,c)=>gl.render(s,c); const forecast = weather(()=>.5);",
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
        viewport: { width: 800, height: 450 },
      });
      page.on("pageerror", console.error);
      page.on("console", (m) => console.log(m.text().slice(0, 550)));
      await page.goto(fixture.url);
      await page.setContent(
        "<style>body{margin:0}</style><button id='service'><span></span></button><svg id='note'></svg>",
      );
      await page.evaluate((seed) => (location.hash = "seed=" + seed), seed);
      await page.addScriptTag(fixture.script);
      for (const [names, url] of await page.evaluate(() => window.check())) {
        console.log(seed, names);
        require("fs").writeFileSync(
          "tmp/tests/shop-" + names + ".png",
          Buffer.from(url.split(",")[1], "base64"),
        );
      }
      await page.close();
    }
  } finally {
    fixture.close();
    await browser.close();
  }
})();
