const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {props} from "./src/props.js"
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
 const atelier=shops.find(s=>s.fitting)
 const seamstress=scene.children.find(o=>o.userData.owner===atelier.id)
 for(let i=0;i<8;i++){
   const n=atelier.normal, a=i*Math.PI/4
   const offset=n.clone().multiplyScalar(Math.cos(a)).addScaledVector(n.clone().set(n.z,0,-n.x),Math.sin(a))
   capture('tailor'+i,atelier.host.clone().setY(.97),offset.multiplyScalar(i>=3&&i<=5?.92:1.65).setY(.27))
   if(seamstress.userData.octant!==i)throw Error('Unexpected sewing angle '+i)
 }
 const rail=atelier.fitting.rail
 const middle=rail[Math.floor(rail.length/2)].clone().setY(1.48)
 capture("rail"+rail.length,middle,atelier.normal.clone().multiplyScalar(rail.length*.39))
 const chip=shops.find(s=>s.kind==='chips')
 const shelf=props.filter(p=>p.index>=8&&p.index<12&&p.point.distanceTo(chip.host)<3)
 if(shelf.length!==3 || shelf.some((v,i)=>Math.abs(v.point.y-v.size/2-(.545+i*.59))>.001))throw Error('Chip container off the shelf')
 capture('chips',shelf.at(-1).point,chip.normal.clone().multiplyScalar(1.06).setY(.25))
 const ice=shops.find(s=>s.dish===27)
 const face=ice.host.clone().setY(1.42)
 const actor=scene.children.find(o=>o.userData.owner===ice.id)
 capture('ice',face,ice.normal.clone().multiplyScalar(1.1))
 const height=actor.scale.y
 ice.customer=true
 for(let i=0;i<3;i++){
 t+=.48
 capture('ice'+i,face,ice.normal.clone().multiplyScalar(1.4))
 if(actor.scale.y!==height)throw Error("Changed ice cream vendor height")
 }
 ice.customer=false
 const bar=shops.find(s=>s.format==='bar')
 capture('bottles',bar.rack.clone().setY(1.7),bar.normal.clone().multiplyScalar(1.05))
 for(let i=0;i<1500;i++){
 animate(camera,t+=.1)
 const actor=scene.children.find(m=>m.userData.resident!==undefined&&m.material?.defines?.SEATED&&['eat','listen','talk'].includes(m.userData.action))
 if(!actor)continue
 const n=actor.material.uniforms.wallNormal.value
 for(const angle of [.55,.03,-.72]){
 const p=actor.position.clone().setY(1)
 capture('seat'+angle,p,n.clone().multiplyScalar(angle).add(n.clone().set(-n.z,.44,n.x).multiplyScalar(1.15)))
 }
 return result
 }
 throw Error("No seated guest")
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
