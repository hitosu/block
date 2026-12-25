const { chromium } = require("playwright-core");
const { build } = require("esbuild");
const assert = require("node:assert/strict");

(async () => {
  const files = require("node:fs");
  const folder = "src/audio";
  const clips = files.readdirSync(folder).filter((f) => f.endsWith(".mp3"));
  const bytes = clips.reduce(
    (sum, f) => sum + files.statSync(folder + "/" + f).size,
    0,
  );
  const media = clips.filter(name => /^(trailer|riff)-/.test(name));
  const mediaBytes = media.reduce((n,f) => n + files.statSync(folder + "/" + f).size, 0);
  assert.equal(media.length, 9);
  assert.ok(mediaBytes <= 360 * 1024, "Keep TV and guitar clips under 360 KiB");
  const standBytes = ["crystal", "bass", "pad", "tune", "broadcast"].reduce(
    (sum, name) => sum + files.statSync(folder + "/" + name + ".mp3").size, 0,
  );
  const shutterBytes = files.statSync(folder + "/shutter.mp3").size;
  assert.ok(shutterBytes <= 3 * 1024, "Keep the shutter under 3 KiB");
  const vinylBytes = clips.filter(name => name.startsWith("record-"))
    .reduce((sum, name) => sum + files.statSync(folder + "/" + name).size, 0);
  const thunderBytes = files.statSync(folder + "/thunder.mp3").size;
  assert.ok(vinylBytes <= 16 * 70 * 1024, "Keep vinyl previews under 70 KiB each on average");
  assert.ok(thunderBytes <= 23 * 1024, "Keep thunder under 23 KiB");
  const scoreBytes = files.statSync(folder + "/night.mp3").size;
  assert.ok(
    scoreBytes <= 1.5 * 1024 * 1024,
    "Keep the night score under 1.5 MiB",
  );
  const shopBytes = ["suds", "spirit", "spoke", "clockwork", "sorter"].reduce(
    (n, f) => n + files.statSync(folder + "/" + f + ".mp3").size,
    0,
  );
  assert.ok(shopBytes <= 24 * 1024, "Keep workshop cues under 24 KiB");
  assert.ok(
    bytes -
      shopBytes -
      mediaBytes -
      scoreBytes -
      vinylBytes -
      thunderBytes -
      standBytes -
      shutterBytes <=
      512 * 1024,
    "Keep ambience and effects under 512 KiB",
  );
  assert.ok(
    standBytes <= 144 * 1024,
    "Keep synth and radio clips under 144 KiB",
  );
  const { outputFiles, metafile } = await build({
    metafile: true,
    loader: { ".png": "empty", ".mp3": "dataurl" },
    stdin: {
      contents: `
        import {toggleSound,soundscape,soundEvent,speech,trackCats} from './src/sound.js'
        import {ambience, rooms, streetClips, kitchen, dispenser} from "./src/foley.js"
        const crowd=streetClips.murmur
        import {shops,shopCatalog} from './src/shops.js'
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
          if(cats==="orders"){
            for(const s of shops){
              if((s.kind==="cafe" || s.kind==="butcher" || s.dish>=0)!==kitchen.has(s.id))throw Error(s.name)
            }
            let starts=[]
            AudioBufferSourceNode.prototype.start=function(at){
              if(!this.loop)starts.push(at)
            }
            AudioBufferSourceNode.prototype.stop=()=>{}
            toggleSound(true)
            const run=()=>soundscape(camera,0)
            const check=async expected=>{
              for(let i=0;starts.length<expected&&i<100;i++)await new Promise(r=>setTimeout(r,10))
              if(starts.length!==expected)throw Error("Expected "+expected+" cues, got "+starts.length)
            }
            const cafe=shops[49],counter=shops[57]
            for(const elapsed of [0,0,.9,1.04,1.05,2.44,2.47,3,6]){
              cafe.task={elapsed}
              run()
            }
            await check(3)
            for(let order=0;order<2;order++){
              for(const elapsed of [.001,.33,.34,1.5,1.51,3,3.02,3.49]){
                counter.refill=elapsed
                run()
              }
              await check(6+order*3)
            }
            const butcher=shops.find(s=>s.kind==="butcher")
            for(const elapsed of [.001,.33,.34,1.5,1.51,3,3.02,3.49]){
              butcher.refill=elapsed
              run()
            }
            await check(12)
            const stand={}
            const playback=[]
            AudioBufferSourceNode.prototype.start=function(at,offset,duration){
              if(!this.loop)playback.push([at,offset,duration,this.buffer.duration])
            }
            for(let i=0;i<8;i++){
              const radio=i>=3
              stand.pick=radio?1:i
              stand.frequency=i-3
              soundEvent(p,radio?"receiver":"patch",stand)
              const expected=radio?i*2-1:i+1
              for(let j=0;playback.length<expected&&j<100;j++)await new Promise(r=>setTimeout(r,10))
              const [at,offset,duration,length]=playback.at(-1)
              if(playback.length!==expected||offset!==(radio?(i-3)*4:0)||
                duration!==(radio?4:5)||length<offset+duration-.01||
                (radio&&Math.abs(at-playback.at(-2)[0]-.85)>.001))throw Error("Stand playback "+i)
            }
            const durations=[7.95,9.6,9.15,6.45,10.2]
            const guitar={}
            let stops=0
            AudioBufferSourceNode.prototype.stop=()=>stops++
            AudioBufferSourceNode.prototype.start=function(at,offset){
              if(!this.loop)starts.push([offset,this.buffer.duration])
            }
            starts=[]
            for(let i=0;i<9;i++){
              if(i<5){
                shops[0].trailer={point:p,film:i,elapsed:.2}
                run()
                run()
              }else{
                shops[0].trailer=null
                run()
                guitar.selected=i-5
                soundEvent(p,"guitar",guitar)
              }
              await check(i+1)
              const [offset,length]=starts[i]
              if(offset!==(i < 5 ? 0.2 : 0)||Math.abs(length-(durations[i]??4))>.08)
                throw Error("Wrong recording "+i+" "+length)
            }
            if(stops!==8)throw Error("Overlapping recordings")
            AudioBufferSourceNode.prototype.start=function(at){
              if(!this.loop)starts.push(at)
            }
            starts=[]
            soundEvent(p,"demo",{tile:6})
            await new Promise(r=>setTimeout(r,30))
            if(starts.length)throw Error("Early shutter")
            soundEvent(p,"shutter")
            await check(1)
            starts=[]
            soundEvent(p,"denied")
            soundEvent(p,"vend")
            await check(2)
            return starts.sort((a,b)=>a-b)
          }
          if(cats==="rooms"){
            const ids=new Map()
            const profiles=new Set()
            for(const tenant of shopCatalog){
              const [a,b,speed,level]=rooms[tenant.key]
              if(!a || !b || a===b || !(speed>0 && level>0))throw Error(tenant.name)
              for(const url of [a,b])if(!ids.has(url))ids.set(url,ids.size)
              profiles.add([ids.get(a),ids.get(b),speed,level].join("/"))
            }
            if(profiles.size!==shopCatalog.length)throw Error("Duplicate room mix")
            // Isolate only the two four-second layers in the first two shops.
            OscillatorNode.prototype.start=OscillatorNode.prototype.stop=()=>{}
            const start=AudioBufferSourceNode.prototype.start
            const stop=AudioBufferSourceNode.prototype.stop
            let starts=0,stops=0
            AudioBufferSourceNode.prototype.start=function(...args){
              if(this.loop && Math.abs(this.buffer.duration-4)<.1){
                starts++
                return start.apply(this,args)
              }
            }
            AudioBufferSourceNode.prototype.stop=function(...args){
              stops++
              return stop.apply(this,args)
            }
            toggleSound(true)
            shops[1].entry=new Vector3(10,0,0)
            camera.position.z=-1
            async function enter(x,count){
              camera.position.x=x
              soundscape(camera,ctx.currentTime)
              for(let i=0;starts<count && i<100;i++)await new Promise(r=>setTimeout(r,15))
              if(starts!==count)throw Error("Room failed to start")
              soundscape(camera,ctx.currentTime)
            }
            await enter(0,2)
            const pause=ctx.suspend(1.25),render=ctx.startRendering()
            await pause
            await enter(10,4)
            const leave=ctx.suspend(2.65)
            await OfflineAudioContext.prototype.resume.call(ctx)
            await leave
            camera.position.z=3
            soundscape(camera,ctx.currentTime)
            await OfflineAudioContext.prototype.resume.call(ctx)
            const data=(await render).getChannelData(0)
            const rms=t=>Math.sqrt(data.slice(t*48000,(t+.4)*48000).reduce((a,b)=>a+b*b,0)/19200)
            return {venues:profiles.size,starts,stops,first:rms(.7),second:rms(2),outside:rms(3.55)}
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
          const street = cats ? [] : Object.values(streetClips)
          for(const url of new Set([...ambience.flat(), ...Object.values(dispenser), ...new Set(Array.from(kitchen.values()).flat()), ...street, ...Object.values(rooms).flatMap(r=>r.slice(0,2))])){
           const clip=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
           if(url===crowd && Math.abs(clip.duration-32)>.1)throw Error("Bad crowd loop")
           if(!clip.duration || !clip.getChannelData(0).some(x=>Math.abs(x)>.001))throw Error("Empty sound")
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
  for (const file of clips)
    assert.ok(metafile.inputs[folder + "/" + file], "Unused audio: " + file);
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "chrome",
  });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: outputFiles[0].text });
    const result = await page.evaluate(() => window.measure());
    console.log("Ambient audio", result);
    assert.ok(result.rms > 0.0001 && result.rms < 0.008);
    const orders = await browser.newPage();
    await orders.addScriptTag({ content: outputFiles[0].text });
    assert.deepEqual(
      await orders.evaluate(() => window.measure("orders")),
      [0, 0.12],
    );
    await orders.close();
    const roomPage = await browser.newPage();
    await roomPage.addScriptTag({ content: outputFiles[0].text });
    const room = await roomPage.evaluate(() => window.measure("rooms"));
    console.log("Shop backgrounds", room);
    assert.ok(
      room.first > 0.0001 && room.second > 0.0001 && room.outside < 0.00001,
    );
    assert.equal(room.starts, 4);
    assert.equal(room.stops, 4);
    await roomPage.close();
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
