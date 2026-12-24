const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops,shopCatalog} from "./src/shops.js"
 import {serviceVoices,drawCaption,bubbleWidths} from "./src/dialogue.js"
 import skyPage from "./dialogue/skies.txt"
 import {activate} from "./src/exhibits.js"
 import {isWalker} from "./src/cast.js"
 import {switchHologram} from "./src/planetarium.js"
 import {watchProjection,activityStop} from "./src/neighborhood.js"
 import {Box3} from "three"
 import {renderer} from "./src/render.js"
 import {servicePrompt} from "./src/services.js"
 const {camera,ready,draw,scene}=renderer()
 window.check=async()=>{
 await ready
 const skyText=skyPage.trim().split(String.fromCharCode(10)).map(s=>s.trim().split("|"))
 const update=servicePrompt(camera,scene), button=document.querySelector("#service")
 const replyBubble=scene.children.at(-1)
 const list=shops.filter(s=>s.display)
 if(list.length!==2)throw Error("Expected a pair")
 let tick=0; const extra=[]; const pictures=list.map(s=>{
 const d=s.display
 camera.position.copy(d.point).addScaledVector(s.normal,3.3)
 camera.position.y=1.53
 camera.lookAt(d.point)
 draw(++tick)
 update(performance.now())
 d.since=-1000
 if(s.exhibit===0){
  const original=Math.random
  try {
   Math.random=()=>0
   const initial={}
   switchHologram(initial)
   if(initial.plan)throw Error("Plan on startup")
   activate(s,{userData:{resident:0}})
   if(d.plan)throw Error("Visitor accessed plan")
   const viewer=camera.clone()
   const guest={stage:"watch",a:{sprite:{userData:{resident:0}}}}
   guest.stop={...s,audience:new Map([[guest,1]])}
   const world={userData:{signBlockers:[]}}
   viewer.position.copy(d.point).addScaledVector(s.normal,42)
   const wall=viewer.position.clone().lerp(d.point,.5)
   for(const mode of ["away","blocked","visible"]){
     viewer.lookAt(mode==="away"?viewer.position.clone().add(s.normal):d.point)
     world.userData.signBlockers=mode==="blocked"?[new Box3().setFromCenterAndSize(wall,wall.clone().set(2,2,2))]:[]
     guest.nodes=[[0,0,12,0]]
     const before=d.value
     activityStop(guest)
     watchProjection(guest,4,world,viewer)
     if(d.value!==before)throw Error("Interrupted the astronomer")
     d.since=-5000
     watchProjection(guest,.1,world,viewer)
     if(d.value!==before+1||d.plan!==(mode==="visible"))throw Error("Visitor switch "+mode)
     d.since=-5000
     watchProjection(guest,4,world,viewer)
     if(d.value!==before+1)throw Error("Visitor switched twice")
     d.since=performance.now()
   }
   for(const roll of [.09999,.1]){
    Math.random=()=>roll
    d.since=-1000
    button.click()
    if(d.plan!==(roll<.1))throw Error('Bad projection probability')
   }
  }finally{Math.random=original}
  d.since=-1000
 }
 const old=d.value, lastPortrait=d.subject
 if(s.exhibit===1 && !isWalker(d.subject))throw Error("Missing initial portrait")
 button.click()
 if(d.value!==old+1)throw Error(d.label+" blocked by "+button.innerText)
 button.click()
 if(d.value!==old+1)throw Error("No cooldown")
 d.since-=1700
 if(s.exhibit===1){
   if(d.subject!=null)throw Error("Player got a pedestrian photo")
   camera.position.copy(d.point).addScaledVector(s.normal,1.45)
   camera.lookAt(d.point)
   draw(++tick)
   extra.push(['error',document.querySelector('canvas').toDataURL()])
   d.since=performance.now()-5240
   draw(++tick)
   if(d.subject!==lastPortrait)throw Error("Portrait did not return after ERROR")
   const visitor={stop:s,nodes:[[0,0,3,0]],stage:"watch",a:{x:0,z:0,sprite:{userData:{resident:0}}}}
   s.audience??=new Map()
   s.audience.set(visitor,0)
   activityStop(visitor)
   s.audience.delete(visitor)
   if(d.subject!==0)throw Error("Wrong visitor photo")
   d.since-=1000
   draw(++tick)
   extra.push(['visitor',document.querySelector('canvas').toDataURL()])
 }
 if(s.exhibit===2){
   const tank=scene.getObjectByName("Jellyfish Aquarium")
   const swimmers=tank.children.filter(o=>o.isGroup)
   if(swimmers.length!==6 || new Set(swimmers.map(o=>o.position.z)).size!==6)throw Error("No depth")
   const keeper=scene.children.find(o=>o.userData.owner===s.id)
   camera.position.copy(d.center).lerp(s.host,.42).addScaledVector(s.normal,3.43)
   camera.position.y=1.54
   camera.lookAt(d.center.clone().lerp(s.host.clone().setY(1.2),.42))
   d.since=performance.now()-1150
   draw(3)
   if(keeper.userData.action!=="feed")throw Error("No feeding pose")
   extra.push(['aquarium',document.querySelector('canvas').toDataURL()])
   const end=d.ends.find(e=>e.normal.dot(s.host.clone().sub(d.center))>0)
   camera.position.copy(end.point).addScaledVector(end.normal,.76).addScaledVector(s.normal,.73)
   camera.position.y=1.5
   camera.lookAt(end.point)
   d.since=-Infinity
   draw(4)
   update(performance.now())
   button.click()
   if(d.value!==old+2)throw Error("Unable to feed from side")
   extra.push(['aquarium-end',document.querySelector('canvas').toDataURL()])
   const span=()=>swimmers[5].position.x-swimmers[0].position.x
   const free=span()
   camera.position.copy(d.point).addScaledVector(s.normal,1.95)
   camera.position.y=1.36
   camera.lookAt(d.center)
   d.since=performance.now()-2950
   draw(5)
   if(span()>=free*.6)throw Error("Jellyfish ignored food")
   extra.push(['feeding',document.querySelector('canvas').toDataURL()])
   d.since=-Infinity
   const beforeTap=d.value
   for(const dist of [6,2.4]){
     camera.position.copy(d.point).addScaledVector(s.normal,dist)
     camera.lookAt(d.point)
     camera.rotateY(.59)
     camera.updateMatrixWorld()
     const ndc=d.point.clone().project(camera)
     if(Math.abs(ndc.x)<.3||Math.abs(ndc.x)>1)throw Error("Bad tap fixture")
     const rotation=camera.quaternion.clone()
     update.tap(ndc.x,ndc.y)
     if(!rotation.equals(camera.quaternion))throw Error("Tap turned camera")
     if(d.value!==beforeTap+Number(dist<4))throw Error("Wrong tap range "+dist)
   }
   update.tap(d.point.clone().project(camera).x,0)
   if(d.value!==beforeTap+1)throw Error("Tap bypassed cooldown")
   camera.lookAt(d.point)
   d.since=-Infinity
   tick=6
 }
 if(s.exhibit===0){
   camera.position.copy(d.point).addScaledVector(s.normal,2.05)
   camera.position.y=1.58
   camera.lookAt(d.point)
   d.plan=true
   const skyBeforePlan=d.variant, switches=d.value
   d.since=performance.now()-9500
   draw(19.75)
   if(!d.plan)throw Error("Plan vanished too early")
   extra.push(['plan',document.querySelector('canvas').toDataURL()])
   d.since=performance.now()-10000
   draw(19.95)
   if(d.plan||d.variant!==skyBeforePlan||d.value!==switches)throw Error("Sky not restored after ten seconds")
   const originalRandom=Math.random, variants=new Set()
   for(let i=0;i<6;i++){
    d.since=-1000
    try{Math.random=()=>.5;button.click()}finally{Math.random=originalRandom}
    d.since-=900
    variants.add(d.variant)
    draw(20+i*.1)
    extra.push(['space'+d.variant,document.querySelector('canvas').toDataURL()])
   }
   if(variants.size!==6)throw Error('Repeated sky')
   d.variant=0
   const keeper=scene.children.find(o=>o.userData.owner===s.id)
   if(keeper?.userData.action!=="observe")throw Error("Telescope missing")
   camera.position.copy(d.point).lerp(s.host,.5).addScaledVector(s.normal,3.4)
   camera.position.y=1.55
   camera.lookAt(d.point.clone().lerp(s.host.clone().setY(1.35),.5))
   d.plan=true
   draw(20.65)
   draw(20.78)
   const overlay=new scene.constructor()
   const voice=serviceVoices(overlay)
   voice.update(camera,0)
   const sample=document.createElement("canvas")
   sample.width=bubbleWidths.at(-1)
   sample.height=120
   const ctx=sample.getContext("2d")
   const seen=new Set()
   for(let i=0;i<24;i++){
     const variant=i%6
     voice.describeSky(keeper,{variant})
     voice.update(camera,.05)
     const bubble=overlay.children.at(-1)
     if(!bubble.visible)throw Error("Missing astronomer line")
     const shown=bubble.material.map.image.toDataURL()
     if(seen.has(shown))throw Error("Repeated astronomer line")
     seen.add(shown)
     if(![0,1,2,3].some(j=>{
       drawCaption(ctx,skyText[variant][j])
       return sample.toDataURL()===shown
     }))throw Error("Wrong sky commentary "+variant)
   }
   voice.describeSky(keeper,d)
   voice.update(camera,.05)
   if(seen.has(overlay.children.at(-1).material.map.image.toDataURL()))throw Error("Missing secret reaction")
   extra.push(['keeper',document.querySelector('canvas').toDataURL()])
   d.plan=false
   camera.position.copy(d.point).addScaledVector(s.normal,2.05)
   camera.position.y=1.58
   camera.lookAt(d.point)
   tick=20
 }
 draw(++tick)
 return [s.exhibit,document.querySelector("canvas").toDataURL()]
 })
 if(location.search.includes("sleepers") || window.checkSleepers){
   for(const mesh of scene.children.filter(o=>o.userData.sleeper!==undefined)){
    const normal=mesh.material.uniforms.wallNormal.value
    for(const side of [-1,0,1]){
      camera.position.copy(mesh.position).addScaledVector(normal,1.5)
      camera.position.y=1.58
      camera.position.x+=side*normal.z*1.35
      camera.position.z-=side*normal.x*1.35
      camera.lookAt(mesh.position)
      draw(++tick)
      mesh.userData.nextReply=0
      update(performance.now())
      button.click()
      update(performance.now())
      if(!mesh.userData.nextReply || !replyBubble.visible)throw Error("Missing sleeper speech "+mesh.name+" side "+side)
      draw(tick)
      extra.push(['sleep'+mesh.userData.sleeper+'_'+side,document.querySelector('canvas').toDataURL()])
    }
   }
 }
 return pictures.concat(extra)
  }`,
    },
    write: false,
    bundle: true,
    minify: true,
    loader: { ".mp3": "dataurl" },
    plugins: [(await import("../textures.mjs")).textures],
  });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const fixture = require("./fixture.cjs")(outputFiles[0]);
  try {
    for (const seed of process.argv.length > 2
      ? process.argv.slice(2)
      : ["AAA-000", "AAA-002", "AAA-004"]) {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 620 },
      });
      page.on("pageerror", console.error);
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text().slice(-800));
      });
      await page.goto(fixture.url);
      await page.setContent(
        "<style>body{margin:0}</style><button id='service'><span></span></button><svg id='note'></svg>",
      );
      await page.evaluate((seed) => (location.hash = "seed=" + seed), seed);
      await page.addScriptTag(fixture.script);
      if (process.env.CHECK_SLEEPERS)
        await page.evaluate(() => (window.checkSleepers = true));
      for (const [names, url] of await page.evaluate(() => window.check())) {
        console.log(seed, names);
        require("fs").writeFileSync(
          "tmp/tests/exhibit-" + names + ".png",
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
