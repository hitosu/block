const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {turnTrain,decodeDial,dialCode,solutions,starts} from "./src/clockTrain.js"
 for(let n=0;n<64;n++){
   let a=decodeDial(n)
   const {distance}=solutions[n]
   if(distance>6||starts.includes(n)&&distance<4)throw Error("Clock difficulty")
   for(let k=0;k<distance;k++)a=turnTrain(a,solutions[dialCode(a)].move)
   if(dialCode(a)!==0)throw Error("Clock unreachable")
 }
 if(dialCode(turnTrain(turnTrain([0,1,2],0),1))===dialCode(turnTrain(turnTrain([0,1,2],1),0)))throw Error("Order irrelevant")
 import {paperbacks} from "./src/paperbacks.js"
 import {tryDemo} from "./src/showpieces.js"
 import {shops} from "./src/shops.js"
 import {servicePrompt} from "./src/services.js"
 import {renderer} from "./src/render.js"
 document.body.style.cssText="margin:0;height:100vh"
 const {camera,scene,ready,draw}=renderer()
 window.check=async()=>{
 await ready
 const shots=[],views=[]
 document.body.insertAdjacentHTML("beforeend",'<button id="service"><span></span></button>')
 const prompt=servicePrompt(camera,scene)
 let t=0
 const button=document.querySelector("#service")
const activities=scene.userData.activities
let now=performance.now()
performance.now=()=>now
function aim(s,p,range=1.8){
 camera.position.copy(p).addScaledVector(s.normal,range).setY(1.57)
 camera.lookAt(p);camera.updateMatrixWorld()
}
function next(dt=80){now+=dt;draw(t+=dt/1000);prompt(now)}
for(const kind of location.hash.includes("MNG")?["books"]:["bike","watch","dance","junk","arcade","cloth","radio","ink","barber","post","washer","cleaner","books"]){
 const s=shops.find(o=>o.kind===kind)
 if(!s){if(location.hash.includes("classic"))throw Error("Missing "+kind);continue}
 const act=activities.filter(a=>a.point.distanceTo(s.host)<4)
 const d=s.demo
 const events=[],react=s.react
 s.react=name=>{events.push(name);react(name)}
 function select(i){
   const key=d.switches.keys.find(o=>o.userData.pick===i)
   camera.lookAt(key.getWorldPosition(s.host.clone()));camera.updateMatrixWorld();next()
   if(d.switches.hover!==i)throw Error("Cannot aim "+kind+" "+i+" "+button.textContent)
   if(kind==="dance"&&i){
     const head=s.host.clone().setY(1.94).project(camera)
     if(Math.abs(head.x)>1||Math.abs(head.y)>1)throw Error("Dancer out of view "+head.toArray())
   }
   button.click();next(320)
 }
 const look=(re)=>act.find(a=>re.test(a.label))
 const snap=()=>shots.push(document.querySelector('canvas').toDataURL())
 if(kind==="books"){
   const target=s.entry.clone().addScaledVector(s.normal,-2.76).setY(.96)
   if(d.point.distanceTo(target)>.001)throw Error("Reader off centre")
   if(Math.abs(s.host.clone().sub(s.entry).dot(s.normal.clone().set(s.normal.z,0,-s.normal.x)))<1.2)throw Error("Bookseller blocking screen")
   aim(s,d.point.clone().setY(1.47),3.32);next();next()
   views.push(document.querySelector("canvas").toDataURL())
   if(s.variant===2){
     const keys=d.switches.keys,center=d.point.clone().setY(d.point.y+.51)
     aim(s,center,1.34);next();next();snap()
     const tap=i=>{
       const p=keys[i].getWorldPosition(center.clone()).project(camera)
       if(!keys[i].visible||Math.max(Math.abs(p.x),Math.abs(p.y))>1)throw Error("Outside reader")
       const count=d.count
       prompt.tap(p.x,p.y);next(300)
       if(d.count!==count+1)throw Error("Comic tap blocked "+i)
     }
     tap(0);snap()
     for(const key of keys.filter(k=>k.visible)){
       const y=360-(key.position.y-.51)*750,half=key.scale.y*375
       if(y-half<=23||y+half>=696)throw Error("Manga controls overlap frame")
     }
     tap(1);snap();tap(0);tap(1);snap();tap(0);tap(3)
     for(let i=0;i<8;i++)for(let path=0;path<8;path++){
       d.use(i,true)
       for(let k=0;k<3;k++)d.use((path>>k)&1,true)
       if(d.buttons.length!==2)throw Error("Comic ending missing")
       d.use(0,true)
       if(d.buttons.length!==4)throw Error("Missing back")
       d.use(3,true)
       if(d.buttons.length!==8)throw Error("Missing shelf")
     }
     console.log("8 issues, 64 routes")
     continue
   }
   if(location.hash.includes("MNG"))throw Error("No manga")
   const keys=d.switches.keys
   const center=d.point.clone().addScaledVector(s.normal,.04);center.y+=.51
   aim(s,center,1.37);next()
   const aimKey=i=>{
     camera.lookAt(keys[i].getWorldPosition(center.clone()));camera.updateMatrixWorld()
     next(300);next()
     if(d.switches.hover!==i||button.textContent!==d.buttons[i])throw Error("Wrong hover "+i)
     const c=keys[i].material.map.image.getContext("2d")
     if(c.getImageData(5,5,1,1).data[1]<210)throw Error("Missing highlight")
   }
   for(let i=0;i<6;i++)aimKey(i)
   views.push(document.querySelector('canvas').toDataURL())
   const tap=keys[0].getWorldPosition(center.clone()).project(camera)
   prompt.tap(tap.x,tap.y)
   if(d.buttons[0]!==paperbacks[0].pages[0][1])throw Error("Wrong tap")
   aimKey(1)
   views.push(document.querySelector('canvas').toDataURL())
   button.click();next(330)
   if(d.buttons[0]!==paperbacks[0].pages[2][1])throw Error("Wrong branch")
   d.use(2,true)
   for(let b=0;b<6;b++){
     const ends=new Set()
     for(let path=0;path<8;path++){
       d.use(b,true)
       let node=0
       for(let step=0;step<3;step++){
         const option=(path>>step)&1
         const passage=paperbacks[b].pages[node]
         if(d.buttons[option]!==passage[1+2*option])throw Error("Wrong choice")
         d.use(option,true)
         node=passage[2+2*option]
       }
       if(d.buttons[0]!=="Read again")throw Error("No ending")
       ends.add(node)
       d.use(1,true)
     }
     if(ends.size!==4)throw Error("Missing ending")
   }
   aim(s,center,1.37);next()
   console.log("Bookshop: 48 paths, 24 endings")
   snap();continue
 }
 if(d?.buttons){
 aim(s,d.point.clone().setY(kind==='bike'?.65:1.27))
 if(kind==="dance"){
   aim(s,s.host.clone().setY(1.25),2.45);next()
   const idle=()=>d.switches.keys.every((k,i)=>k.visible===(i===0))
   if(!idle())throw Error("Not idle")
   views.push(document.querySelector("canvas").toDataURL())
   select(0)
   next(1230)
   const move=()=>d.jump>0?2:d.step<0?1:3
   const wrong=move()%3+1
   next(550);select(wrong)
   if(!idle()||!events.includes("miss"))throw Error("Did not lose")
   select(0)
   const moves=[]
   for(let round=1;round<=6;round++){
     next(round===1?1230:830)
     for(let j=0;j<round;j++){
       if(j===round-1)moves.push(move())
       else if(move()!==moves[j])throw Error("Sequence changed")
       next(780)
     }
     for(const i of moves)select(i)
     if(round===3)views.push(document.querySelector("canvas").toDataURL())
   }
   if(!idle()||!events.includes("dance")||!Number.isFinite(d.show))throw Error("No light show")
   snap();continue
 }
 next()
 if(kind==='junk')for(let i=1;i<d.buttons.length;i++){d.at=-Infinity;tryDemo(s,i)}
 d.at=-Infinity;tryDemo(s,kind==='radio'?3:0);next(750)
 if(kind==="bike"){
 for(let i=1;i<=3;i++){
 for(let k=0;k<2&&!d.buttons[i].startsWith("True")&&!d.buttons[0].startsWith("Fit");k++){tryDemo(s,i);next(400)}
 }
 if(!d.buttons[0].startsWith("Fit"))throw Error("Wheel unbalanced")
 }
 if(kind==="watch"&&s.variant!==0){
 for(let i=0;i<6&&!d.buttons[0].startsWith("Rebuild");i++){
   const marks=d.switches.keys.map(o=>Math.round(-o.parent.rotation.z*2/Math.PI))
   select(solutions[dialCode(marks)].move)
 }
 if(!events.includes("clock"))throw Error("Silent clock")
 if(!d.buttons[0].startsWith("Rebuild"))throw Error("Clock jammed")
 }
 if(kind==="junk"&&!d.blessing)throw Error("No fox blessing")
 if(kind==="radio"){
 if(d.signal===1)throw Error("Antenna stuck")
 tryDemo(s,3);next(420);tryDemo(s,3);next(420)
 if(d.signal!==1)throw Error("No station")
 tryDemo(s,1);next(1200)
 }
 }else if(s.cabinets){
 const game=s.cabinets[0];aim(s,game.point,1);next();button.click();next(400)
 if(!game.hint)throw Error('Cabinet did not start')
 }else if(s.fitting){
 for (const y of [1.31,1.55,.98]){
 aim(s,s.fitting.point.clone().setY(y));next();button.click()
 }
 if(!s.fitting.fabric||!s.fitting.sash||!s.fitting.look)throw Error('Fitting controls')
 for(const preset of s.fitting.presets){
   aim(s,preset.center,1.28);next()
   if(button.textContent!==preset.label)throw Error("Cannot select "+preset.label+" got "+button.textContent)
   button.click();next()
   for(const key of ["look","sash","fabric"])if(s.fitting[key]!==preset.outfit[key])throw Error("Preset mismatch")
 }
 views.push(document.querySelector('canvas').toDataURL())
 aim(s,s.fitting.point,2.1)
 next()
 }else if(s.dials){
 for(const q of s.dials){
 aim(s,q.point,2.25);next();button.click()
 }
 aim(s,s.washers.clone().setY(.74),4.2);next(1300)
 if(kind==='washer'&&s.dials.some(a=>!isFinite(a.effect.value)))throw Error('Missing bubbles')
 if(kind==='cleaner'&&s.dials.some(a=>!a.frozen))throw Error('Missing hold')
 }else{
 const a=look(/^(Route|Select tattoo|Try a haircut)/)
 if(!a)throw Error('Missing activity '+kind)
 aim(s,a.point,1.5);next()
 if(button.textContent!==a.label)throw Error('Blocked '+kind+' '+button.textContent)
 button.click();next(1600)
 if(kind==="barber"){
   look(/^Change hologram/).run();look(/^Change hologram/).run()
   for(let j=0;j<3;j++){
     look(/^Fit accessories/).run()
     next(860)
     views.push(document.querySelector('canvas').toDataURL())
   }
 }
 if(kind==="ink"){
   if(s.variant!==4){a.run();a.run()}
   for(let i=0;i<3;i++)look(/^Change ink/).run()
   look(/^Layer a border/).run()
   const preview=scene.children.find(o=>o.material?.map?.isCanvasTexture&&o.material.map.image.width===512&&o.material.map.image.height>700&&o.position.distanceTo(a.point)<.12).material.map.image
   for(const dt of [350,450]){
     next(dt)
     views.push(preview.toDataURL())
     const pixels=preview.getContext("2d").getImageData(110,150,290,140).data
     let bright=0
     for(let i=1;i<pixels.length;i+=4)if(pixels[i]>200)bright++
     if(bright<100||bright>290*140*.8)throw Error("Ink preview washed out")
   }
 }
 }
 if(!["arcade","cloth"].includes(kind)&&!events.length)throw Error("No reaction "+kind)
 if(kind==="bike"&&!events.includes("true"))throw Error("No mechanic")
 next(160)
 console.log(kind,button.textContent,events.join("/"))
 snap()
}

 prompt.dispose()
 return shots.concat(views)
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
    const seed = process.argv[2]||"classic";
    await page.goto(fixture.url + "#seed=" + seed);
    await page.addScriptTag(fixture.script);
    const shots = await page.evaluate(() => window.check());
    shots.forEach((url, i) =>
      require("fs").writeFileSync(
        "tmp/tests/check" + seed + i + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      ),
    );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
