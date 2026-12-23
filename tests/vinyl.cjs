const { chromium } = require("playwright-core"),
  { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {shops,shopCatalog} from "./src/shops.js"
 import {renderer} from "./src/render.js"
 import {servicePrompt} from "./src/services.js"
 const {camera,ready,draw,scene}=renderer()
 window.check=async()=>{
 await ready
 const update=servicePrompt(camera,scene), button=document.querySelector("#service")
 const s=shops.find(s=>s.vinyl),r=s.vinyl
 camera.position.copy(s.entry).addScaledVector(s.normal,1.25)
 camera.position.y=1.55
 function click(point){camera.lookAt(point);camera.updateMatrixWorld();update(performance.now());button.click()}
 draw(1)
 for(const [i,cover] of r.sleeves.entries()){
 click(cover.point);if(r.track!==i)throw Error(i+" blocked "+button.innerText)
 }
 click(r.point);if(r.until>performance.now())throw Error("Stop failed "+button.innerText)
 click(r.point)
 camera.rotation.set(-.1,Math.atan2(s.normal.x,s.normal.z),0,"YXZ")
 draw(2)
 const result=[[s.name+s.slot,document.querySelector("canvas").toDataURL()]]
 const bar=shops.find(b=>b.dish===34)
 camera.position.copy(bar.host).addScaledVector(bar.normal,1.95);camera.position.y=1.55
 camera.lookAt(bar.host.clone().setY(1.34));draw(3)
 result.push(["galaxy",document.querySelector("canvas").toDataURL()])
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
    for (const seed of ["AAA-001", "AAA-005", "AAA-004"]) {
      const page = await browser.newPage({
        viewport: { width: 1100, height: 620 },
      });
      page.on("pageerror", console.error);
      await page.goto(fixture.url);
      await page.setContent(
        "<style>body{margin:0}</style><button id='service'><span></span></button><svg id='note'></svg>",
      );
      await page.evaluate((seed) => (location.hash = "seed=" + seed), seed);
      await page.addScriptTag(fixture.script);
      for (const [names, url] of await page.evaluate(() => window.check())) {
        console.log(seed, names);
        require("fs").writeFileSync(
          "tests/vinyl-" + names + ".png",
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
