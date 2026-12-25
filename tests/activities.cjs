const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {machines} from "./src/retail.js"
 import {purchase} from "./src/counters.js"
 import {shops} from "./src/shops.js"
 import {servicePrompt} from "./src/services.js"
 import {renderer} from "./src/render.js"
 import {crossings} from "./src/rat.js"
 import {walls,vents} from "./src/district.js"
 import {tryDemo} from "./src/showpieces.js"
 document.body.style.cssText="margin:0;height:100vh"
 const {camera,scene,ready,draw,animate}=renderer()
 window.check=async()=>{
 await ready
 const shots=[]
 const machine=machines.find(m=>m.id%16!==14)
 const rng=Math.random
 try{
   Math.random=()=>((14-machine.id%16+16)%16-.5)/15
   machine.vend()
 }finally{Math.random=rng}
 const can=scene.children.find(c=>c.isSprite&&c.visible&&c.position.equals(machine.center))
 if(!can||Math.abs(can.scale.x/.078-1)>.001||can.scale.y!==.146)throw Error("Short can proportions")
 camera.position.copy(machine.stop).setY(1.38)
 camera.lookAt(machine.center)
 machine.update(camera,.28)
 camera.lookAt(can.position)
 camera.updateMatrixWorld()
 draw(0)
 const canShot=document.querySelector("canvas").toDataURL()
 machine.update(camera,.3)
 const menus=shops.filter(s=>s.dish>=0)
 if(menus.length!==37)throw Error("Missing takeaway menu")
 const shop=shops[18], d=shop.demo
 if(![4,6].includes(d.gardens.length))throw Error("Missing flowers")
 function snap(t){
 camera.updateMatrixWorld()
 draw(t)
 shots.push(document.querySelector("canvas").toDataURL())
 }
 let p=d.gardens[0].clone()
 p.y+=.3
 camera.position.copy(p).addScaledVector(shop.normal,1.16)
 camera.position.y+=.26
 camera.lookAt(p)
 snap(0)
 for(let i=0;i<3;i++){d.at=-Infinity;tryDemo(shop,i);if(!i)snap(.05)}
 snap(.1)
 document.body.insertAdjacentHTML("beforeend",'<button id="service"><span></span></button>')
 const prompt=servicePrompt(camera,scene)
 const owner=scene.children.find(o=>o.userData.owner===18)
 d.at=performance.now()-30000
 camera.position.copy(shop.host).addScaledVector(shop.normal,1.7).setY(1.45)
 camera.lookAt(shop.host.clone().setY(1.2))
 draw(.13)
 const aim=owner.position.clone();aim.y+=owner.scale.y*.17
 camera.lookAt(aim);camera.updateMatrixWorld()
 prompt(performance.now())
 const button=document.querySelector("#service")
 if(button.textContent!=="Give bouquet")throw Error("No gift prompt: "+button.textContent)
 button.click()
 if(d.stems.length||d.gift?.actor!==owner)throw Error("Wrong recipient")
 d.gift.at-=630
 prompt(performance.now());snap(.16)
 if(!/^Talk to [A-Za-z]+$/.test(button.textContent))throw Error("Talk not restored: "+button.textContent)
 d.gift.at-=2000;draw(.18)
 if(d.gift)throw Error("Gift still visible")
 prompt.dispose()
 const grate=vents.slice().sort((a,b)=>a.lengthSq()-b.lengthSq())[0]
 console.log(shop.name,grate.toArray())
 camera.position.copy(grate)
 camera.position.z+=2.6
 camera.position.y=1.35
 camera.lookAt(grate.clone().setY(1.12))
 snap(.2)
 snap(1.2)
 const routes=crossings(vents,walls);console.log('routes',routes.length)
 if(!routes.length)throw Error("No crossings")
 const rat=scene.getObjectByName("Gutter rat")
 draw(21);draw(21.52)
 if(!rat.visible)throw Error("No rat")
 const here=rat.position.clone()
 camera.position.copy(here).addScalar(.55);camera.lookAt(here);snap(21.52)
 const clock=performance.now.bind(performance)
 let offset=0
 performance.now=()=>clock()+offset
 for(const s of shops){
  if(s.demo?.buttons){
    const d=s.demo
    for(let j=0;j<d.buttons.length;j++){offset+=300;tryDemo(s,j)}
    camera.position.copy(d.point).addScaledVector(s.normal,1.75)
    camera.lookAt(d.point);camera.updateMatrixWorld()
    draw(22+s.id/10)
  }
 }
 offset+=4000;draw(31)
 const studio=shops[27].demo
 if(studio.capture||studio.photo?.width!==312||studio.photo.height!==312||studio.revision!==1)throw Error("Expected one square exposure")
 // The dryer panel and its drum both toggle the same latch. Tap each drum once.
 for(const activity of scene.userData.activities)if(!/^(Catch |Resume dryer|Matched!)/.test(activity.label))activity.run()
 for(const dial of shops[35].dials)scene.userData.activities.find(a=>a.point===dial.point).run()
 if(!shops[35].dials.every(d=>d.frozen))throw Error("Dryer")
 if(!shops[32].dials.every(d=>d.effect.value>0))throw Error("Laundry")
 draw(32)
 const stalls=[28,34,7,36].map(dish=>menus.find(s=>s.dish===dish).id)
 for(const id of stalls){
   const s=shops[id]
   camera.position.copy(s.front).addScaledVector(s.normal,2.05).setY(1.55)
   camera.lookAt(s.front.clone().setY(1.25))
   snap(33+id*.001)
 }
 camera.position.copy(grate).addScalar(1.1).setY(1.5)
 camera.lookAt(grate.clone().setY(.1))
 snap(34)
 const markets=shops.filter(s=>s.format==='market' && s.slots)
 if(markets.length!==7)throw Error("Missing markets "+markets.length)
 const cafes=shops.filter(s=>s.kind==="cafe")
 const counters=menus.concat(markets,cafes)
 const sample=markets.find(s=>s.kind==='optics')
 const stock=scene.children.filter(o=>o.name===sample.name+" stock")
 const frames=new Map()
 let slot=sample.slots[0]
 const side=sample.normal.clone().set(sample.normal.z,0,-sample.normal.x)
 function readFrame(angle,t){
   camera.position.copy(slot.origin).addScaledVector(sample.normal,1).addScaledVector(side,angle).setY(1.5)
   animate(camera,t)
   const mesh=stock.find(o=>o.visible&&Math.hypot(o.position.x-slot.origin.x,o.position.z-slot.origin.z)<.001)
   return mesh.material.uniforms.rect.value.toArray()
 }
 const seen=new Map(counters.map(s=>[s,new Set()]))
 for(let round=0;round<8;round++){
   slot=sample.slots[round%sample.slots.length]
   const rect=readFrame(-1,34.8+round)
   if(rect.join()!==readFrame(1,34.9+round).join())throw Error("Camera flipped a serving")
   frames.set(slot.variant,rect)
   for(const s of counters){
     const kinds=new Set(s.slots.map(slot=>slot.variant))
     if(kinds.size!==s.slots.length)throw Error("Matching portions "+s.name)
     for(const kind of kinds)seen.get(s).add(kind)
     const slot=s.slots[round%s.slots.length]
     const before=slot.variant
     if(!purchase(s,camera,slot)||slot.variant!==before)throw Error("Pickup "+s.name)
   }
   for(let step=0;step<5;step++)animate(camera,35+round+step*.12)
   for(const s of counters)s.refill=3.49
   animate(camera,35.6+round)
 }
 if(frames.size!==8)throw Error("Missing orientations")
 for(let i=0;i<4;i++){
   const [x,y,w,h]=frames.get(i), [u,v,a,b]=frames.get(i+4)
   if(Math.abs(x+w-u)>1e-6||y!==v||w!==-a||h!==b)throw Error("Bad mirror pair")
 }
 for(const [s,kinds] of seen)if(kinds.size!==8)throw Error("Missing servings "+s.name)
 shots.push(canShot)
 const cafe=menus.find(s=>s.dish===36)
 const keeper=scene.children.find(o=>o.userData.owner===cafe.id)
 const cat=scene.userData.cats[0],kitty=cat.sprite
 const perch=cafe.perch
 const second=scene.userData.cats[1]
 function approach(a){
   const x=perch.x+cafe.normal.x,z=perch.z+cafe.normal.z
   const path=[[x,z],[x,z],[perch.x,perch.z,0,0,perch.y],[x,z],[x+cafe.normal.x,z+cafe.normal.z]]
   path.destination=cafe
   Object.assign(a,{route:path,next:1,wait:0,x,z,h:0})
 }
 approach(cat);approach(second)
 animate(camera,43.3)
 if(cat.next!==2||second.next!==4)throw Error("Double booking on simultaneous jump")
 const route=[[perch.x,perch.z,0,0,perch.y],[perch.x+cafe.normal.x,perch.z+cafe.normal.z]]
 Object.assign(route,{destination:cafe,sleep:true,petChecked:true})
 Object.assign(cat,{route,x:perch.x,z:perch.z,next:1,wait:12})
 camera.position.copy(perch).addScaledVector(cafe.normal,2.05).setY(1.55)
 camera.lookAt(perch.clone().setY(1.51))
 cafe.pet={route:cat.route,cat,elapsed:0,line:1,reply:0}
 approach(second)
 animate(camera,43.4)
 if(second.next!==4)throw Error("Jumped on a sleeping cat")
 let t=44
 for(let i=0;i<32&&cafe.pet?.elapsed<.8;i++)animate(camera,t+=.1)
 snap(t)
 if(!kitty.visible||kitty.userData.action!=="sleep")throw Error("Lost the sleeping cat")
 if(keeper.userData.action!=="pet"||cat.sprite.userData.purrUntil)throw Error("Expected keeper first")
 for(let i=0;i<11;i++)animate(camera,t+=.1)
 snap(t)
 if(!kitty.userData.purrUntil||!cat.route.sleep)throw Error("Expected sleepy purr")
 cat.wait=0
 animate(camera,t+.1)
 if(cafe.pet||keeper.userData.action==="pet")throw Error("Visit not released")
 for(let k=0;k<6;k++)animate(camera,t+=.1)
 approach(second)
 animate(camera,t+=.1)
 if(second.next!==2)throw Error("Vacated counter still blocked")
 for(const s of markets.sort((a,b)=>a.ware-b.ware)){
   camera.position.copy(s.front).addScaledVector(s.normal,2.08).setY(1.65)
   camera.lookAt(s.front.clone().setY(1.12))
   snap(t+=.1)
 }
 for(const s of cafes){
   for(const angle of [-1,1]){
     camera.position.copy(s.front).addScaledVector(s.normal,.97).setY(1.56)
     camera.position.x+=s.normal.z*angle*1.48
     camera.position.z-=s.normal.x*angle*1.48
     camera.lookAt(s.front.clone().setY(1.22))
     camera.updateMatrixWorld()
     if(s.product===68)snap(t+=.1)
     else animate(camera,t+=.1)
     const rear=scene.children.find(o=>o.visible&&o.name===s.name+" stock"&&Math.hypot(o.position.x-s.back.x,o.position.z-s.back.z)<.001)
     if(!rear)throw Error("No rear plate "+s.name)
     rear.updateMatrixWorld()
     for(const x of [-.5,.5])for(const y of [-.5,.5]){
       const corner=s.back.clone().set(x,y,0).applyMatrix4(rear.matrixWorld)
       if(corner.sub(s.back).dot(s.normal)<-.205)throw Error("Plate behind panel "+s.name)
     }
   }
 }
 console.log(scene.userData.activities.length,"room actions")
 return shots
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
    const page = await browser.newPage({
      viewport: { width: 720, height: 540 },
    });
    page.on("pageerror", console.error);
    page.on("console", (m) => console.log(m.text().slice(0, 120)));
    await page.goto(fixture.url + "#seed=classic");
    await page.addScriptTag(fixture.script);
    const shots = await page.evaluate(() => window.check());
    shots.forEach((url, i) =>
      require("fs").writeFileSync(
        "tmp/tests/grate" + i + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      ),
    );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
