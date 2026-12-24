const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops} from "./src/shops.js"
 import {servicePrompt} from "./src/services.js"
 import {renderer} from "./src/render.js"
 import {crossings} from "./src/rat.js"
 import {walls,vents} from "./src/district.js"
 import {tryDemo} from "./src/showpieces.js"
 document.body.style.cssText="margin:0;height:100vh"
 const {camera,scene,ready,draw}=renderer()
 window.check=async()=>{
 await ready
 const shots=[]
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
 if(button.textContent!=="Talk")throw Error("Talk not restored")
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
 if(!shops[27].demo.photos?.length)throw Error("No exposure")
 for(const activity of scene.userData.activities)activity.run()
 if(!shops[35].dials.every(d=>d.frozen))throw Error("Dryer")
 if(!shops[32].dials.every(d=>d.effect.value>0))throw Error("Laundry")
 draw(32)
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
        "tests/grate" + i + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      ),
    );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
