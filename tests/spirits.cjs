const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {roster,strideFrame} from "./src/cast.js"
 import {placeSetting} from "./src/booths.js"
 import {Vector3} from "three"
 import {shops} from "./src/shops.js"
 import {renderer} from "./src/render.js"
 const {camera,ready,draw,scene,animate}=renderer()
 window.check=async()=>{
 await ready

 const result=[]
 let t=0
 const capture=(name,point,offset)=>{
 camera.position.copy(point).add(offset);camera.lookAt(point);camera.updateMatrixWorld();draw(t+=.02)
 result.push([name,document.querySelector("canvas").toDataURL()])
 }

 for(const s of shops.filter(s=>[0,2,4,5].includes(s.ware))){
   capture(s.kind,s.host.clone().setY(1.36),s.normal.clone().multiplyScalar(1.65))
 }
 const original=scene.children.find(m=>m.userData.resident===0)
 const spirits=roster.flatMap((a,id)=>a.spirit?[id]:[])
 const lineup=ids=>ids.map((id,i)=>{
  const m=original.clone()
  m.material=original.material.clone()
  m.material.uniforms={...original.material.uniforms,sheet:{value:roster[id].map},rect:{value:original.material.uniforms.rect.value.clone()}}
  m.rotation.set(0,0,0);m.visible=true
  const [map,uv,ratio]=strideFrame(id,0,0,0,false)
  if(!map.image||roster[id].frames.length!==20)throw Error(roster[id].name)
  m.material.uniforms.sheet.value=map
  m.material.uniforms.rect.value.set(...uv)
  const h=roster[id].height
  m.scale.set(h*ratio,h,1)
  m.position.set((i-1)*1.37,h/2+.01,0)
  scene.add(m)
  return {sprite:m,identity:id,height:h,shade:{}}
 })
 for(const ids of [[16,18,19],[32,35,40],[41,46,30],[39,43,45]]){
   const group=lineup(ids)
   capture('portrait'+ids[0],new Vector3(0,1.12,0),new Vector3(0,.2,3.25))
   for(const a of group)scene.remove(a.sprite)
 }
 const actors=lineup(spirits)
 capture('spirits',new Vector3(0,.84,0),new Vector3(0,.3,3.65))
 const shop=shops.find(s=>s.kind==='cafe')
 for(const a of actors){
  const guest={a,sheet:a.identity===49?21:20,bottom:a.identity===48,group:{shop,table:1},dir:-1,pose:0}
  const seat=placeSetting(guest,scene)
  seat.show(camera)
  const target=a.sprite.position.clone()
  const offset=shop.normal.clone().multiplyScalar(1.65).setY(.4)
  camera.position.copy(target).add(offset)
  for(const pose of [1,2,0]){
    guest.pose=pose
    seat.show(camera)
    if(!a.sprite.visible||!Number.isFinite(a.sprite.scale.x))throw Error('Missing seated pose')
  }
  capture(roster[a.identity].name,target,offset)
  a.sprite.visible=false
 }
 return result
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
      page.on("console", (m) => {
        if (m.type() === "error") console.log(m.text());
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
