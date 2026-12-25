const { build } = require("esbuild");
const assert = require("node:assert/strict");

// Exercise every route independently of GPU speed.
module.exports = async function checkPopulation(browser) {
  const page = await browser.newPage();
  const { outputFiles } = await build({
    stdin: {
      contents: `
    import * as T from 'three'
    import {servicePrompt,productName} from './src/services.js'
    import {machines} from './src/retail.js'
    import {cast,roster,strideFrame,spriteMaps,openingCast,isWalker} from './src/cast.js'
    import {population} from './src/life.js'
    import {streetWind} from './src/wind.js'
    import {queueSpot,joinQueue,shopApproach,streetRoute,walkingOffset} from './src/footTraffic.js'
    import {district,walls,entrances,gates} from './src/district.js'
    import {shops} from './src/shops.js'
    import {MAX_LITTER,feline,catPose,catPath,bottlePocket,perchChoice} from './src/streetLife.js'
    import {pairs as seatSheets,seating} from "./src/seated.js"
    import {placeSetting} from "./src/booths.js"
    import {blockNames} from "./src/names.js"
    import {deck,greetingDeck,caption} from "./src/dialogue.js"
    window.check=async ()=>{
     await Promise.all([...spriteMaps.values()].map(map=>new Promise((resolve,reject)=>{
       if(map.image)return resolve()
       const timer=setInterval(()=>{if(map.image){clearInterval(timer);resolve()}},10)
       setTimeout(()=>reject(Error("Sheet load timeout")),5000)
     })))
     if(location.hash==="#seed=kasumi"){
       const trials=50000, counts=new Map(roster.filter((_,i)=>isWalker(i)).map(person=>[person,0]))
       const catCounts=new Map(roster.filter((_,i)=>feline(i)).map(person=>[person,0]))
       const poses=new Set(), floor=[0,0], perch=[1,0,0,0,1]
       for(const person of catCounts.keys()){
         const a={identity:roster.indexOf(person),route:[],wait:3,x:.5,z:0}
         a.route.sleep=true
         for(const [action,moving,from,to] of [["sit",false,floor,floor],["sleep",false,perch,floor],["jump",true,floor,perch],["land",true,perch,floor]]){
           const [map,uv,ratio,,name]=catPose(a,moving,from,to,false)
           if(!map.image||!Number.isFinite(ratio)||ratio<=0||name!==action)throw Error("Bad cat pose "+action)
           poses.add(map.uuid+uv.join(","))
         }
       }
       if(poses.size!==32)throw Error("Missing cat artwork")
       const original=openingCast("RUK-8GU").slice()
       for(let i=0;i<trials;i++){
         const digits=((i*104729)%36**6).toString(36).toUpperCase().padStart(6,"0")
         const draw=openingCast(digits.slice(0,3)+"-"+digits.slice(3))
         if(new Set(draw).size!==42)throw Error("Duplicate in starting cast")
         draw.forEach((person,slot)=>{
           if(feline(slot))catCounts.set(person,catCounts.get(person)+1)
           else if(!isWalker(slot)){
             if(person!==roster[slot])throw Error("Cat or drone moved")
           }else counts.set(person,counts.get(person)+1)
         })
       }
       const catRates=Array.from(catCounts.values(),n=>n/trials)
       console.log("Cat rates",trials,Math.min(...catRates),Math.max(...catRates))
       if(catCounts.size!==8||catRates.some(rate=>Math.abs(rate-.5)>.015))throw Error("Unbalanced cat cast")
       const rates=Array.from(counts.values(),n=>n/trials)
       console.log("Opening rates",trials,Math.min(...rates),Math.max(...rates))
       if(counts.size!==55||rates.some(rate=>Math.abs(rate-35/55)>.015))throw Error("Unbalanced starting cast")
       if(openingCast("RUK-8GU").some((person,i)=>person!==original[i]))throw Error("Unstable starting cast")
     }
     const traveler={pace:0}, goal=[0,32], rolls=[0,1,0,0,1]
     const lane=()=>walkingOffset(traveler,goal,()=>rolls.shift())
     const initial=lane()
     if(lane()!==initial)throw Error("Standing walker changed lanes")
     traveler.pace=3
     const halfway=lane()
     traveler.pace=6
     const peak=lane()
     traveler.pace=13
     if(!(initial<halfway&&halfway<peak&&lane()<peak))throw Error("Walker did not vary its lane")
     for(const x of [-32,0,32])for(const roll of [.01,.99]){
       const path=catPath([x,-40],[x,40],()=>roll)
       const edge=path.slice(1,-1).filter(([u,z])=>Math.abs(z)<35)
       if(edge.length<6||edge.some(([u])=>Math.abs(u)>34||Math.abs(u-x)<1.8||Math.abs(u-x)>2.9))
         throw Error("Unsafe cat lane")
     }
     const peopleIds = [...roster.keys()].map(resident=>({resident})).concat(shops.map(({id:owner})=>({owner})))
     const namesA=peopleIds.map(blockNames("RUK-8GU"))
     if(new Set(namesA).size!==peopleIds.length||namesA.includes(undefined)||namesA.join()!==peopleIds.map(blockNames("RUK-8GU")).join()||namesA.join()===peopleIds.map(blockNames("MNG-004")).join()) throw Error("Block names")
     const scene=new T.Scene(),camera=new T.PerspectiveCamera()
     camera.position.set(0,1.58,10.75)
     district(scene,new T.MeshBasicMaterial())
     for(const shop of shops){
       const s={...shop,queue:[]}
       for(const sign of [-1,1]){
         const {entry:p,normal:n}=s
         const start=[p.x+n.x*1.25,p.z+n.z*1.25]
         const end=[p.x+n.x*5+sign*n.z*8,p.z+n.z*5-sign*n.x*8]
         const route=streetRoute(start,end,walls)
         const [x,z]=route[1]
         if(route.at(-1)!==end||((x-start[0])*n.z-(z-start[1])*n.x)*sign<1)
           throw Error(s.name+" indirect exit "+JSON.stringify(route))
         for(let j=1;j<=20;j++){
           const a=start[0]+(x-start[0])*j/20,b=start[1]+(z-start[1])*j/20
           if(walls.some(([l,r,y,t])=>a>l&&a<r&&b>y&&b<t))throw Error(s.name+" exit obstructed")
         }
       }
       const spots=[0,1,2,3,4].map(i=>queueSpot(s,i))
       for(const [i,[x,z]] of spots.entries()){
         if(i && Math.abs(Math.hypot(x-spots[i-1][0],z-spots[i-1][1])-.94)>1e-6)throw Error("Queue spacing")
         if(i && walls.some(([l,r,b,t])=>x>l&&x<r&&z>b&&z<t))throw Error(s.name+" queue blocked at "+i)
       }
       const guest=()=>({stop:s,a:{x:s.entry.x+s.normal.x*4,z:s.entry.z+s.normal.z*4,route:[[0,0],[1,1],[2,2]]}})
       const first=guest(),second=guest()
       if(!shopApproach(first,walls)||first.a.next!==2)throw Error(s.name+" indirect approach")
       for(let i=0;i<3;i++)joinQueue(guest())
       shopApproach(second,walls)
       if(!joinQueue(first)||joinQueue(second)||s.queue.length!==4||s.queue[3]!==first)throw Error("Queue admission")
       const end=shopApproach(second,walls)
       if(end[0]!==spots[4][0]||end[1]!==spots[4][1])throw Error("Stale queue target")
       s.queue.shift()
       if(!joinQueue(second)||s.queue[3]!==second)throw Error("Queue did not advance")
     }
     {
       const local=new T.Scene(),eye=new T.Vector3(0,1.6,16)
       const barrier=[-.35,.35,2,30]
       let calm=false, sequence=77
       const blow=streetWind(local,[...walls,barrier],()=>new T.ShaderMaterial(),
         ()=>calm?0:(sequence=Math.imul(sequence,16807)>>>0)/4294967296)
       const mesh=local.getObjectByName("Windblown scraps")
       const positions=()=>mesh.instanceMatrix.array.slice(0,16*mesh.count)
       const verify=()=>{
         const a=positions()
         for(let i=12;i<a.length;i+=16){
           const x=a[i],z=a[i+2]
           if(Math.hypot(x-eye.x,z-eye.z)>14.001||[barrier,...walls].some(([l,r,b,t])=>x>l&&x<r&&z>b&&z<t))
             throw Error("Debris outside local street")
         }
         return a.join()
       }
       blow(eye,0)
       const first=verify()
       if(!mesh.count)throw Error("No scraps")
       for(let i=1;i<=35;i++){blow(eye,i/10);verify()}
       if(first===verify())throw Error("No wind")
       calm=true
       let last, quiet=0
       for(let i=36;i<=185&&quiet<15;i++){
         blow(eye,i/10)
         const current=verify()
         quiet=current&&current===last?quiet+1:0
         last=current
       }
       if(quiet<15)throw Error("Wind during calm")
       calm=false
       eye.set(32,1.6,-16)
       blow(eye,19)
       verify()
       blow(eye,19.1)
       verify()
       if(!mesh.count)throw Error("Debris did not follow camera")
       // A steady crosswind pushes the first newspaper west against a wall.
       // Its orientation and lift must settle even while the wind continues.
       const lane=new T.Scene(),origin=new T.Vector3(9.7,1.6,16)
       const gust=streetWind(lane,[[-1,-.35,10,21]],()=>new T.ShaderMaterial(),()=>.5)
       const paper=lane.getObjectByName("Windblown scraps")
       const pose=()=>paper.instanceMatrix.array.slice(0,16)
       for(let i=0;i<=30;i++)gust(origin,i/10)
       const pinned=pose()
       if(pinned[12]<-.351||pinned[12]>-.33)throw Error("Newspaper missed wall")
       for(let i=31;i<=90;i++){
         gust(origin,i/10)
         if(pose().join()!==pinned.join())throw Error("Scrap spinning against wall")
       }
     }
     if(shops.length!==72||new Set(shops.map(s=>s.jp)).size!==72)throw Error('shop count')
     for(const s of shops)for(let d=-.95;d<1.21;d+=.05){
      const {x,z}=s.entry.clone().addScaledVector(s.normal,d)
      if(walls.some(([l,r,b,t])=>x>l&&x<r&&z>b&&z<t))throw Error(s.name+' blocked at '+d)
     }
     if(shops.filter(s=>s.mirror).map(s=>s.kind).sort().join(",")!=="barber,cloth,ink,nails")throw Error("Missing mirror")
     const drops=[]
     const pocket=bottlePocket(p=>drops.push(p.clone()))
     for(let i=0;i<11;i++){pocket.collect();pocket.update(camera,1)}
     pocket.update(camera,25)
     if(drops.length) throw Error("Oldest bottle still in pocket")
     camera.rotation.x=-Math.PI/2
     camera.updateMatrixWorld()
     pocket.update(camera,1)
     if(drops.length)throw Error("Visible bottle drop")
     camera.rotation.x=0
     for(let i=0;i<12;i++)pocket.update(camera,1)
     if(drops.length!==10||drops.some(p=>p.z<=camera.position.z||p.y>.05))throw Error("Pocket overflow or wrong drop position")
     const draw=deck(64)
     let prev=[]
     for(let i=0;i<20;i++){
      const batch=Array.from({length:64},()=>draw())
      if(new Set(batch).size!==64||prev.at(-1)===batch[0]||prev.join()===batch.join())throw Error("Dialogue shuffle")
      prev=batch
     }
     const animate=population(scene,{time:{value:0}},"")
     if(scene.children.filter(o=>o.userData.owner!==undefined).length!==shops.filter(s=>!s.mic&&!s.cabinets).length)throw Error('owner count')
     const loads=scene.children.map(p=>p.material?.uniforms?.sheet?.value).filter(Boolean)
     for(let k=0;loads.some(m=>!m.image)&&k<250;k++)await new Promise(resolve=>setTimeout(resolve,20))
     const seatRoom=new T.Scene()
     const fixture=scene.userData.walkers[0].sprite
     const a={sprite:fixture.clone(),shade:{},identity:50}
     a.sprite.material=fixture.material.clone()
     const guest={a,sheet:22,bottom:0,dir:1,group:{table:0,shop:shops.find(s=>s.format==="bar")}}
     const setting=placeSetting(guest,seatRoom)
     if(seating.size!==55)throw Error("Missing seat assignments")
     for(const [id,assignment] of seating){
       a.identity=id
       a.height=roster[id].height
       Object.assign(guest,assignment)
       if(seatSheets[guest.sheet].cells.length<8*(1+guest.bottom)||roster[id].frames.length!==20)throw Error("Sheet "+id)
       for(const table of [0,1]){
         guest.group={table,shop:shops.find(s=>s.format===(table?"cafe":"bar"))}
         let y
         for(const pose of [0,1,2])for(let angle=0;angle<8;angle++){
           guest.pose=pose
           const cam=new T.PerspectiveCamera()
           cam.position.set(100*Math.sin(angle*Math.PI/4),1,100*Math.cos(angle*Math.PI/4))
           setting.show(cam)
           y??=a.sprite.position.y
           if(!Number.isFinite(y)||y!==a.sprite.position.y||!a.sprite.visible||!(a.sprite.scale.x>0))throw Error("Seat "+id)
         }
       }
     }
     for(const id of roster.keys()){
       if((id>=4&&id<=7)||feline(id))continue
       const [tex,uv,ratio]=strideFrame(id,0,0,0,false)
       if(tex.image.height*uv[3]<849||!(ratio>.2&&ratio<.85)||strideFrame(id,0,0,0,true)[0]!==roster[id].map)throw Error('Portrait '+id)
     }
     {
       const room=new T.Scene(), cam=new T.PerspectiveCamera(65,1,.05,20)
       const sprite=new T.Object3D(), speak=caption(room), bubble=room.children[0]
       const wall=new T.Box3(new T.Vector3(-1,-2,-2),new T.Vector3(1,2,-1.9))
       room.userData.signBlockers=[wall]
       sprite.position.set(0,0,-4)
       const check=expected=>{
         speak({sprite},192,0,cam,false,false,true)
         if(bubble.visible!==expected||bubble.material.depthTest)throw Error('Service caption visibility')
       }
       check(false)
       wall.max.y=.1
       check(true)
       wall.max.y=2
       check(false)
       sprite.position.z=-1
       check(true)
       sprite.position.z=1
       check(false)
       sprite.position.z=-1
       sprite.visible=false
       check(false)
     }
     const people=cast.map(({name})=>scene.getObjectByName(name))
     const loadsByCustomer=new Map()
     const strolling=new Set()
     let collected=0,postal=0
     const laundry=shops.filter(s=>s.laundry)
     if(laundry.length!==2||laundry.some(s=>s.slots||s.front))throw Error("Laundry selling goods")
     let ordered,transfers=0,checkParcel=true
     const destinations=new Set()
     for(const shop of shops.filter(s=>s.sendParcel)){
       const send=shop.sendParcel
       shop.sendParcel=(from,to)=>{
         if(checkParcel&&(from!==people[5]||ordered!==shop))throw Error("Wrong parcel")
         destinations.add(to.userData.owner===undefined?"resident":"owner")
         transfers++
         ordered=null
         return send(from,to)
       }
     }
     let sawPet=false
     const seen=new Set();let swaps=0;const distances=new Float32Array(people.length)

     const staff=scene.children.filter(o=>o.userData.owner!==undefined)
     if(new Set(staff.map(o=>o.userData.design)).size!==staff.length)throw Error("Duplicate owner")
     if(shops.filter(s=>s.dish>=0||s.kind==="cafe").length!==43)throw Error("Menu mix")
     if(new Set(shops.map(s=>s.slot)).size!==72)throw Error("Duplicate slot")
     let sales=0,peakLine=0;const lines=new Set()
     const food=new Map(staff.filter(p=>shops[p.userData.owner].kind==="cafe").map(p=>[p,new Set()]))
     const activities=new Map(people.map(p=>[p,new Set()]))
     const groups=new Set(scene.userData.seats.map(s=>s.group))
     const counterMeals=new Set(),toGo=new Set()
     const completed=new Set()
     const spoken=new WeakMap(),barTurns=new Set()
     for(const g of groups){
       if(!g.say)continue
       const say=g.say
       g.say=(...args)=>{
         if(args[0]&&args[1]%512>=332&&args[1]%512<356){
           if(g.table||g.player||g.guests.filter(v=>v.stage==="meal").length!==1)throw Error("Bar conversation without lone guest")
           if((args[0].sprite.userData.owner===g.shop.id)!==Boolean(args[2]%2))throw Error("Wrong speaker at bar")
           barTurns.add(args[2])
         }
         if(args[0]&&g.chats){
           if(!spoken.has(g.chats))spoken.set(g.chats,new Set())
           spoken.get(g.chats).add(args[1]+"/"+args[2])
         }
         return say(...args)
       }
     }
     for(let tick=0;tick<=7800 || (tick<16000 && seen.size<roster.length-4);tick++){
      for(const g of groups)if(g.shop.format==="counter"){
        if(g.barChat)throw Error("Bartender at food stall")
        if(g.guests.some(v=>v.portionTaken&&v.eatingTime>0))counterMeals.add(g.shop.id)
        if(g.shop.queue?.some(v=>v.goal==="takeout"))toGo.add(g.shop.id)
      }
      const before=people.map(p=>p.position.clone())
      const names=people.map(p=>p.name)
      animate(camera,tick*.1)
      if(shops.some(s=>s.pet?.purred))sawPet=true
      for(const g of groups){
        if(!g.closing)continue
        const seconds=g.chats?g.secondAt+g.chats[1].duration+3:g.barChat?g.barChat.duration+3:30
        if(g.table && (!g.served||g.chatOnly||g.guests.some(v=>v.eatingTime<1)))throw Error("Left before eating")
        if(g.clock<seconds||g.clock>seconds+(g.table?20:.11))throw Error("Unexpected visit duration "+g.clock)
        if(g.chats&&g.chats[0].id===g.chats[1].id)throw Error("Repeated table conversation")
        if(g.chats&&spoken.get(g.chats)?.size!==8)throw Error("Incomplete table conversations")
        completed.add(Boolean(g.chats))
      }
      if(new Set(people.map(p=>p.name)).size!==42)throw Error("Duplicate resident")
      people.forEach((p,i)=>{
       seen.add(p.name)
       if(names[i]!==p.name){
        if(p.userData.action!=="arriving"||!gates.concat(entrances).some(g=>Math.hypot(g.point[0]-p.position.x,g.point[1]-p.position.z)<.5))throw Error("Bad gate transition")
        swaps++
       }
      })
      if(shops.some(s=>s.queue?.length>4))throw Error("Queue overflow")
      for(const s of shops)if(s.format==="takeout"&&s.queue?.length>=3){
        const waiting=s.queue.filter(v=>v.nodes.length&&Math.hypot(v.a.x-v.nodes[0][0],v.a.z-v.nodes[0][1])<.12).length
        peakLine=Math.max(peakLine,waiting)
        if(waiting>=3)lines.add(s.id)
      }
      for(const shop of shops.filter(s=>s.dropPoint)){
        const job=shop.exchange
        const owner=staff.find(o=>o.userData.owner===shop.id)
          const away=Math.hypot(owner.position.x-shop.host.x,owner.position.z-shop.host.z)
          if(job&&away>.03)throw Error("Exchange away from service desk")
          if(!job&&away>.32)strolling.add(shop)
        if(shop.parcels){if(shop.slots||shop.front||owner.userData.action!==(job?(job.collect?"returnParcel":"acceptParcel"):"idle"))throw Error("Wrong postal service")}else if(owner.userData.action!==(job?(job.collect?"returnLaundry":"acceptLaundry"):"idle"))throw Error("Laundry owner pose")
        if(!job||job.elapsed>.11)continue
        if(job.collect){
          const load=loadsByCustomer.get(job.customer)
          if(load?.shop!==shop||tick-load.tick<450)throw Error("Wrong laundry pickup")
          if(shop.parcels)postal++;else collected++
          loadsByCustomer.delete(job.customer)
        }else loadsByCustomer.set(job.customer,{shop,tick})
      }
      if(people[5].userData.action==="pickup"&&!ordered)ordered=shops.find(s=>s.slots?.some(slot=>slot.flight?.buyer===people[5]))
      for(const [owner,states] of food)states.add(owner.userData.action)
      people.forEach((p,i)=>{
       if(i===0&&shops.some(s=>s.refill>1))sales++
       if(tick)distances[i]+=p.position.distanceTo(before[i].setY(p.position.y))
       const rect=p.material.uniforms.rect.value
       if(!(Math.abs(rect.z)>0&&rect.w>0&&rect.y>=0&&rect.y+rect.w<=1.001&&rect.x+rect.z>=-.001&&rect.x+rect.z<=1.001)) throw Error(p.name+' invalid frame '+rect.toArray()+' '+tick)
       const {x,z}=p.position
       if(i===21&&p.userData.action==="street"){
         const road=Math.min(Math.abs(x%32),32-Math.abs(x%32),Math.abs(Math.abs(z%32)-16))<=3.15
         const feet=p.position.y-p.scale.y/2
         if(Math.abs(feet-(road?0:.09))>.02)throw Error("Mist hovering")
       }
       activities.get(p).add(p.userData.action)
       if(feline(i)){
        if(Math.abs(x)>34||Math.abs(z)>50)throw Error("Cat outside district")
        const perch=shops.find(s=>s.perch&&Math.hypot(x-s.perch.x,z-s.perch.z)<.01)?.perch
        if(perch&&["sit","sleep"].includes(p.userData.action)&&Math.abs(p.position.y-p.scale.y/2-perch.y)>.01)throw Error("Cat not on countertop")
        return
       }
       const inShop=shops.some(s=>{
        const dx=x-s.entry.x,dz=z-s.entry.z
        const u=dx*s.normal.z-dz*s.normal.x,d=-dx*s.normal.x-dz*s.normal.z
        if(s.format==="counter"&&Math.abs(Math.abs(u)-s.stoolOffset)<.4&&d>-.1&&d<.65&&["entering","leaving","listen","eat","talk"].includes(p.userData.action))return true
        const seat=Math.abs(Math.abs(u)-1.94)
        if(s.kind==="cafe"&&Math.abs(u)<3.4&&d>.62&&d<1.36&&seat>.601&&seat<1.23&&["entering","leaving"].includes(p.userData.action))throw Error("Seat collision "+p.name)
        if(["browse","play","watch","listen","leaving"].includes(p.userData.action)&&s.format==="shop"&&Math.abs(u)<(s.cabinets?3.3:2)&&d<1.3&&d>-.1)return true
        if(p.userData.action==="leaving"&&s.format==="takeout"&&Math.abs(u)<1&&d>-.1&&d<1)return true
        return Math.abs(u)<(s.kind==="cafe"?3.4:s.format==="bar"?1.22:.61)&&d>-.1&&d<(s.kind==="cafe"?2.2:.94)
       })
       if(inShop)return
       if(Math.abs(x)>34.65||Math.abs(z)>50.65||[16,-16].some(cx=>[-32,0,32].some(cz=>Math.abs(cx-x)<11&&Math.abs(cz-z)<11)))throw Error(p.name+' left the street at '+x+','+z+' while '+p.userData.action)
      })
     }
     for(const action of ["approach","queue","shopping","pickup","delivery","handoff"])if(!activities.get(people[5]).has(action))throw Error("Courier missed "+action)
     if(![...counterMeals].some(id=>toGo.has(id)))throw Error("No dual service")
     console.log("Food counters, seated and takeaway",counterMeals.size,toGo.size)
     if(barTurns.size!==4)throw Error("Missing bartender dialogue")
     if(completed.size!==2)throw Error("Missing solo or paired visit")
     checkParcel=false
     if(!postal)throw Error("No parcel collected")
     if(!collected)throw Error("No laundry collected")
     if(shops.some(s=>s.dropPoint&&!strolling.has(s)))throw Error("Stationary clerk")
     if(!transfers||destinations.size!==2)throw Error("Missing recipient type")
     const counts={}
     for(const acts of activities.values())for(const act of acts)counts[act]=(counts[act]||0)+1
     if(seen.size!==roster.length-4)throw Error("Missing arrivals "+seen.size);console.log(JSON.stringify(counts),{swaps,peakLine,venues:lines.size})
     if(!counts.play||shops.some(s=>s.cabinets&&(s.queue?.length||staff.some(p=>p.userData.owner===s.id))))throw Error("Arcade activity")
     if(!lines.size)throw Error("No physical takeout line")
     if(!sawPet)throw Error("No shopkeeper petted a cat")
     if(!counts.steal||!counts.flee)throw Error("No cat raids")
     if(shops.some(s=>(s.sales||0)!==(s.restocked||0)+(s.pending?.length||0)))throw Error("Stock mismatch")
     for(const [owner,states] of food)for(const state of ['cook','deliver','serve'])if(!states.has(state))throw Error(owner.name+' missed '+state)
     if(!sales||![...activities.values()].some(a=>a.has("chat")))throw Error("Missing street activity")
     if([...activities.values()].filter(a=>a.has('shopping')).length<24)throw Error("Too few store visits")
     for(const [p,states] of activities){
      const i=people.indexOf(p)
      if(i<32&&states.has("departing")&&!states.has("entering")){if(!states.has("street"))throw Error("Missing pedestrian route");continue}
      if(i>=39){if(!states.has("street")||!["shopping","play","browse","watch"].some(action=>states.has(action)))throw Error("Inactive pedestrian "+p.name+" "+[...states]+" at "+p.position.toArray());continue}
      if(feline(i)||i>=32){
       for(const stage of feline(i)?['sleep','jump','land','sit']:['buy','carry','throw'])if(!states.has(stage))throw Error(p.name+' missed '+stage)
       continue
      }
      if(p===people[4]||[5,6,7].some(i=>people[i]===p))continue
      // A solo guest can finish a meal without speaking.
      for(const stage of ['entering','listen','leaving','street'])if(!states.has(stage))throw Error(p.name+' missed '+stage+' states '+[...states])
     }
     if([...activities.values()].filter(a=>a.has('eat')).length<20)throw Error('Too few meals')
     if(scene.children.filter(p=>p.name==='Litter').length!==MAX_LITTER)throw Error('litter pool')
     document.body.innerHTML='<button id="service"><span></span></button><svg id="note"></svg>'
     const prompt=servicePrompt(camera,scene)
     const button=document.getElementById("service")
     for(const shop of shops.filter(s=>s.slots?.length)){
       const name=productName(shop.product)
       if(!name||/bar$|market|shop|pharmacy/i.test(name))throw Error("Invalid item label "+shop.name)
     }
     if(productName(shops[52].product)!=="warm sake")throw Error("Incorrect sake hint")
     const atelier=shops.find(s=>s.fitting)
     camera.position.copy(atelier.fitting.point).addScaledVector(atelier.normal,1.55)
     camera.position.y=1.55
     camera.lookAt(atelier.fitting.point)
     const looks=new Set()
     for(let j=0;j<4;j++){
       prompt(performance.now())
       if(button.textContent!=="Change outfit")throw Error("No dress form action")
       button.click()
       looks.add(atelier.fitting.look)
     }
     if(looks.size!==4)throw Error("Missing outfits")
     const studio=scene.userData.signs.filter(s=>s.shop.kind==="dance")
     if(studio.length!==(studio[0].shop.mount==="facade"?2:3))throw Error("Missing studio sign faces")
     if(!shops.some(s=>s.mount==="facade")||!shops.some(s=>s.mount!=="facade"))throw Error("Missing sign variety")
     for(const shop of shops){
       const faces=scene.userData.signs.filter(s=>s.shop===shop&&s.center.y>3)
       if(shop.mount==="facade"?faces.length!==1||faces[0].normal.dot(shop.normal)<.99:faces.length!==2||faces[0].normal.dot(faces[1].normal)>-.99||Math.abs(faces[0].normal.dot(shop.normal))>.001)throw Error("Wrong sign faces "+shop.name)
     }
     for(const s of studio){
       camera.position.copy(s.center).addScaledVector(s.normal,1)
       camera.lookAt(s.center)
       prompt(performance.now())
       if(button.hidden||!button.disabled||button.textContent!=="Dance Studio")throw Error("Missing studio label")
     }
     for(const format of ["bar","counter","cafe"]){
       const chair=scene.userData.seats.find(s=>s.available()&&(format==="cafe"?s.group.table:s.group.shop.format===format))
       if(!chair){
         const matching=scene.userData.seats.filter(s=>format==="cafe"?s.group.table:s.group.shop.format===format)
         if(!matching.length||matching.some(s=>!s.group.guests.some(v=>v.dir===s.dir)))throw Error("Invalid seat reservations")
         continue
       }
       camera.position.copy(chair.point).addScaledVector(chair.group.shop.normal,.85)
       camera.position.y=1.58
       const origin=camera.position.clone()
       camera.lookAt(chair.point)
       prompt(performance.now())
       button.click()
       if(prompt.getSeat()!==chair||chair.available()||camera.position.y>=1.58)throw Error("Failed to sit "+format)
       camera.rotation.set(1.5,0,0)
       button.click()
       if(prompt.getSeat()||!chair.available()||!camera.position.equals(origin))throw Error("Failed to stand")
     }
     function aim(shop,target){
       camera.position.copy(shop.entry).addScaledVector(shop.normal,.48);camera.position.y=1.52
       camera.lookAt(target);camera.updateMatrixWorld()
       animate(camera,780.1)
       prompt(performance.now())
     }
     const store=shops.find(s=>s.slots&&s.ware>=0&&!s.refill&&!s.queue?.length)
     const [left,right]=store.slots
     const target=right.origin.clone();target.y+=.13
     aim(store,target)
     if(button.hidden||!button.textContent.startsWith("Take "))throw Error("Ready item missing: "+button.textContent)
     const canvasCount=document.querySelectorAll("canvas").length
     const before=store.sales||0
     window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyE"}))
     button.click()
     if(document.querySelectorAll("canvas").length!==canvasCount)throw Error("Unexpected pickup overlay")
     if(store.sales!==before+1||right.flight?.buyer!==camera||left.empty)throw Error("Purchase not atomic")
     target.copy(left.origin);target.y+=.13;aim(store,target);button.click()
     if(!left.empty||store.pending[0]!==right||store.pending[1]!==left)throw Error("Wrong refill order")
     const machine=machines.find(m=>!m.busy)
     camera.position.copy(machine.stop);camera.position.y=1.4;camera.lookAt(machine.button);camera.updateMatrixWorld()
     prompt(performance.now());button.click()
     if(!machine.player)throw Error("Vending failed")
     for(let step=2;step<=40;step++){
       animate(camera,780+step*.1)
       if(step===12){
        prompt(performance.now());if(button.querySelector("span").textContent!=="Not ready")throw Error("Wrong vending hint");button.click();if(!machine.buzz)throw Error("No cooldown feedback")
        if(machine.player || !machine.cooldown)throw Error("Cooldown bypassed")
       }
     }
     if(machine.cooldown)throw Error("Cooldown stuck")
     if(left.flight||right.flight||right.empty||!left.empty||machine.player)throw Error("Transfer not cleared")
     for(let step=41;step<=78;step++)animate(camera,780+step*.1)
     if(left.empty||store.refill)throw Error("Second slot not restocked")
     const emptyTable=()=>scene.userData.seats.find(s=>s.group.table && !s.group.guests.length)
     let now=787.8
     for(let i=0;i<1200&&!emptyTable();i++)animate(camera,now+=.1)
     const targetSeat=emptyTable()
     if(!targetSeat)throw Error("No empty table for companion test")
     if(targetSeat){
       const g=targetSeat.group
       camera.position.copy(targetSeat.point).addScaledVector(g.shop.normal,.85)
       camera.position.y=1.58
       camera.lookAt(targetSeat.point)
       button.click()
       if(g.player!==targetSeat)throw Error("Player table not reserved")
       const meal=g.shop.playerMeal
       if(meal?.state!=="waiting")throw Error("Missing player order")
       const lines=new Set()
       let chatOnly,guestAte=false,ate=false,joined=false,leftAt=0,talked=false,satAt=0
       for(let tick=1;tick<3000;tick++){
         animate(camera,now+=.1)
         if(meal.state==="ready"){
           if(ate||g.shop.task?.group!==g||g.shop.task.elapsed<5.9)throw Error("Incorrect table service")
           camera.lookAt(meal.origin)
           prompt(performance.now())
           if(!button.textContent.startsWith("Eat "))throw Error("Missing eat action")
           button.click()
           if(meal.flight?.buyer!==camera)throw Error("No meal transfer")
           if(document.querySelectorAll("canvas").length!==canvasCount)throw Error("Unexpected meal overlay")
           ate=true
         }
         if(g.guests.length>1||g.guests[0]?.dir===targetSeat.dir)throw Error("Double booking")
         if(!satAt && g.guests[0]?.stage==="meal")satAt=tick
         if(satAt && !leftAt && g.guests[0]?.stage!=="meal" && !g.story.done)throw Error("Left during story")
         if(!joined && g.guests.length){
           if(tick%50 && tick<=80)throw Error("Unexpected early invite")
           joined=true
         }
         if(g.guests[0]?.stage==="meal"){
           chatOnly??=g.chatOnly
           if(chatOnly!==g.chatOnly)throw Error("Changed order during story")
           if(chatOnly && (g.served||g.guests[0].pose===1))throw Error("Served a chat-only companion")
           if(g.served && g.guests[0].pose===1)guestAte=true
         }
         if(g.guests[0]?.pose===2){
           if(!talked && !(g.story.request>=400&&g.story.request<432))throw Error("Wrong cafe opener")
           if(g.story.line!=null)lines.add(g.story.line)
           talked=true
         }
         if(joined&&!g.guests.length&&!leftAt)leftAt=tick
         if(leftAt && tick-leftAt<250 && g.guests.length)throw Error("No quiet period")
         if(leftAt && tick-leftAt>=250)break
       }
       if(!ate||meal.state!=="eaten"||g.shop.playerMeal!==meal)throw Error("Player meal was replaced")
       if(!chatOnly&&!guestAte)throw Error("Companion never ate")
       if(lines.size!==7||!talked||!leftAt)throw Error("Companion did not complete visit")
       prompt.stand()
       if(g.shop.playerMeal)throw Error("Stale order")
       camera.lookAt(targetSeat.point)
       button.click()
       if(g.shop.playerMeal?.state!=="waiting")throw Error("Missing repeat visit order")
       prompt.stand()
     }
     now=Math.max(now,1100)
     for(const format of ["bar","cafe"]){
       const neighbor=()=>scene.userData.seats.find(s=>s.group.shop.format===format && s.available() && s.group.guests.some(v=>v.stage==="meal"&&v.dir!==s.dir))
       for(let i=0;i<2500&&!neighbor();i++)animate(camera,now+=.1)
       const seat=neighbor()
       if(!seat)throw Error("No neighbor "+format)
       const g=seat.group
       camera.position.copy(seat.point).addScaledVector(g.shop.normal,1.25)
       camera.position.y=1.58
       camera.lookAt(seat.point)
       button.click()
       if(g.chatOnly)throw Error("Joining failed to restore table service")
       if(prompt.getSeat()!==seat||g.clock!==0||g.guests.length!==1)throw Error("Could not join neighbor "+format)
       for(let i=0;i<24;i++)animate(camera,now+=.1)
       if(g.guests[0]?.pose!==2)throw Error("Missing neighbor reply "+format)
       if(g.story.request!=null)throw Error("Seated neighbor asked to join")
       const initial=g.story.line
       for(let j=1;j<=7;j++){
         if(j===7)for(let k=0;k<54;k++)animate(camera,now+=.1)
         camera.lookAt(g.guests[0].a.sprite.position.clone().add(new T.Vector3(0,.3,0)))
         button.click()
         animate(camera,now+=.1)
         if(j<7?g.story.line!==initial+j:g.story.line===initial||g.story.line%7!==0)throw Error("Talk failed "+format+" "+j+" "+button.textContent)
       }
       const companion=g.guests[0]
       prompt.stand()
       {
         for(let i=0;i<39;i++)animate(camera,now+=.1)
         if(companion.stage!=="meal")throw Error("Companion left too early")
         for(let i=0;i<33;i++)animate(camera,now+=.1)
         if(companion.stage==="meal")throw Error("Companion stayed too long")
       }
     }
     for(const shop of shops.filter(s=>["barber","nails","ink"].includes(s.kind))){
       const owner=staff.find(p=>p.userData.owner===shop.id)
       const step=(near,seconds)=>{
         camera.position.copy(shop.host).addScaledVector(shop.normal,near?2:12)
         animate(camera,now+=seconds)
         return owner.userData.client
       }
       const initial=step(true,1)
       step(false,1)
       if(step(false,14.9)!==initial||step(true,.05)!==initial)throw Error("Early swap")
       step(false,1)
       const next=step(false,15.1)
       if(next===initial||step(false,90)!==next||step(true,1)!==next)throw Error("Salon swap")
       step(false,1)
       if(step(false,16)===next)throw Error("Salon not rearmed")
     }
     const walker=people.find((o,i)=>i<32&&!(i>=4&&i<=7)&&o.userData.action==="street")
     const origin=walker.position.clone()
     camera.position.copy(origin)
     camera.position.y=1.58
     camera.position.z+=1.55
     camera.lookAt(origin.clone().setY(origin.y+.27*walker.scale.y))
     button.click()
     camera.rotation.y+=.4
     for(let i=0;i<49;i++)animate(camera,now+=.1)
     if(walker.userData.action!=="conversation"||Math.hypot(walker.position.x-origin.x,walker.position.z-origin.z)>.001)throw Error("Walker did not wait")
     for(let i=0;i<3;i++)animate(camera,now+=.1)
     if(walker.userData.conversation)throw Error("Conversation timeout")
     camera.lookAt(walker.position.clone().setY(walker.position.y+.27*walker.scale.y))
     button.click()
     if(!walker.userData.conversation)throw Error("Walker did not respond again")
     camera.position.x+=.1
     animate(camera,now+=.1)
     if(walker.userData.conversation)throw Error("Movement did not release walker")
     const bar=shops[7],bartender=staff.find(o=>o.userData.owner===bar.id)
     camera.position.copy(bar.entry)
     bar.customer=false
     for(let i=0;i<40;i++)animate(camera,now+=.1)
     const height=bartender.scale.y
     bar.customer=true
     for(let i=0;i<12;i++){
       animate(camera,now+=.1)
       if(bartender.scale.y!==height)throw Error("Bartender changed size")
     }
     bar.customer=false
     const sleeper=scene.children.find(p=>p.userData.sleeper===0)
     camera.position.copy(sleeper.position)
     camera.position.z+=1.4
     camera.position.y=1.58
     camera.lookAt(sleeper.position)
     sleeper.visible=true
     button.click()
     if(!sleeper.userData.nextReply)throw Error("Missing sleeper interaction")
     const rests=[.1,.2,.45,.1,.8].map(perchChoice)
     if(rests.map(r=>r.sleep?"nap":r.seconds?"sit":"go").join()!=="nap,nap,sit,nap,go" || rests.map(r=>r.seconds).join()!=="12,12,6,12,0")throw Error("Invalid perch choices")
     const cat=people[4]
     cat.visible=true
     camera.position.copy(cat.position)
     camera.position.z+=1
     camera.lookAt(cat.position)
     const originalRandom=Math.random
     try {
       for(const [action,roll,purr] of [["sleep",.9,true],["sit",.49,true],["sit",.5,false]]){
         Math.random=()=>roll
         Object.assign(cat.userData,{action,nextReply:0,purrUntil:0})
         prompt(performance.now())
         button.click()
         if(!!cat.userData.purrUntil!==purr||!cat.userData.nextReply)throw Error("Unexpected cat response "+action)
       }
     } finally {Math.random=originalRandom}
     for(const role of [0,5,8,9,12,15,16]){
       const draw=greetingDeck(role),n=role===16?16:role===8?8:role===9?40:232
       const set=Array.from({length:n},draw)
       if(new Set(set).size!==n||draw()===set.at(-1)||Math.max(...set)>399)throw Error("Greeting deck")
     }
     const tailor=staff.find(o=>o.userData.owner===atelier.id)
     const views=new Set(), heights=new Set()
     for(let i=0;i<8;i++){
       const offset=atelier.normal.clone().applyAxisAngle(new T.Vector3(0,1,0),i*Math.PI/4)
       camera.position.copy(atelier.host).addScaledVector(offset,1.5)
       camera.position.y=1.55
       animate(camera,now)
       const {sheet,rect}=tailor.material.uniforms
       if(!sheet.value.image||tailor.userData.octant!==i)throw Error("Tailor view "+i)
       views.add(sheet.value.uuid+":"+rect.value.toArray())
       heights.add(tailor.scale.y)
     }
     if(views.size!==8||Math.max(...heights)-Math.min(...heights)>.08)throw Error('Tailor rotation or scale')
     const inkStudio=shops.find(s=>s.kind==="ink")
     const client=scene.children.find(o=>o.userData.salon===inkStudio.id)
     const artist=staff.find(o=>o.userData.owner===inkStudio.id)
     for(let i=0;i<8;i++){
       const offset=inkStudio.normal.clone().applyAxisAngle(new T.Vector3(0,1,0),i*Math.PI/4)
       camera.position.copy(inkStudio.chair).addScaledVector(offset,1)
       camera.position.y=1.5
       camera.lookAt(inkStudio.chair.clone().lerp(inkStudio.host,.5).setY(.93))
       camera.updateMatrixWorld()
       animate(camera,now)
       if(client.material.uniforms.backrest.value!==(i>=3&&i<=5))throw Error("Wrong tattoo chair angle "+i)
       for(const sprite of [client,artist]){
         sprite.updateMatrixWorld()
         const edge=x=>new T.Vector3(x,-.4,0).applyMatrix4(sprite.matrixWorld).project(camera).y
         if(Math.abs(edge(-.5)-edge(.5))>1e-6)throw Error("Tilted tattoo seat "+i)
       }
     }
     const regular=staff.filter(o=>{const s=shops[o.userData.owner];return !s.chair&&!s.station})
     if(regular.length!==65)throw Error("Missing shopkeeper angles "+regular.length)
     for(const actor of regular){
       const shop=shops[actor.userData.owner],n=shop.normal
       shop.task=null
       shop.refill=0
       shop.customer=true
       for(const [view,side,depth] of [["front",0,2],["back",0,-2],["side",-2,0],["side",2,0]]){
         camera.position.copy(actor.position)
         camera.position.x+=n.z*side+n.x*depth
         camera.position.z+=-n.x*side+n.z*depth
         animate(camera,now)
         if(actor.userData.view!==view||!actor.visible||!(actor.scale.y>.85&&actor.scale.y<2.4)||!(actor.scale.x>.14&&actor.scale.x<3.4))throw Error(actor.name+" "+view+" got "+actor.userData.view+" "+actor.scale.toArray())
       }
     }
     {
     // Intercept a real rendezvous while the second walker is already waiting.
     camera.position.set(0,1.58,0)
     const guests=scene.userData.walkers.map(a=>a.guest).filter(Boolean)
     let pair
     for(let tick=0;tick<4000;tick++){
       animate(camera,now+=.1)
       pair=guests.filter(v=>v.goal==="meet")
       if(pair.length===2 && pair.every(v=>v.stage==="street"))break
     }
     if(pair.length!==2)throw Error("Missing rendezvous")
     const [walker,partner]=pair
     partner.stage="meeting"
     walker.a.wait=20
     const empty=shops.find(s=>s.format==="shop"&&!s.mic&&!guests.some(v=>v.stop===s))
     camera.position.copy(empty.entry).addScaledVector(empty.normal,-.6)
     camera.position.y=1.58
     for(let tick=0;tick<80;tick++)animate(camera,now+=.1)
     if(guests.some(v=>v.invited&&v.stop===empty))throw Error("Early shop invitation")
     const a=walker.a
     a.wait=0
     a.streetWalking=true
     a.x=empty.entry.x+empty.normal.x*4
     a.z=empty.entry.z+empty.normal.z*4
     for(const other of guests)if(other!==walker)other.a.streetWalking=false
     animate(camera,now+=.1)
     if(!walker.invited||walker.stop!==empty)throw Error("No invitation after eight seconds")
     if(partner.stage!=="street"||partner.goal==="meet"||!partner.stop)throw Error("Abandoned meeting partner")
     for(let tick=0;tick<150&&walker.stage==="street";tick++)animate(camera,now+=.1)
     if(walker.stage==="street"||walker.stop!==empty)throw Error("Visitor did not arrive")
     }
     {
       // Hold a full line in place and follow an actual visitor up to it.
       let v
       for(let tick=0;!v&&tick<600;tick++){
         animate(camera,now+=.1)
         v=scene.userData.walkers.map(a=>a.guest).find(v=>v?.stage==="street"&&!v.group&&!v.a.chat&&v.a.wait<=0&&!v.pickupOrder&&["shopping","takeout"].includes(v.goal))
       }
       if(!v)throw Error("No shopper for overflow test")
       const shop=shops.find(s=>s.format==="takeout"&&!s.queue?.length)
       shop.queue=Array.from({length:4},()=>({a:{x:99,z:99}}))
       const [x,z]=queueSpot(shop,4)
       Object.assign(v,{stop:shop,approach:null,invited:true})
       Object.assign(v.a,{x:x+shop.normal.x*2,z:z+shop.normal.z*2})
       animate(camera,now+=.1)
       if(v.stop!==shop||v.stage!=="street")throw Error("Visitor turned away early")
       v.a.x=x;v.a.z=z
       animate(camera,now+=.1)
       if(v.stop===shop||!v.stop||shop.queue.length!==4)throw Error("Full queue did not redirect visitor")
     }
     return [new Set(cast.map(p=>p.name)).size,Math.min(...distances)]
    }
  `,
      resolveDir: process.cwd(),
    },
    loader: { ".mp3": "dataurl" },
    bundle: true,
    write: false,
    minify: true,
    plugins: [(await import("../textures.mjs")).textures],
  });
  const fixture = require("./fixture.cjs")(outputFiles[0]);
  try {
    page.on("console", (m) => console.log(m.text()));
    for (const seed of ["kasumi", "afterdark", "classic"]) {
      await page.goto(fixture.url);
      await page.evaluate((seed) => (location.hash = "seed=" + seed), seed);
      await page.addScriptTag(fixture.script);
      const [count, min] = await page.evaluate(() => window.check());
      assert.equal(count, 42);
      assert.ok(min > 50);
      console.log(
        count + " residents checked over at least 780 simulated seconds",
        seed,
      );
    }
  } finally {
    fixture.close();
    await page.close();
  }
};
