const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops,signSize,shopCatalog} from "./src/shops.js"
 import {interiorSign} from "./src/retail.js"
 import {renderer} from "./src/render.js"
 import {servicePrompt} from "./src/services.js"
 import {catScuffles,fightAudience} from "./src/scuffles.js"
 import {Box3} from "three"
 const {camera,ready,draw,scene,animate}=renderer()
 window.check=async()=>{
 await ready
 const pictures=[]
 function checkSign(s,w,h,vertical){
   const ratio=vertical?.5:s.key==="volt"?3/.68:s.key==="mic"?3:
     s.variant!==undefined||s.exhibit!==undefined||s.ware>=0||s.dish>=24?2:s.dish>=0?2.25:4.5
   if(!(Math.abs(w/h-ratio)<.001))throw Error(s.name+" bad aspect "+w/h+" expected "+ratio)
 }
 for(const face of scene.userData.signs)
   checkSign(face.shop,face.width,face.height,face.center.y>3&&face.shop.mount==="vertical")
 for(const item of shopCatalog){
   const {variant,exhibit,tile,sign,...base}=shops[item.template]
   const s={...base,...item}
   for(const width of [2,5])checkSign(s,...signSize(s,width,1))
   if(s.kind==="cafe")continue
   for(const width of [4.29,7.29]){
     const parts=[]
     interiorSign(s,0,width,(kind,x,y,z,w,h,d)=>parts.push({kind,x,y,z,w,h,d}),()=>{})
     const [frame,face,strip]=parts
     checkSign(s,face.w,face.h)
     if(frame.w<=face.w||frame.w>face.w+.1||strip.w>face.w||
        strip.y-strip.h/2<=face.y+face.h/2||strip.y+strip.h/2>frame.y+frame.h/2||
        strip.z-strip.d/2>frame.z+frame.d/2||strip.z+strip.d/2>face.z+face.d/2)
       throw Error(s.name+" misaligned sign trim at "+width)
   }
 }
 const dome=scene.userData.signs.find(f=>f.shop.exhibit===0&&f.center.y<3)
 if(dome)shot("planetarium-sign",dome.shop,dome.center,2,0,1.58)
 const opt=shops[0]
 const sign=scene.userData.signs.find(f=>f.shop===opt&&f.center.y<3)
 if(sign)shot("optics",opt,sign.center,2.3,0,1.58)
 const volt=shops.find(s=>s.key==="volt")
 const aim=servicePrompt(camera,scene)
 if(volt){
   shot("volt-sign",volt,volt.entry.clone().setY(3.3),5.6,0,1.55)
   shot("volt",volt,volt.entry.clone().setY(1.31),2.3,0,1.55)
   for(const [i,g] of volt.demo.guitars.entries()){
     camera.position.copy(g.point).addScaledVector(volt.normal,1.42)
     camera.lookAt(g.point)
     camera.updateMatrixWorld()
     volt.demo.at=-Infinity
     aim(performance.now())
     document.querySelector('#service').click()
     if(volt.demo.selected!==i)throw Error('Cannot play '+g.label)
   }
 }
 if(volt){
   volt.demo.at=performance.now()
   shot("strum",volt,volt.host.clone().setY(1.1),2,0,1.35)
   if(scene.children.find(o=>o.userData.owner===volt.id)?.userData.action!=="strum")throw Error("No guitar pose")
 }
 const cinema=shops.find(s=>s.monitors)
 const tvs=scene.children.filter(o=>o.name==="Cinema preview")
 const panels=scene.children.filter(o=>o.name==="Laundry wall")
 if(![3,5].includes(tvs.length)||panels.length!==6)throw Error("Missing screens")
 function shot(name,shop,point,depth,time,y){
   camera.position.copy(point).addScaledVector(shop.normal,depth)
   camera.position.y=y
   camera.lookAt(point)
   draw(time)
   pictures.push([name,document.querySelector("canvas").toDataURL()])
 }
 shot("cinema",cinema,cinema.entry.clone().setY(1.38),2.5,1,1.54)
 if(cinema.demo)throw Error("Interactive cinema panel still present")
 const textures=tvs.map(m=>m.material.uniforms.film.value)
 if(new Set(textures).size!==tvs.length)throw Error("Repeated film")
 function checkFrames(active=-1){
   if(tvs.some((m,i)=>(m.material.uniforms.frame.value>0)!==(i===active)))throw Error("Unexpected playback")
 }
 checkFrames()
 for(const [i,tv] of tvs.entries()){
   const t=2+i*2
   shot("screen"+i,cinema,tv.position,.84,t,1.45)
   aim(performance.now())
   document.querySelector("#service").click()
   draw(t)
   if(cinema.trailer?.point!==cinema.monitors[i])throw Error("Cannot start TV "+i)
   checkFrames()
   draw(t+1.8)
   checkFrames(i)
 }
 draw(24)
 checkFrames()
 if(cinema.trailer)throw Error("Music still active")
 console.log("Independent trailers",tvs.length)
 for(const shop of shops.filter(s=>s.washers)){
   const p=shop.washers.clone()
   p.x-=shop.normal.z*1.08
   p.z+=shop.normal.x*1.08
   for(const t of [4,5])shot(shop.kind+t,shop,p,.87,t,.89)
   if(pictures.at(-1)[1]===pictures.at(-2)[1])throw Error("Static washer")
   shot(shop.kind+"-entry",shop,shop.washers,4,6,1.58)
 }
 const repair=shops.find(s=>s.kind==="drone")
 const fleet=repair.demo.drones
 if(fleet.length!==4)throw Error("Missing flight docks")
 const center=repair.entry.clone().setY(1.45).addScaledVector(repair.normal,-1.2)
 shot("docks",repair,center,repair.frontage*.57,7,1.58)
 for(const drone of fleet){
   camera.position.copy(drone.home).addScaledVector(repair.normal,1.1)
   camera.position.y=1.56
   camera.lookAt(drone.home)
   aim(performance.now())
   if(document.querySelector("#service span").textContent!=="Flight check")throw Error("Missing Flight check")
   document.querySelector("#service").click()
   if(!drone.flying)throw Error("Wrong launch")
 }
 for(let i=1;i<=30;i++)animate(camera,7+i*.1)
 if(fleet.some(d=>!d.flying||d.point.y<1.9))throw Error("No simultaneous flight")
 shot("flight",repair,center,repair.frontage*.57,10,1.58)
 for(let i=1;i<=53;i++)animate(camera,10+i*.1)
 if(fleet.some(d=>d.flying||!d.point.equals(d.home)))throw Error("Missed landing")
 const pair=[-1,1].map(x=>({x,z:16,h:0,next:1,wait:0,route:[[x,16],[x,21]],sprite:{userData:{}}}))
 const fight=catScuffles(scene,pair,()=>0)
 const cloud=scene.children.at(-1)
 fight(21)
 if(!pair.every(a=>a.scuffleStop))throw Error("No fight goal")
 pair[0].next++
 fight(.1)
 if(cloud.visible)throw Error("Fought alone")
 pair[1].next++
 fight(.01)
 fight(1.99)
 if(cloud.visible||pair.some(a=>a.sprite.userData.action!=="yowl"))throw Error("Missing face-off")
 fight(.02)
 fight(.5)
 if(!cloud.visible || pair.some(a=>a.sprite.visible))throw Error("No fight")
 camera.position.set(0,1.4,18)
 camera.lookAt(cloud.position)
 draw(7)
 pictures.push(["fight",document.querySelector("canvas").toDataURL()])
 const first=cloud.position.clone()
 fight(3)
 if(!cloud.visible||cloud.position.distanceTo(first)<.01)throw Error("Static fight")
 fight(3.07)
 if(!cloud.visible||pair.some(a=>Math.hypot(a.x-cloud.position.x,a.z-cloud.position.z)>.22))throw Error("Lost cats")
 fight(.03)
 if(cloud.visible||pair.some(a=>a.wait||a.scuffleStop||!a.route[a.next].retreat))throw Error("No retreat")
 const crowd=Array.from({length:5},(_,i)=>{
   const sprite=cloud.clone()
   sprite.position.set(i-2,1,14)
   sprite.visible=true
   return {x:i-2,z:14,height:1.7,sprite,streetWalking:true}
 })
 crowd[0].chat=true
 const observe=fightAudience(scene,crowd,()=>0)
 const bubble=scene.children.at(-1)
 const spot=cloud.position.clone().set(0,.4,16)
 camera.position.set(0,1.6,19)
 camera.lookAt(0,1.5,14)
 const boxes=scene.userData.signBlockers
 scene.userData.signBlockers=[new Box3().setFromCenterAndSize(spot.clone().set(0,1,15),spot.clone().set(8,2,.1))]
 observe(spot,camera,.1)
 if(crowd.some(a=>a.chat==="scuffle"))throw Error("Saw through wall")
 scene.userData.signBlockers=boxes
 observe(spot,camera,.65)
 if(!bubble.visible||crowd.filter(a=>a.chat==="scuffle").length!==3)throw Error("No spectator reaction")
 observe(spot.set(1,.4,16),camera,.1)
 if(crowd[2].yaw!==Math.atan2(1,2))throw Error("Not tracking cloud")
 observe(null,camera,.1)
 if(bubble.visible||crowd.some(a=>a.chat==="scuffle")||!crowd[0].chat)throw Error("Audience not released")
 return pictures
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
      : ["AAA-001"]) {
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

      for (const [names, url] of await page.evaluate(() => window.check())) {
        console.log(seed, names);
        require("fs").writeFileSync(
          "tmp/tests/detail-" + names + ".png",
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
