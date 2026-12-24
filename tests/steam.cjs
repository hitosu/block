const { build } = require("esbuild"),
  { chromium } = require("playwright-core");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {atmosphere} from "./src/atmosphere.js"
 import * as T from "three"
 const gl=new T.WebGLRenderer(),camera=new T.PerspectiveCamera(60,1,.05,30);
 camera.position.set(0,1.25,3);camera.updateMatrixWorld()
 const field=new T.Data3DTexture(new Uint8Array(4),1,1,1);field.needsUpdate=true;
 const shared={time:{value:1},field:{value:field}}
 window.centres=[-1,0,1].map(dx=>{
  const target=new T.WebGLRenderTarget(320,320);
  const air=atmosphere(target,shared,[new T.Vector3()])
  gl.setRenderTarget(target);gl.clear()
  air.render(gl,camera,(_,out)=>out.set(dx,0))
  const bytes=new Uint8Array(160*160*4)
  gl.readRenderTargetPixels(gl.getRenderTarget(),0,0,160,160,bytes)
  let mass=0,total=0;
  for(let y=65;y<135;y++)for(let x=20;x<140;x++){
   const a=bytes[(y*160+x)*4+3];mass+=a;total+=x*a
  }
  return total/mass
 })
 `,
    },
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage();
    page.on("pageerror", console.error);
    await page.addScriptTag({ content: outputFiles[0].text });
    const [left, still, right] = await page.evaluate(() => window.centres);
    console.log(left, still, right);
    if (!(left < still && still < right))
      throw Error("Steam does not follow the breeze");
  } finally {
    await browser.close();
  }
})();
