const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {tryDemo} from "./src/showpieces.js"
 import {shops} from "./src/shops.js"
 import {servicePrompt} from "./src/services.js"
 import {renderer} from "./src/render.js"
 document.body.style.cssText="margin:0;height:100vh"
 const {camera,scene,ready,draw}=renderer()
 window.check=async()=>{
 await ready
 const shots=[]
 document.body.insertAdjacentHTML("beforeend",'<button id="service"><span></span></button>')
 const prompt=servicePrompt(camera,scene)
 let t=0
 for(const s of shops){
 const d=s.demo
 if(!d?.buttons||["repair","chips"].includes(s.kind))continue
 if(!d.point||!d.switches?.keys.length)throw Error("Missing "+s.name)
 const anchor=d.point.clone().setY(s.kind==="bike"?.59:1.34)
 camera.position.copy(anchor).addScaledVector(s.normal,1.65).setY(1.57)
 camera.lookAt(anchor);camera.updateMatrixWorld()
 draw(t+=.1)
 if(s.kind==="dance"){
    if(d.switches.keys.slice(1).some(m=>m.visible))throw Error("Dance controls visible before start")
    tryDemo(s,0);draw(t+=.1)
 }
 for(let i=s.kind==="dance"?1:0;i<d.buttons.length;i++){
 const items=d.switches.keys.filter(k=>k.userData.pick===i)
 if((s.kind==="junk"||s.kind==="dance")&&i){camera.position.copy(items[0].getWorldPosition(anchor.clone())).addScaledVector(s.normal,0.85).setY(1.57);draw(t+=.1)}
 if(!items.some(m=>{
 camera.lookAt(m.getWorldPosition(anchor.clone()))
 camera.updateMatrixWorld()
 prompt(performance.now())
 return d.switches.hover===i
 }))throw Error("Cannot aim "+s.name+" "+i)
 }
 camera.position.copy(anchor).addScaledVector(s.normal,1.65).setY(1.57);console.log(s.name,d.buttons.length)
 camera.lookAt(anchor);camera.updateMatrixWorld()
 if(s.kind==="bike")d.switches.hover=-1
 tryDemo(s,0)
 if(s.kind!=="bike")prompt(performance.now())
 draw(t+=.1)
 shots.push(document.querySelector("canvas").toDataURL())
 if(s.kind==="pharmacy"){
   camera.position.copy(d.point).addScaledVector(s.normal,1.12).setY(1.47)
   camera.lookAt(anchor)
   const heart=scene.getObjectByName("Green Cross pulse")
   if(!heart.material.map.name.includes("circuit enamel"))throw Error("Missing heart finish")
   const slip=d.switches.keys.find(m=>m.userData.pick===1)
   const reports=new Set([d.report[0]])
   const snap=()=>shots.push(document.querySelector("canvas").toDataURL())
   const next=()=>draw(t+=.1)
   d.at=performance.now()-1830;next();snap()
   tryDemo(s,0)
   if(d.count!==1||slip.visible)throw Error("Interrupted scan")
   d.at=performance.now()-5000;next()
   if(!slip.visible||!d.readySlip)throw Error("Print failed")
   camera.lookAt(slip.getWorldPosition(anchor.clone()))
   camera.updateMatrixWorld()
   prompt(performance.now());next();snap()
   if(d.switches.hover!==1)throw Error("Slip blocked")
   document.querySelector("#service").click()
   if(!d.taken)throw Error("Cannot take printout")
   d.taken-=600;next()
   if(slip.visible)throw Error("Slip stuck")
   for(let j=1;j<16;j++){
     d.at=performance.now()-5000
     tryDemo(s,0)
     reports.add(d.report[0])
   }
   if(reports.size!==16)throw Error("Repeated report")
   console.log("16 pharmacy reports")
 }
 if(s.kind==="optics"){
   for(const method of ["key","click","tap"]){
     if(!d.zoom){d.at=-Infinity;tryDemo(s,0)}
     prompt(performance.now())
     if(!document.querySelector("#service").textContent.includes("Remove telephoto lens"))throw Error("Missing lens prompt")
     if(method==="tap")prompt.tap(.7,.2)
     else if(method==="key")window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyE"}))
     else document.querySelector("#service").click()
     draw(t+=.1)
     if(d.zoom||camera.zoom!==1)throw Error("Lens stuck "+method)
   }
 }
 }
 prompt.dispose()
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
    const seed=process.argv[2]||"classic";
    await page.goto(fixture.url + "#seed="+seed);
    await page.addScriptTag(fixture.script);
    const shots = await page.evaluate(() => window.check());
    shots.forEach((url, i) =>
      require("fs").writeFileSync(
        "tmp/tests/device"+seed + i + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      ),
    );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
