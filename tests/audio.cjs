const { chromium } = require("playwright-core");
const { build } = require("esbuild");
const assert = require("node:assert/strict");

(async () => {
  const { outputFiles } = await build({
    loader: { ".png": "empty", ".mp3": "dataurl" },
    stdin: {
      contents: `
        import {toggleSound,soundscape,soundEvent,speech,trackCats} from './src/sound.js'
        import {ambience} from "./src/foley.js"
        import crowd from "./src/audio/street-crowd.mp3"
        import night from "./src/audio/street-night.mp3"
        import car from "./src/audio/street-car.mp3"
        import road from "./src/audio/street-road.mp3"
        import bell from "./src/audio/street-bell.mp3"
        import train from "./src/audio/street-train.mp3"
        import {shops} from './src/shops.js'
        import {PerspectiveCamera,Vector3} from 'three'
        const camera=new PerspectiveCamera()
        camera.position.set(0,1.58,2)
        const p=new Vector3()
        for(const shop of shops)Object.assign(shop,{host:p,entry:p,normal:new Vector3(0,0,1)})
        window.measure=async(cats=false)=>{
          let ctx
          window.AudioContext=class extends OfflineAudioContext{
            constructor(){super(2,48000*4,48000);ctx=this}
            resume(){}
          }
          if(cats==="march"){
            toggleSound(true)
            const shop=shops[0]
            shop.exhibit=0
            shop.display={point:p,value:0,plan:true}
            let count=0
            const start=OscillatorNode.prototype.start
            OscillatorNode.prototype.start=function(...args){
              if(this.type==="sawtooth")count++
              return start.apply(this,args)
            }
            soundscape(camera,0)
            soundscape(camera,0)
            const first=count
            shop.display.plan=false
            soundscape(camera,0)
            shop.display.plan=true
            shop.display.value++
            soundscape(camera,0)
            const second=count
            toggleSound(false)
            shop.display.value++
            soundscape(camera,0)
            return [first,second,count]
          }
          if(cats==="crowd"){
            // Isolate the actual 32-second street voices loop from traffic and rain.
            OscillatorNode.prototype.start=OscillatorNode.prototype.stop=()=>{}
            let source
            const start=AudioBufferSourceNode.prototype.start
            AudioBufferSourceNode.prototype.start=function(...args){
              if(this.loop && Math.abs(this.buffer.duration-32)<.1){
                source=this
                return start.call(this,0,0)
              }
            }
            toggleSound(true)
            for(let i=0;!source&&i<100;i++)await new Promise(r=>setTimeout(r,20))
            if(!source)throw Error("Crowd did not start")
            const walkers=[-1,0,1].map(x=>({x,z:2}))
            soundscape(camera,0,walkers)
            const pause=ctx.suspend(2),render=ctx.startRendering()
            await pause
            camera.position.z=-2
            soundscape(camera,2,walkers)
            await OfflineAudioContext.prototype.resume.call(ctx)
            const data=(await render).getChannelData(0)
            const rms=t=>Math.sqrt(data.slice(t*48000,(t+1)*48000).reduce((a,b)=>a+b*b,0)/48000)
            return {outside:rms(1),inside:rms(3)}
          }
          toggleSound(true)
          if(ambience.length!==shops.length)throw Error("Missing ambience")
          const street = cats ? [] : [night,car,road,bell,train,crowd]
          for(const url of new Set([...ambience.flat(), ...street])){
           const clip=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
           if(url===crowd && Math.abs(clip.duration-32)>.1)throw Error("Bad crowd loop")
           if(!clip.duration)throw Error("Empty sound")
          }
          if(cats==="arcade"){
            soundscape(camera,0)
            const paused=ctx.suspend(.9), rendered=ctx.startRendering()
            await paused
            const original=Math.random
            Math.random=()=>.5
            soundEvent(p,"arcade",0)
            const next=ctx.suspend(2)
            await OfflineAudioContext.prototype.resume.call(ctx)
            await next
            Math.random=()=>.1
            soundEvent(p,"arcade",0)
            Math.random=original
            await OfflineAudioContext.prototype.resume.call(ctx)
            const data=(await rendered).getChannelData(0)
            const peak=t=>data.slice(t*48000,(t+.35)*48000).reduce((a,b)=>Math.max(a,Math.abs(b)),0)
            return {tune:peak(.9),coin:peak(2)}
          }
          if(cats){
            const position=new Vector3(.3,1.2,1.7)
            trackCats([{position,userData:{action:"sleep"}}])
            soundscape(camera,0)
            // Pet after the master gain has faded in, as in gameplay.
            const paused=ctx.suspend(.9)
            const rendered=ctx.startRendering()
            await paused
            soundEvent(position,"meow")
            for(const [time,cue] of [[1.48,"hiss"],[1.84,"swat"]]){
              const pause=ctx.suspend(time)
              await OfflineAudioContext.prototype.resume.call(ctx)
              await pause
              soundEvent(position,cue)
            }
            await OfflineAudioContext.prototype.resume.call(ctx)
            const data=(await rendered).getChannelData(0)
            const rms=(start,end)=>Math.sqrt(data.slice(start,end).reduce((s,v)=>s+v*v,0)/(end-start))
            return {meow:rms(43200,58000),hiss:rms(71100,77000),swat:rms(88400,91800),purr:rms(100800,192000)}
          }
          soundscape(camera,0)
          soundEvent(p,"vend")
          speech(p,4)
          const data=(await ctx.startRendering()).getChannelData(0)
          let sum=0,peak=0,high=0
          for(let i=96000;i<data.length;i++){
            peak=Math.max(peak,Math.abs(data[i]))
            sum+=data[i]**2
            high+=(data[i]-data[i-1])**2
          }
          return {peak,rms:Math.sqrt(sum/96000),roughness:Math.sqrt(high/sum)}
        }`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  });
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: outputFiles[0].text });
    const result = await page.evaluate(() => window.measure());
    console.log("Ambient audio", result);
    assert.ok(result.rms > 0.0001 && result.rms < 0.008);
    const planPage = await browser.newPage();
    await planPage.addScriptTag({ content: outputFiles[0].text });
    assert.deepEqual(
      await planPage.evaluate(() => window.measure("march")),
      [18, 36, 36],
    );
    await planPage.close();
    const streetPage = await browser.newPage();
    await streetPage.addScriptTag({ content: outputFiles[0].text });
    const crowd = await streetPage.evaluate(() => window.measure("crowd"));
    console.log("Crowd loop", crowd);
    assert.ok(crowd.outside > 0.0005 && crowd.inside < crowd.outside * 0.6);
    const arcadePage = await browser.newPage();
    await arcadePage.addScriptTag({ content: outputFiles[0].text });
    const arcade = await arcadePage.evaluate(() => window.measure("arcade"));
    console.log("Arcade audio", arcade);
    for (const peak of Object.values(arcade))
      assert.ok(peak > 0.005 && peak < 0.15);
    const catPage = await browser.newPage();
    await catPage.addScriptTag({ content: outputFiles[0].text });
    const cats = await catPage.evaluate(() => window.measure(true));
    console.log("Cat audio", cats);
    assert.ok(cats.purr > result.rms && cats.meow > cats.purr);
    assert.ok(cats.hiss > cats.purr && cats.swat > cats.purr);
    assert.ok(result.peak < 0.04 && result.roughness < 0.15);
  } finally {
    await browser.close();
  }
})();
