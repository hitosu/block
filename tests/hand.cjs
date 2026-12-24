const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {repairCircuit} from "./src/repairDesk.js"
 import {sectorLines} from "./src/memoryTerminal.js"
 import {shops} from "./src/shops.js"
 import {servicePrompt} from "./src/services.js"
 import {renderer} from "./src/render.js"
 document.body.style.cssText="margin:0;height:100vh"
 const {camera,scene,ready,animate,draw}=renderer()
 window.check=async()=>{
 await ready
 const shots=[]
 document.body.insertAdjacentHTML("beforeend",'<button id="service"><span></span></button>')
 const prompt=servicePrompt(camera,scene),button=document.querySelector("#service")
 const shop=shops[53],game=shop.duel
 const clock=performance.now.bind(performance)
 let offset=0
 performance.now=()=>clock()+offset
 const normal=shop.normal
 const point=shop.duelPoint.clone()
 camera.position.copy(point).addScaledVector(normal,1.15).setY(1.58)
 const snap=()=>{
 camera.updateMatrixWorld();prompt(performance.now());draw(offset/1000)
 shots.push(document.querySelector("canvas").toDataURL())}
 camera.lookAt(point.clone().setY(1.31));snap()
 const original=Math.random
 for(const i of [0,1,2]){
  const p=game.keys[i].getWorldPosition(point.clone())
  camera.lookAt(p);snap()
  if(game.hover!==i)throw Error("No hover "+button.textContent)
  Math.random=()=>((2*i)%3+.1)/3
  if(i===1)prompt.tap(0,0);else if(i===2)prompt.vend();else button.click()
  Math.random=original
  if(!game.busy)throw Error("Round missing")
  game.play((i+1)%3)
  camera.lookAt(point.clone().setY(1.28))
  offset+=710;snap()
  offset+=1150;snap()
  if(game.outcome!==(3-i)%3||game.busy)throw Error("Round lock or result")
 }
 if(shop.slots.some(s=>s.empty))throw Error("Game took stock")
 console.log("Three rounds completed")
 const repair=shops.find(s=>s.kind==="repair"),d=repair.demo
 camera.position.copy(d.point).addScaledVector(repair.normal,1.15).setY(1.58)
 for(let n=0;n<500;n++){
   const c=repairCircuit()
   if(c.connected)throw Error("Pre-solved circuit")
   for(let k=0;k<28&&!c.connected;k++)c.rotate(c.hint())
   if(!c.connected)throw Error("Impossible circuit")
 }
 for(const [i,key] of d.switches.keys.entries()){
   camera.lookAt(key.getWorldPosition(point.clone()))
   camera.updateMatrixWorld()
   prompt(performance.now())
   if(d.switches.hover!==i)throw Error("Unreachable tile "+i)
 }
 const old=d.circuit
 const center=d.point.clone().setY(d.point.y+.42)
 camera.lookAt(center);snap()
 for(let turn=0;turn<28&&!d.online;turn++){
   const i=d.circuit.hint()
   camera.lookAt(d.switches.keys[i].getWorldPosition(point.clone()))
   offset+=350;snap()
   if(d.switches.hover!==i)throw Error("Missing tile "+i+" "+button.textContent)
   if(turn===0)prompt.tap(0,0);else button.click()
 }
 if(!d.online)throw Error("Offline")
 offset+=1150;camera.lookAt(center);snap()
 camera.lookAt(d.switches.head.getWorldPosition(point.clone()));snap()
 if(d.switches.hover!==9)throw Error("No restart")
 button.click()
 if(d.online||d.circuit.design===old.design)throw Error("Missing new fault")
 const chip=shops.find(s=>s.kind==="chips")
 const terminal=chip.demo
 camera.position.copy(terminal.point).addScaledVector(terminal.normal,1.32).setY(1.58)
 camera.lookAt(terminal.point.clone().setY(1.41))
 offset+=350;snap()
 const initial=terminal.memory
 const unique=new Set()
 for(let i=0;i<1024;i++){
 const lines=sectorLines(i)
 if(new Set(lines).size!==7||sectorLines(i).join()!==lines.join())throw Error("Sector mismatch")
 lines.forEach(l=>unique.add(l))
 }
 if(unique.size<256)throw Error("Missing fragments "+unique.size)
 button.click()
 offset+=350;snap()
 if(terminal.memory===initial)throw Error("Memory not read")
 prompt.dispose()
 const bars=new Set(),departures=new Set(),intervals=new Set()
 for(let tick=21;tick<4500&&(bars.size<3||!departures.size);tick++){
  const time=tick*.1
  animate(camera,time)
  for(const seat of scene.userData.seats){
   const {shop,guests}=seat.group
   if(shop.format!=="bar")continue
   for(const v of guests){
    if(v.dir!==seat.dir||!shop.slots.some(s=>s.flight?.buyer===v.a.sprite&&s.flight.t<.11))continue
    if(v.stage==="leaving"){departures.add(shop);continue}
    if(v.drinkWait<10||v.drinkWait>20)throw Error("Bad drink interval "+v.drinkWait)
    intervals.add(v.drinkWait)
    if(!bars.has(shop)){
      camera.position.copy(shop.entry).addScaledVector(shop.normal,2.18).setY(1.45)
      camera.lookAt(shop.entry.clone().setY(.94))
      draw(time)
      shots.push(document.querySelector("canvas").toDataURL())
    }
    bars.add(shop)
   }
  }
 }
 if(bars.size!==3||!departures.size||intervals.size<3)throw Error("Missing bar visits or takeaway")
 console.log("Bar visits",bars.size,"takeaway",departures.size,"intervals",intervals.size)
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
        "tmp/tests/hand" + i + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      ),
    );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
