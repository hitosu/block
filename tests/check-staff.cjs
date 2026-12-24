const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops} from "./src/shops.js"
 import {renderer} from "./src/render.js"
 const {camera,ready,draw,scene}=renderer()
 window.check=async()=>{
 await ready
 const staff=scene.children.filter(a=>a.userData.owner!==undefined)
 let time=0
 for(const actor of staff){
 const s=shops[actor.userData.owner]
 for(const side of [0,1,2]){
 camera.position.copy(s.host).addScaledVector(s.normal,side===0?1.4:side===2?-1.4:0)
 if(side===1){camera.position.x+=1.4*s.normal.z;camera.position.z-=1.4*s.normal.x}
 camera.position.y=1.5;camera.lookAt(s.host.clone().setY(1.15));camera.updateMatrixWorld()
 draw(time+=.35)
 const {sheet,rect}=actor.material.uniforms
 const pixels=sheet.value.image.height*Math.abs(rect.value.w)
 if(!(pixels>=850 && actor.visible))throw Error(s.name+' '+side+' '+pixels)
 }
 }
 console.log('Checked '+staff.length+' owners from three angles')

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
      viewport: { width: 220, height: 130 },
    });
    page.on("pageerror", console.error);
    page.on("console", (m) => console.log(m.text().slice(0, 120)));
    await page.goto(fixture.url + "#seed=AAA-004");
    await page.addScriptTag(fixture.script);
    await page.evaluate(() => window.check());
  } finally {
    fixture.close();
    await browser.close();
  }
})();
