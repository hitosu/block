require("node:fs").mkdirSync("tmp/tests", { recursive: true });
const { chromium } = require("playwright-core");
const { build } = require("esbuild");
(async () => {
  const { outputFiles } = await build({
    stdin: {
      contents: `
 import {shops} from './src/shops.js'
 import {purchase} from './src/counters.js'
 import {placeSetting} from './src/booths.js'
 import {renderer} from './src/render.js'
 const {camera,draw,animate,ready,scene}=renderer();window.ready=ready
 window.mail=(shift,t)=>{
   const s=shops.find(s=>s.kind==="post"),n=s.normal,m=s.dropPoint
   const p=m.clone().addScaledVector(n,2.14)
   p.x+=shift*n.z;p.z-=shift*n.x
   const old=s.exchange
   s.exchange=t===null?null:{elapsed:t,collect:true,customer:{position:m.clone().addScaledVector(n,.8)}}
   const shot=window.shot(p.x,1.58,p.z,Math.atan2(p.x-m.x,p.z-m.z),-.18,.001)
   s.exchange=old
   return shot
 }
 window.pair=()=>{
   const shop=shops[67],n=shop.normal, p=shop.entry.clone().addScaledVector(n,1.58)
   const src=scene.userData.walkers[0].sprite
   const actors=[-1,1].map((dir,bottom)=>{
     const sprite=src.clone()
     sprite.material=src.material.clone()
     sprite.visible=true
     scene.add(sprite)
     const setting=placeSetting({a:{sprite,identity:39+Number(bottom),shade:{},height:bottom?1.72:1.52},sheet:16,bottom,group:{shop,table:0},dir,pose:0},scene)
     return {sprite,setting}
   })
   camera.position.copy(p).setY(1.46)
   actors.forEach(o=>o.setting.show(camera))
   const shot=window.shot(p.x,1.46,p.z,Math.atan2(n.x,n.z),-.2,.001)
   actors.forEach(o=>scene.remove(o.sprite))
   return shot
 }
 window.dinner=()=>{
   const seat=scene.userData.seats.find(s=>s.group.table&&s.available()&&!s.group.guests.length)
   seat.group.player=seat
   seat.join()
   const p=seat.point
   return window.shot(p.x,p.y+.79,p.z,seat.yaw,-.06,last+17)
 }
 window.walker=()=>{
   for(let i=0;i<1500;i++){
     animate(camera,last+=.1)
     const a=scene.getObjectByName("Mist")
     if(a.userData.action!=="street"||Math.abs(a.position.x)>1.8)continue
     return window.shot(a.position.x+1.9,1.16,a.position.z,Math.PI/2,-.11,last)
   }
 }
 window.cat=()=>{
   for(let i=0;i<1200;i++){
     animate(camera,last+=.1)
     const cat=scene.children.find(s=>s.userData.action==="sit"&&s.position.y>1)
     if(!cat)continue
     const shop=shops.find(s=>s.perch&&Math.hypot(s.perch.x-cat.position.x,s.perch.z-cat.position.z)<.02)
     if(!shop)continue
     const p=cat.position.clone().addScaledVector(shop.normal,1.14)
     return window.shot(p.x,1.58,p.z,Math.atan2(shop.normal.x,shop.normal.z),-.29,last)
   }
   throw Error("No perched cat")
 }
 window.chef=(side,id=61,pitch=-.22)=>{
   const s=shops[id],p=s.host.clone().addScaledVector(s.normal,1.28)
   p.x+=s.normal.z*side;p.z-=s.normal.x*side
   return window.shot(p.x,1.58,p.z,Math.atan2(p.x-s.host.x,p.z-s.host.z),pitch,.001)
 }
 window.worker=(id,t)=>{
 const s=shops[id],p=s.host.clone().addScaledVector(s.normal,id===13?1.55:2.55)
 s.customer=true
 const shot=window.shot(p.x,1.56,p.z,Math.atan2(s.normal.x,s.normal.z),id===13?-.16:-.22,t)
 s.customer=false
 return shot
 }
 window.tea=(id=45)=>{
 const s=shops[id],p=s.host.clone().addScaledVector(s.normal,1.52)
 p.x+=s.normal.z*.98;p.z-=s.normal.x*.98
 return window.shot(p.x,1.58,p.z,Math.atan2(p.x-s.host.x,p.z-s.host.z),-.21,14.4)
 }
 window.salonView=(kind,side,t)=>{
  const s=shops.find(s=>s.kind===kind), n=s.normal
  const m=kind==="barber"?s.chair:s.chair.clone().lerp(s.host,.5)
  const p=m.clone().addScaledVector(n,side?0.45:2.1)
  p.x+=side*n.z;p.z-=side*n.x
  return window.shot(p.x,1.52,p.z,Math.atan2(p.x-m.x,p.z-m.z),-.24,t)
 }
 window.glass=(shift,kind)=>{
 const s=shops.find(s=>s.kind===kind), n=s.normal, m=s.mirror
 if(kind==="cloth")shift*=-1
 const p=m.clone().addScaledVector(n,1.67)
 p.x+=shift*n.z;p.z-=shift*n.x
 return window.shot(p.x,1.58,p.z,Math.atan2(p.x-m.x,p.z-m.z),-.08,14.72+shift*.2)
 }
 window.store=(id,t,sale)=>{
 const shop=typeof id==="string"?shops.find(s=>s.kind===id):shops[id],n=shop.normal,p=shop.entry.clone().addScaledVector(n,2.85)
 if(sale)purchase(shop)
 return window.shot(p.x,1.52,p.z,Math.atan2(n.x,n.z),-.015,t)
 }
 let last=0
 window.shot=(x,y,z,yaw,pitch=0,t=Math.max(last,.01))=>{
 camera.position.set(x,y,z)
 camera.rotation.set(pitch,yaw,0,'YXZ')
 while(last+.1<t)animate(camera,last+=.1)
 draw(t)
 return document.querySelector('canvas').toDataURL()
 }
 `,
      resolveDir: process.cwd(),
    },
    write: false,
    loader: { ".mp3": "dataurl" },
    bundle: true,
    minify: true,
    plugins: [(await import("../textures.mjs")).textures],
  });
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  const fixture = require("./fixture.cjs")(outputFiles[0]);
  try {
    const page = await browser.newPage({
      viewport: { width: 760, height: 496 },
    });
    page.on("pageerror", console.log);
    await page.goto(fixture.url);
    await page.addStyleTag({ content: "body{margin:0}" });
    await page.evaluate(() => (location.hash = "seed=classic"));
    await page.addScriptTag(fixture.script);
    await page.evaluate(() => window.ready);
    for (const [name, shift, t] of [
      ["idle", 0, null],
      ["side", 2.6, null],
      ["handoff", 0, 0.72],
    ]) {
      const url = await page.evaluate(
        ([x, t]) => window.mail(x, t),
        [shift, t],
      );
      require("fs").writeFileSync(
        "tmp/tests/mail-" + name + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    const pair = await page.evaluate(() => window.pair());
    require("node:fs").writeFileSync(
      "tmp/tests/galaxy-pair.png",
      Buffer.from(pair.split(",")[1], "base64"),
    );
    for (const side of [0, 1.15]) {
      const url = await page.evaluate((side) => window.chef(side), side);
      require("node:fs").writeFileSync(
        "tmp/tests/chef-" + side + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    for (const side of [-0.8, 0, 0.8]) {
      const url = await page.evaluate(
        (side) => window.chef(side, 1, 0.14),
        side,
      );
      require("node:fs").writeFileSync(
        "tmp/tests/noodles-" + side + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    for (const [id, t] of [
      [13, 0.01],
      [17, 0.01],
      [17, 0.35],
      [17, 0.85],
      [17, 1.2],
    ]) {
      const shot = await page.evaluate(
        ([id, t]) => window.worker(id, t),
        [id, t],
      );
      require("node:fs").writeFileSync(
        "tmp/tests/worker-" + id + "-" + t + ".png",
        Buffer.from(shot.split(",")[1], "base64"),
      );
    }
    for (const [name, ...pose] of [
      ["booth", -7.07, 1.34, 1.94, -Math.PI / 2, -0.38],
      ["profile", -7.17, 1.06, 2.58, -Math.PI / 2, -0.14],
      ["front", -6.98, 1.16, 0.15, -2.78, -0.15],
      ["back", -7.09, 1.23, 3.32, -0.82, -0.22],
      ["gates", -18, 1.6, -44, 0, -0.06],
      ["rest-side", -12.5, 1.43, -49.72, 1.22, -0.39],
      ["rest", -15.11, 1.43, -48.5, 0, -0.42],
      ["sky", 0, 1.58, 10, 0, 0.73],
      ["city", 0, 1.58, 15, 0, 0.17],
      ["bar", 16, 1.57, 13.4, Math.PI, 0.19],
      ["salon", 2, 1.56, 6.4, -Math.PI / 2, 0.15],
      ["store", 1.05, 1.56, -25, -Math.PI / 2, 0.29],
      ["barber", 0.12, 1.56, 7.33, Math.PI / 2, 0.32],
      ["grill", 0.15, 1.56, 0, -Math.PI / 2, 0.32],
      ["vending", -1.95, 1.52, 9.37, Math.PI / 2, -0.12],
      ["foundry", 0.62, 1.31, 6.1, Math.PI / 2, -0.1],
      ["zenith", 0, 1.58, 10, 0, Math.PI / 2],
      ["facade", 1, 5.4, 0, Math.PI / 2, 0.22],
      ["facade-later", 1, 5.4, 0, Math.PI / 2, 0.22, 5.8],
      ["tray", -7.11, 1.25, 0.15, -0.13, -0.12, 6.1],
      ["meal", -7.14, 1.02, 1.92, -Math.PI / 2, -0.12, 8.2],
    ]) {
      const url = await page.evaluate((p) => window.shot(...p), pose);
      require("node:fs").writeFileSync(
        "tmp/tests/" + name + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    for (const [name, id, t, sale] of [
      ["scallops", 29, 8.2],
      ["tea", 45, 8.3],
      ["fish", 3, 8.4],
      ["laundry", 32, 8.6],
      ["boba", 44, 8.8],
      ["chips", 70, 9],
      ["refill", 70, 10.7, true],
      ["stocked", 70, 13],
      ["fish-work", 3, 14.04, true],
    ]) {
      const url = await page.evaluate(
        (args) => window.store(...args),
        [id, t, sale],
      );
      require("node:fs").writeFileSync(
        "tmp/tests/" + name + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    const shell = await page.evaluate(() => window.tea(29));
    require("node:fs").writeFileSync(
      "tmp/tests/shell.png",
      Buffer.from(shell.split(",")[1], "base64"),
    );
    const detail = await page.evaluate(() => window.tea());
    require("node:fs").writeFileSync(
      "tmp/tests/tea-close.png",
      Buffer.from(detail.split(",")[1], "base64"),
    );
    for (const [kind, side, t] of [
      ["barber", 0, 14.41],
      ["barber", 1.56, 14.43],
      ["ink", 0, 14.44],
      ["nails", 0, 14.45],
      ["nails", -1.98, 14.47],
      ["nails", 1.98, 14.49],
    ]) {
      const shot = await page.evaluate(
        (args) => window.salonView(...args),
        [kind, side, t],
      );
      require("node:fs").writeFileSync(
        "tmp/tests/" + kind + "-view" + side + ".png",
        Buffer.from(shot.split(",")[1], "base64"),
      );
    }
    for (const kind of ["barber", "ink", "nails", "cloth"])
      for (const shift of [0, 0.8]) {
        const shot = await page.evaluate(
          ([x, k]) => window.glass(x, k),
          [shift, kind],
        );
        require("node:fs").writeFileSync(
          "tmp/tests/mirror-" +
            (kind === "barber" ? "" : kind + "-") +
            shift +
            ".png",
          Buffer.from(shot.split(",")[1], "base64"),
        );
      }
    for (const [name, id, t] of [
      ["tailor", 36, 15],
      ["synth", 23, 15],
      ["post", 46, 15],
      ["clocks", 2, 15],
      ...["movie", "bike", "repair", "books", "washer", "melon"].map((kind) => [
        kind,
        kind,
        15,
      ]),
      ["barber-change", 14, 35],
      ["nail-change", 50, 54],
    ]) {
      const shot = await page.evaluate(
        ([id, t]) => window.store(id, t),
        [id, t],
      );
      require("node:fs").writeFileSync(
        "tmp/tests/" + name + ".png",
        Buffer.from(shot.split(",")[1], "base64"),
      );
    }
    const cat = await page.evaluate(() => window.cat());
    require("node:fs").writeFileSync(
      "tmp/tests/perch.png",
      Buffer.from(cat.split(",")[1], "base64"),
    );
    const plate = await page.evaluate(() => window.dinner());
    require("node:fs").writeFileSync(
      "tmp/tests/player-meal.png",
      Buffer.from(plate.split(",")[1], "base64"),
    );
    const mist = await page.evaluate(() => window.walker());
    if (mist)
      require("node:fs").writeFileSync(
        "tmp/tests/mist.png",
        Buffer.from(mist.split(",")[1], "base64"),
      );
  } finally {
    fixture.close();
    await browser.close();
  }
})();
