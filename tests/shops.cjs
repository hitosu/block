const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops,shopCatalog} from "./src/shops.js"
 import {finishDrink,updateVision} from "./src/drinksVision.js"
 import {comedy} from "./src/comedy.js"
 import {renderer} from "./src/render.js"
 import {servicePrompt} from "./src/services.js"
 const {camera,ready,draw,scene,animate}=renderer()
 window.check=async()=>{
 await ready
 const update=servicePrompt(camera,scene), button=document.querySelector("#service")

 const result=[]
 const doors=shops.filter(s=>s.entrance)
 if(doors.length!==48)throw Error("Missing entrances "+doors.length)
 const door=doors[0],center=door.entrance.center
 camera.position.copy(center).addScaledVector(door.normal,3);camera.lookAt(center);draw(0)
 result.push(["entrance",document.querySelector("canvas").toDataURL()])
 const bar=shops.find(s=>s.format==="bar")
 finishDrink(camera,bar,{})
 finishDrink(camera,{format:"takeout"},camera)
 if(camera.userData.drinks)throw Error("Wrong drink credited")
 for(let n=1;n<=16;n++){
   finishDrink(camera,bar,camera)
   if(n===4||n===5||n===10){
     updateVision(camera,2)
     const expected=n/15
     if((camera.userData.drinks.double>0)!==(n>=10))throw Error("Double vision threshold")
     if(Math.abs(camera.userData.drinks.strength-expected)>.01)throw Error("Drink threshold "+n)
     draw(0)
     result.push(["vision-"+n,document.querySelector("canvas").toDataURL()])
   }
 }
 if(camera.userData.drinks.count!==15)throw Error("Drink cap")
 updateVision(camera,2)
 if(camera.userData.drinks.count!==14)throw Error("Drink decay")
 updateVision(camera,112)
 updateVision(camera,4)
 if(camera.userData.drinks.strength||camera.userData.drinks.count)throw Error("Vision did not clear")
 let t=0
 for(const s of shops.filter(s=>['salvage','melon','mochi'].includes(s.kind)||s.mic||s.press||s.kind==='skewer'||s.parcels||s.demo?.tile===0||s.exhibit===4)){
 const point=s.kind==="salvage"?s.demo.point.clone().setY(1.32):s.mic?.point||s.demo?.point||s.press?.options[0].point||s.host.clone().setY(1.3)
 camera.position.copy(point).addScaledVector(s.normal,s.kind==='skewer'?1.7:2.55)
 camera.position.y=1.56;camera.lookAt(point);camera.updateMatrixWorld();draw(++t)
 update(performance.now())
 if(s.mic||s.demo?.tile===0||s.press){
 button.click()
 if(s.mic&&!s.mic.comic||s.demo&&!s.demo.count||s.press&&s.press.since<0)throw Error(s.name+" blocked by "+button.innerText)
 }
 draw(++t)
 if(s.press){
   const p=s.press
   if(p.index!==p.options[0].design)throw Error("Wrong print")
   p.since-=2000
   camera.position.copy(p.point).addScaledVector(s.normal,1.1)
   camera.position.y=1.55;camera.lookAt(p.point);camera.updateMatrixWorld();draw(++t);update(performance.now());button.click()
   if(p.flight?.recipient!==camera||p.flight.design===p.index)throw Error("Print pickup "+button.innerText)
   draw(++t)
 }
 if(s.kind==="salvage"){
   const d=s.demo
   for(const i of [0,1,2]){
     const bug=d.switches.keys.find(m=>m.userData.pick===i&&m.geometry.type==="PlaneGeometry")
     camera.lookAt(bug.getWorldPosition(point));camera.updateMatrixWorld();update(performance.now());button.click()
     if(!d.launch?.[i])throw Error("Missing insect "+i+" "+button.innerText)
     d.at-=300
   }
   const trail=d.switches.keys[0].parent.children.filter(o=>o.isSprite)
   if(trail.length!==24||trail.some((o,i)=>o.material.depthWrite||o.material.opacity>=1||(i%8&&o.material.opacity>=trail[i-1].material.opacity)))throw Error("Trail opacity")
   const petals=d.switches.keys.filter(m=>m.geometry.type==="SphereGeometry"&&m.parent.parent!==scene)
   if(petals.length!==21)throw Error("Missing petals")
   for(const age of [0,500,1000,3900,7500,8100]){
     d.launch=d.launch.map(()=>performance.now()-age)
     draw(++t)
     for(const m of petals){
       if(m.parent.rotation.x>0||m.parent.rotation.x<-.63)throw Error("Petal below dock")
     }
   }
   d.launch=d.launch.map(()=>performance.now()-2300)
   camera.position.copy(d.point).addScaledVector(s.normal,1.28).setY(1.74)
   camera.lookAt(d.point.clone().setY(1.57));draw(++t)
   result.push(["flight",document.querySelector("canvas").toDataURL()])
   camera.position.copy(d.point).addScaledVector(s.normal,.82).setY(1.94)
   camera.lookAt(d.point.clone().setY(1.23));draw(++t)
 }
 if(s.parcels){
   if(s.parcels.slice(0,2).some(p=>p.point.y!==s.dropPoint.y))throw Error("Postal target off counter")
   if(new Set(s.parcels.map(p=>p.style)).size!==12)throw Error("Missing parcel designs")
   const boxes=scene.children.filter(o=>o.name==="Postal parcel"&&o.visible)
   if(boxes.length<s.parcels.length)throw Error("Missing parcels")
   const labels=boxes.map(o=>o.material.uniforms.rect.value.clone())
   const original=camera.position.clone()
   camera.position.addScaledVector(s.normal.clone().set(s.normal.z,0,-s.normal.x),2)
   animate(camera,t+=.1)
   if(boxes.some((o,i)=>!o.material.uniforms.rect.value.equals(labels[i])))throw Error("Parcel flipped")
   camera.position.copy(original)
 }
 result.push([s.kind,document.querySelector("canvas").toDataURL()])
 }
 const club=shops.find(s=>s.mic)
 if(!club)throw Error("Missing Open Mic")
 camera.position.copy(club.entry).addScaledVector(club.normal,2.25)
 camera.position.y=1.55;camera.lookAt(club.mic.point)
 const m=club.mic
 const testMic={...m,comic:null}
 const show=comedy(scene,{mic:testMic})
 const solo={a:{sprite:{position:m.point.clone(),scale:{y:1},userData:{}},wait:18.3}}
 testMic.start(solo)
 show(camera,.1)
 if(testMic.elapsed)throw Error("Street counted as audience")
 camera.position.addScaledVector(club.normal,-2.5)
 show(camera,.1)
 if(!testMic.elapsed||testMic.player)throw Error("Solo player not counted")
 for(let i=0;i<181;i++)show(camera,.1)
 if(!testMic.farewell||!testMic.comic)throw Error("No goodbye")
 for(let i=0;i<24;i++)show(camera,.1)
 if(testMic.comic)throw Error("Never left")
 camera.position.addScaledVector(club.normal,2.5)
 // Let the test click from outside finish, then claim the platform silently.
 for(let i=0;i<181;i++)animate(camera,t+=.1)
 camera.position.copy(club.entry).addScaledVector(club.normal,-2.1)
 camera.position.y=1.58
 camera.lookAt(club.entry.clone().setY(1.35))
 let first,called=false
 const seen=new Set()
 for(let i=0;i<1500;i++){
   animate(camera,t+=.1)
   if(!m.player||m.comic) throw Error('Lost silent stage')
   const listeners=[...(club.audience??[])].filter(([v,k])=>k && v.nodes.length===1 && v.nodes[0][2]===0)
   if(listeners.length) first??=t
   if(first && (!listeners.length||listeners.length>2))throw Error('Gap during audience swap')
   for(const [v] of listeners)seen.add(v)
   if(first && t-first>10 && !called && scene.children.some(o=>o.isSprite&&o.visible&&o.renderOrder===10000&&o.position.distanceTo(club.entry)<3)){
     draw(t+.01)
     result.push(['heckle',document.querySelector('canvas').toDataURL()])
     called=true
   }
   if(first && t-first>75 && seen.size>=3)break
 }
 console.log("Open Mic audience",seen.size,called)
 if(!called||seen.size<3)throw Error('No heckle or turnover '+seen.size)
 update(performance.now())
 button.click()
 if(!m.comic||m.comic.a)throw Error("Cannot tell joke from stage")
 for(let i=0;i<185;i++)animate(camera,t+=.1)
 if(!m.player||m.comic||!m.reaction[0]?.length)throw Error('Lost audience after joke')
 camera.position.copy(club.entry).addScaledVector(club.normal,1.25)
 camera.position.y=1.55;camera.lookAt(m.point)
 let cheered=false,cat=false,waited=false
 for(let i=0;i<30000;i++){
 const waiting=m.comic?.a && !m.elapsed && ![...(club.audience??[])].some(([v,k])=>k && v.a.wait>0)
 const before=m.recruit && scene.userData.walkers.filter(a=>a.guest?.stage==='street' && !a.streetWalking && a.guest.stop!==club)
 t+=.1;animate(camera,t)
 if(waiting){
   if(m.elapsed>0)throw Error('Performed for an empty room')
   waited=true
 }
 if(before && before.some(a=>a.guest.stop===club && a.guest.stage==='street'))throw Error('Recruited a stationary guest')
 if(m.comic?.cat && !cat && m.elapsed>.5){
   cat=true
   camera.lookAt(m.stool)
   draw(t+.01);result.push(['cat-mic',document.querySelector('canvas').toDataURL()])
 }
 if(!m.comic?.cat&&m.comic?.a&&!cheered&&m.elapsed>1){
   const delta=m.comic.a.sprite.position.clone().sub(m.stool)
   if(delta.x*club.normal.z-delta.z*club.normal.x<.7)throw Error("Comic through stool")
   camera.lookAt(m.comic.a.sprite.position)
   update(performance.now())
   if(!button.textContent.includes('Cheer up'))throw Error("No cheer prompt "+button.textContent)
   button.click()
   const time=m.elapsed
   animate(camera,t+=.1)
   if(m.elapsed!==time)throw Error("No thanks")
   draw(t+.01);result.push(['thanks',document.querySelector("canvas").toDataURL()])
   cheered=true
 }
 if(waited&&cat&&cheered&&m.comic?.a&&!m.comic.cat&&club.mic.reaction.some(r=>r?.length)){
 draw(t+.01);result.push(['audience',document.querySelector("canvas").toDataURL()]);return result
 }
 }
 throw Error("Missing response, cat="+cat+" cheered="+cheered)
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
    for (const seed of ["AAA-004"]) {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 620 },
      });
      page.on("pageerror", console.error);
      page.on("console", (m) => console.log(m.text().slice(0, 120)));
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
