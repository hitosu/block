require("node:fs").mkdirSync("tmp/tests", { recursive: true });
const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops,shopCatalog} from "./src/shops.js"
 import {renderer} from "./src/render.js"
 import {coinGame} from "./src/coinGames.js"
 import {reel,fitArcade} from "./src/arcade.js"
 import {doorLink} from "./src/doors.js"
 import {gates} from "./src/district.js"
 import {selectShops} from "./src/routes.js"
 import {Vector3} from "three"
 const {camera,ready,draw,scene}=renderer()
 window.check=async()=>{
 await ready
 const s=shops.find(s=>s.cabinets)
 if(scene.children.some(o=>o.userData.owner===s.id))throw Error("Owner in arcade")
 const neighbours=new Map()
 for(const g of gates){
  if(neighbours.has(g.side)&&neighbours.get(g.side)!==g.code)throw Error("Different neighbours on one side")
  neighbours.set(g.side,g.code)
  const link=doorLink("AB1-C23",g.side,g.ordinal)
  const dest=gates.find(d=>d.key===link.door)
  const reverse=doorLink(link.code,dest.side,dest.ordinal)
  if(reverse.code!=="AB1-C23"||reverse.door!==g.key)throw Error("Door return")
 }
 if(new Set(neighbours.values()).size!==4)throw Error("Expected four neighbours")
 const selected=selectShops(shops,[...shopCatalog,{key:"other",template:s.id,kind:"books"}],()=>.9999)
 if(!selected.some(u=>u.kind==="arcade"))throw Error("Lost arcade")
 const counts=new Set()
 for(let i=0;i<200;i++){
   const w=i%2?4.29:7.29,test={normal:new Vector3(0,0,1)}
   fitArcade(test,0,w,(...args)=>new Vector3(...args),()=>{},()=>{})
   const n=test.cabinets.length;counts.add(n)
   if(n<(w<5?3:5)||n>(w<5?4:7)||new Set(test.cabinets.map(c=>c.game)).size!==n)throw Error("Capacity")
 }
 if(counts.size!==5)throw Error("Layout variety")
 let now=performance.now()
 const real=performance.now.bind(performance)
 performance.now=()=>now
 for(let game=0;game<10;game++){
   const unit={game,title:"Test"},idle={},material={map:idle}
   const update=coinGame(unit,material)
   if(!unit.press()||material.map===idle)throw Error("Cannot start "+game)
   for(let i=0;i<240&&unit.hint!=="Play again";i++){
     now+=100;update()
     if(i%6===0&&unit.hint!=="Play again")unit.press()
   }
   if(unit.hint!=="Play again")throw Error("Round stuck "+game)
   now+=4100;update()
   if(material.map!==idle||unit.hint)throw Error("No attract mode "+game)
   const src=reel(game),part=document.createElement("canvas")
   part.width=128;part.height=96
   const frames=new Set()
   for(let i=0;i<8;i++){
     part.getContext("2d").drawImage(src,-128*i,0)
     frames.add(part.toDataURL())
   }
   if(frames.size!==8)throw Error("Repeated frame in "+game)
 }
 performance.now=real
 camera.position.copy(s.entry).addScaledVector(s.normal,2.3)
 camera.position.y=1.42
 camera.rotation.set(-.05,Math.atan2(s.normal.x,s.normal.z),0,"YXZ")
 draw(.1)
 return [s.cabinets.map(c=>c.title),document.querySelector("canvas").toDataURL()]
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
    for (const seed of ["ABC-123", "ARC-001", "ARC-005"]) {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 620 },
      });
      page.on("pageerror", console.error);
      await page.goto(fixture.url + "#seed=" + seed);
      await page.addScriptTag(fixture.script);
      const [names, url] = await page.evaluate(() => window.check());
      console.log(seed, names);
      require("fs").writeFileSync(
        "tmp/tests/arcade-" + seed + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
      await page.close();
    }
  } finally {
    fixture.close();
    await browser.close();
  }
})();
