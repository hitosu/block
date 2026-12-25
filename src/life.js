import { catScuffles, fightAudience } from "./scuffles.js";
import * as synth from "./assets/stock-synth.png";
import * as wardrobe from "./assets/wardrobe.png";
import * as equipment from "./assets/stock-equipment.png";
import * as books from "./assets/stock-books.png";
import { gateTraffic } from "./traffic.js";
import { trackCats } from "./sound.js";
import * as clocks from "./assets/stock-clocks.png";
import { walk, shopApproach, rainStops } from "./footTraffic.js";
import { walls, restingPlaces } from "./district.js";
import * as sleepers from "./assets/resting.png";
import { spawnPoint, seed, random } from "./routes.js";
import { counters } from "./counters.js";
import { streetTalk } from "./dialogue.js";
import { shopkeepers } from "./owners.js";
import { stock } from "./retail.js";
import * as bikes from "./assets/stock-bike.png";
import * as tech from "./assets/stock-tech.png";
import * as food from "./assets/stock-food.png";
import * as style from "./assets/stock-style.png";
import { loadSprites } from "./cast.js";
import {
  roadDistance,
  catTrip,
  errands,
  catPose,
  vending,
  feline,
} from "./streetLife.js";
import { shops } from "./shops.js";
import { cafeVisits } from "./cafes.js";
import * as T from "three";
import { openingCast, roster, strideFrame } from "./cast.js";

// Route points are [x, z, dwell time, facing angle, flight altitude].
// A pedestrian can step aside when the player approaches.
const drones = [
  [
    [1.5, 2, 0, 0, 2.55],
    [1.6, -12, 0, 0, 3.3],
    [2.6, -12, 3, 0, 1.1],
    [1, -16, 0, 0, 3],
    [-1.3, 10, 0, 0, 2.25],
    [-2.6, 10, 3, 0, 1.18],
  ],
  [
    [-2, -1, 0, 0, 1.85],
    [-2, 13, 0, 0, 2.1],
    [-16, 15, 3, 0, 1.3],
    [-2, 16, 0, 0, 2.6],
    [-1, -5, 3, 0, 1.65],
  ],
  [
    [0.23, -19, 0, 0, 3.6],
    [0.23, 19, 1, 0, 3.1],
    [0.3, 43, 3, 0, 3.75],
    [0.4, -40, 2, 0, 3.5],
  ],
];
const vertex = `
#ifdef WALL_CONTACT
varying float depthCoefficient;
#endif
varying vec2 v;
void main(){
 #ifdef WALL_CONTACT
 depthCoefficient=.5*projectionMatrix[3][2];
 #endif
 v=uv;
 p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 // Wall and upholstery contact need the true depth of each viewing ray.
 #if defined(CHARACTER) && !defined(WALL_CONTACT)
 vec4 pivot=projectionMatrix*viewMatrix*modelMatrix[3];
 if(pivot.w>0.)gl_Position.z=gl_Position.w*(pivot.z/pivot.w);
 #endif
}`;
// Keep the projected silhouette but depth-test all its pixels at the pivot.
// The reflected view uses its own view matrix and therefore its own depth.
const characterVertex = "\n#define CHARACTER\n" + vertex;
const fragment = `
#ifdef FITTING
uniform float sash, fabric;
#endif
#ifdef STOCK_FINISH
uniform vec3 finish;
uniform vec2 hue;
#endif
#ifdef WALL_CONTACT
uniform vec3 wallNormal;
uniform float wallOffset;
varying float depthCoefficient;
#endif
#ifdef MANICURE
 uniform vec3 tabletop;
 uniform vec2 span;
 #endif
uniform sampler2D sheet;
uniform vec4 rect;
varying vec2 v;
#ifdef TATTOO_CHAIR
uniform bool backrest;
// The rear atlas column includes the lower bolster and hinge. Fit the
// upholstered upper panel to that hinge, in the same plane as the client.
vec4 chairBack(vec2 uv,vec4 base){
 vec2 q=vec2(abs(uv.x-.5),abs(uv.y-.662));
 vec2 edge=q-vec2(.358,.123);
 float d=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-.046;
 if(d>0.)return base;
 vec3 leather=vec3(.145,.13,.17)+.055*cos(7.*uv.x-2.)+.035*(uv.y-.5);
 leather+=vec3(.11,.09,.13)*smoothstep(.78,.83,uv.y);
 if(d>-.022)leather=vec3(.065,.052,.084);
 if(abs(d+.016)<.0028)leather=vec3(.52,.25,.36);
 if(abs(d+.036)<.0018&&fract((q.x+q.y*2.)*46.)<.55)leather=vec3(.41,.32,.38);
 if(q.x<.078 && uv.y<.69){
   leather=q.x>.064?vec3(.055,.048,.068):vec3(.28,.26,.31)+.12*cos(uv.x*52.);
   float bolt=length(vec2(q.x-.032,(uv.y-.665)*2.));
   if(bolt<.013)leather=vec3(bolt<.008?.54:.09);
 }
 return vec4(leather,1.);
}
#endif
void main(){
 vec4 ink=texture2D(sheet,rect.xy+rect.zw*v,-.58);
 #ifdef TATTOO_CHAIR
 if(backrest)ink=chairBack(v,ink);
 #endif
 #ifdef STEAM
 if(ink.a<.12)discard;
 #else
 if(ink.a<.5)discard;
 #endif
 ink.rgb/=ink.a;
 #ifdef FITTING
 float waist=.713-.032*pow(2.*v.x-1.,2.);
 float u=abs(v.x-.5);
 #ifdef HANGER
 if(fabric>0.&&v.y<.88){
 #else
 if(fabric>0.&&v.y>.47&&v.y<.947){
 #endif
 float lum=dot(ink.rgb,vec3(.25,.6,.15));
 vec3 dye=fabric<1.5?vec3(.18,1.31,1.17):fabric<2.5?vec3(1.65,.42,.68):vec3(.71,.55,1.84);
 float weave=cos(132.*v.x)*cos(188.*v.y);
 ink.rgb=mix(ink.rgb,lum*dye,.77)+.072*smoothstep(.68,.98,weave);
 }
 if(sash>0.&&abs(v.y-waist)<.032&&u<.195){
 vec3 dye=sash<1.5?vec3(.69,.045,.07):sash<2.5?vec3(.03,.18,.29):vec3(.81,.42,.11);
 float edge=abs(v.y-waist);
 ink.rgb=dye*(.79+.15*cos(v.y*406.)+.14*sin(v.x*48.));
 if(edge>.026||abs(u-.045)<.008||u<.05&&edge>.015)ink.rgb=vec3(.91,.66,.26);
 }
 #endif
 #ifdef STOCK_FINISH
 // Change paint while retaining the metal highlights and printed details.
 vec3 neutral = vec3(dot(ink.rgb,vec3(1./3.)));
 vec3 pigment = ink.rgb-neutral;
 ink.rgb = clamp((neutral + hue.x*pigment + hue.y*cross(vec3(.57735),pigment))*finish,0.,1.);
 #endif
 #ifdef WALL_CONTACT
 // Clamp only the part of the billboard that would extend behind the wall.
 // Perspective depth is affine in inverse distance along the viewing ray.
 float clearance=dot(cameraPosition,wallNormal)-wallOffset;
 float penetration=clearance>.05?max(0.,wallOffset-dot(p,wallNormal)):0.;
 // Bound the correction at grazing angles so a distant shopkeeper
 // cannot be pulled through a neighboring wall.
 float fraction=penetration/max(.05,clearance);
 #ifdef STAFF
 fraction=min(fraction,.72/max(.1,length(p-cameraPosition)-.72));
 #endif
 #ifdef SEATED
 // A side view can put the camera nearly in the cushion plane. Clamp
 // the ray to that plane only from the table side, never from behind.
 fraction=clearance>.001?max(0.,wallOffset-dot(p,wallNormal))/clearance:0.;
 #endif
 gl_FragDepth=gl_FragCoord.z+depthCoefficient*gl_FragCoord.w*fraction;
 #endif
 #ifdef MANICURE
 if(p.y<tabletop.y && cameraPosition.y>tabletop.y){
  vec2 hit=mix(cameraPosition.xz,p.xz,(cameraPosition.y-tabletop.y)/(cameraPosition.y-p.y));
  if(all(lessThan(abs(hit-tabletop.xz),span)))discard;
 }
 #endif
 vec3 spill=irradiance(p);
 if(abs(p.x)>5. && abs(p.x)<8.7 && abs(mod(p.z+16.,32.)-16.)<3.65)spill*=.38;
 // Painted sprites already contain highlights. Compress the incident light
 // and leave headroom for the bloom pass without clipping individual channels.
 spill/=1.+1.4*max(spill.r,max(spill.g,spill.b));
 vec3 c=ink.rgb*(vec3(.65,.69,.77)+spill*.48)+spill*.052;
 float peak=max(c.r,max(c.g,c.b));
 float high=max(peak-.46,0.);
 c*=(peak-high+high/(1.+high*3.4))/max(.0001,peak);
 #ifdef STEAM
 // Steam on the grill is painted with partial alpha. Keep it translucent.
 gl_FragColor=vec4(haze(c),smoothstep(.12,.99,ink.a)*mix(.25,1.,smoothstep(.72,1.,ink.a)));
 #else
 gl_FragColor=vec4(haze(c),1.);
 #endif
}`;

export function population(scene, shared, common) {
  const plane = new T.PlaneGeometry();
  const shadowMaterial = new T.ShaderMaterial({
    vertexShader:
      "varying vec2 v;void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 v;void main(){gl_FragColor=vec4(.012,.018,.044,.78*(1.-smoothstep(.04,.5,length(v-.5))));}",
    transparent: true,
    depthWrite: false,
  });
  // The security drone sweeps the pavement with a moving red locator ring.
  const scan = new T.Mesh(
    plane,
    new T.ShaderMaterial({
      uniforms: { time: shared.time },
      vertexShader: shadowMaterial.vertexShader,
      fragmentShader: `varying vec2 v;uniform float time;
  void main(){
   float d=length(v-.5);
   float ring=1.-smoothstep(.002,.015,abs(d-.405));
   float alpha=ring*.46+.18*(1.-smoothstep(.1,.41,d));
   gl_FragColor=vec4(1.,.08,.17,alpha);
  }`,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scan.rotation.x = -Math.PI / 2;
  scan.scale.setScalar(1.4);
  scene.add(scan);
  const beacons = [0x158cff, 0xff3344].map((color) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const brush = c.getContext("2d"),
      fade = brush.createRadialGradient(32, 32, 2, 32, 32, 32);
    fade.addColorStop(0, "#fff");
    fade.addColorStop(0.24, "#ffffffa0");
    fade.addColorStop(1, "#ffffff00");
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 64, 64);
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: new T.CanvasTexture(c),
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    scene.add(sprite);
    return sprite;
  });
  const actors = openingCast().map((person, i) => {
    const { name, map, frames, height, speed } = person;
    const identity = roster.indexOf(person);
    const rect = new T.Vector4();
    const material = new T.ShaderMaterial({
      uniforms: { ...shared, sheet: { value: map }, rect: { value: rect } },
      vertexShader: "varying vec3 p;" + characterVertex,
      fragmentShader: common + fragment,
    });
    const sprite = new T.Mesh(plane, material),
      shade = new T.Mesh(plane, shadowMaterial);
    sprite.name = name;
    sprite.userData.resident = identity;
    shade.rotation.x = -Math.PI / 2;
    scene.add(sprite, shade);
    const start = [
      [-1.38, 6.15],
      [1.77, -5.2],
      [0.45, 19],
      [-0.68, -22],
    ][i - 32];
    const loop = drones[i - 5];
    const k = loop ? Math.floor(random() * loop.length) : 0;
    const route =
      errands(i, seed === "classic" ? start : spawnPoint()) ||
      (loop ? loop.slice(k).concat(loop.slice(0, k)) : [spawnPoint()]);
    const [x, z, delay = 0, face = 0, h = 0] = route[0];
    return {
      identity,
      route,
      sprite,
      shade,
      rect,
      frames,
      height,
      speed,
      x,
      z,
      h,
      wait: i === 4 ? 6 : delay,
      yaw: face,
      next: 1,
      pace: 0,
      offset: 0,
    };
  });
  const walkers = (scene.userData.walkers = actors.filter(
    (a, i) => !feline(i) && (i < 5 || i > 7),
  ));
  const drinks = vending(scene);
  for (const [i, [x, z, angle]] of restingPlaces.entries()) {
    stock.push({
      index: 16 + i,
      point: new T.Vector3(x, 0.265, z),
      size: 0.61,
      normal: new T.Vector3(Math.sin(angle), 0, Math.cos(angle)),
      angle: 0,
    });
    const shadow = new T.Mesh(plane, shadowMaterial);
    shadow.position.set(x, 0.014, z);
    shadow.rotation.set(-Math.PI / 2, angle, 0, "YXZ");
    shadow.scale.set(2.46, 1.06, 1);
    scene.add(shadow);
  }
  const catalogs = [
    bikes,
    tech,
    food,
    style,
    sleepers,
    clocks,
    books,
    equipment,
    synth,
    wardrobe,
    wardrobe,
  ].map((sheet) => ({
    map: loadSprites(sheet.default),
    cells: sheet.cells,
  }));
  const finishes = [0xffffff, 0xc9e8ff, 0xffcfac, 0xded0ff, 0xbafbe3, 0xffc5d3];
  const copies = new Map();
  const displays = stock.map(
    ({ index, point, size, normal, angle, fitting, flight }) => {
      const { map, cells } = catalogs[Math.floor(index / 4)];
      const painted =
        index < 8 ||
        (index >= 12 && index <= 14) ||
        (index >= 20 && index < 28) ||
        (index >= 32 && index < 36);
      const copy = copies.get(index) || 0;
      copies.set(index, copy + 1);
      const hue = copy * 2.4;
      const rect = new T.Vector4();
      const mesh = new T.Mesh(
        plane,
        new T.ShaderMaterial({
          defines:
            index >= 16 && index < 20
              ? { WALL_CONTACT: 1 }
              : fitting
                ? { FITTING: 1, ...(index >= 40 && { HANGER: 1 }) }
                : painted
                  ? { STOCK_FINISH: 1 }
                  : {},
          uniforms: {
            ...shared,
            sheet: { value: map },
            rect: { value: rect },
            ...(fitting && { sash: { value: 0 }, fabric: { value: 0 } }),
            ...(painted && {
              finish: { value: new T.Color(finishes[copy % finishes.length]) },
              hue: { value: new T.Vector2(Math.cos(hue), Math.sin(hue)) },
            }),
            wallNormal: { value: normal },
            wallOffset: { value: point.dot(normal) - 0.1 },
          },
          vertexShader:
            "varying vec3 p;" + (index >= 32 ? vertex : characterVertex),
          fragmentShader: common + fragment,
        }),
      );
      mesh.position.copy(point);
      if (index >= 16 && index < 20) mesh.userData.sleeper = index - 16;
      scene.add(mesh);
      const yaw = Math.atan2(normal.x, normal.z) + angle;
      return (camera, dt) => {
        if (flight?.flying) {
          const { home, target, duration, side } = flight;
          const t = Math.min(1, (flight.elapsed += dt) / duration);
          const loop = 2 * Math.PI * T.MathUtils.smootherstep(t, 0.16, 0.84);
          const lift = T.MathUtils.smootherstep(Math.min(t, 1 - t), 0, 0.2);
          const across = (1 - Math.cos(loop)) * 0.5;
          const drift = Math.sin(loop) * side * 0.29;
          point.lerpVectors(home, target, across);
          point.x += normal.z * drift;
          point.z -= normal.x * drift;
          point.y =
            home.y + lift * (target.y - home.y + 0.068 * Math.sin(t * 31));
          mesh.rotation.z = 0.13 * side * Math.sin(loop);
          if (t === 1) {
            flight.flying = false;
            point.copy(home);
            mesh.rotation.z = 0;
          }
          mesh.position.copy(point);
        }
        mesh.visible =
          !!map.image && point.distanceToSquared(camera.position) < 20 ** 2;
        if (!mesh.visible) return;
        const view = Math.atan2(
          camera.position.x - point.x,
          camera.position.z - point.z,
        );
        mesh.rotation.y = view;
        const octant = (Math.round(((yaw - view) * 4) / Math.PI) + 16) % 8;
        // Sleepers lie along the wall with their head at local -X. A mirrored
        // head-on view would put the head at the foot end of the blanket.
        const resting = index >= 16 && index < 20;
        const column = resting
          ? [0, 1, 2, 3, 4, 3, 3, 3][octant]
          : Math.min(octant, 8 - octant);
        if (index >= 32) {
          if (fitting) {
            mesh.material.uniforms.sash.value = fitting.sash;
            mesh.material.uniforms.fabric.value = fitting.fabric;
          }
          const synth = index < 36,
            hanging = index >= 40;
          const [l, t, r, b] =
            cells[
              synth
                ? (index % 4) * 5 + column
                : hanging
                  ? 4 + (index % 4)
                  : fitting.look
            ];
          const flip = synth && octant > 4;
          rect.set(flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t);
          const ratio =
            ((r - l) * map.image.width) / ((b - t) * map.image.height);
          const h = synth ? size * 0.47 : size;
          mesh.scale.set(h * ratio, h, 1);
          mesh.position.y = point.y + ((hanging ? -1 : 1) * h) / 2;
          if (hanging) mesh.rotation.y = yaw;
          return;
        }
        const [l, t, r, b] = cells[(index % 4) * 5 + column];
        const flip = resting ? octant >= 6 : octant > 4;
        if (resting) mesh.name = "Resting resident " + (index - 16);
        rect.set(flip ? r : l, 1 - b, (flip ? -1 : 1) * (r - l), b - t);
        mesh.scale.set(
          resting
            ? Math.hypot(
                1.67 * Math.cos(yaw - view),
                0.61 * Math.sin(yaw - view),
              )
            : (((size * (r - l)) / (b - t)) * map.image.width) /
                map.image.height,
          size,
          1,
        );
      };
    },
  );
  const staff = shopkeepers(
    scene,
    plane,
    shared,
    "varying vec3 p;" + characterVertex,
    common + fragment,
  );
  const displaysAtCounters = counters(
    scene,
    plane,
    shared,
    "varying vec3 p;" + characterVertex,
    common + fragment,
    "varying vec3 p;" + vertex,
    shadowMaterial,
  );
  const cats = (scene.userData.cats = actors.filter((_, i) => feline(i)));
  trackCats(cats.map((a) => a.sprite));
  const scuffles = catScuffles(scene, cats);
  const audience = fightAudience(scene, walkers);
  const chat = streetTalk(scene, actors);
  const visits = cafeVisits(scene, actors, walls);
  const takeCover = rainStops(shops, walkers, walls);
  const traffic = gateTraffic(actors, visits);
  let last;
  return (camera, time) => {
    const dt =
      last === undefined ? 0 : Math.max(0, Math.min(0.12, time - last));
    last = time;
    for (const { sprite } of actors) {
      const talk = sprite.userData.conversation;
      if (!talk) continue;
      talk.remaining -= dt;
      if (
        talk.remaining <= 0 ||
        camera.position.x !== talk.x ||
        camera.position.z !== talk.z
      )
        delete sprite.userData.conversation;
    }
    visits.update(dt, camera);
    traffic(dt);
    drinks.update(camera, dt);
    displaysAtCounters(camera, dt);
    chat(camera, dt);
    staff(camera, time);
    displays.forEach((update) => update(camera, dt));
    actors.forEach((a, i) => {
      const { sprite, shade, frames, rect, route, height } = a;
      const guest = a.guest;
      a.streetWalking = false;
      if (a.walkMaterial && guest?.stage !== "meal")
        sprite.material = a.walkMaterial;
      sprite.userData.action = a.transit || guest?.stage || "street";
      if (guest?.stage === "meal") {
        visits.seated(guest, camera);
        return;
      }
      const visiting = !a.transit && guest && guest.stage !== "street";
      const drone = i >= 5 && i <= 7;
      const rain = camera.userData.weather?.rain ?? 0;
      const pedestrian = !drone && !feline(i);
      const cover = pedestrian && takeCover(a, rain, dt, camera.position);
      const approach =
        cover?.target ??
        (!a.transit && !drone && guest?.stage === "street"
          ? shopApproach(guest, walls)
          : undefined);
      let [tx, tz, pause = 0, angle = 0, altitude = 0] = visiting
        ? guest.nodes[0] || [a.x, a.z]
        : (approach ?? route[a.next]);
      if (i === 5)
        altitude =
          visiting && ["queue", "shopping", "handoff"].includes(guest.stage)
            ? 1.06
            : guest.stage === "delivery" && guest.nodes.length === 1
              ? 1.28
              : 2.12;
      // While the cat rests, the clinic bot detours to check on it.
      const cat = actors[4];
      const checkup =
        i === 6 &&
        Math.abs(cat.x) < 3.6 &&
        Math.abs(a.x) < 3 &&
        Math.abs(route[a.next][0]) < 3 &&
        cat.wait > 0 &&
        Math.hypot(cat.x - a.x, cat.z - a.z) < 8;
      if (checkup) {
        tx = Math.max(-2.9, cat.x - 0.68);
        tz = cat.z;
        altitude = 1.16;
      }
      const dx = tx - a.x,
        dz = tz - a.z,
        dist = Math.hypot(dx, dz);
      const jumping = feline(i) && (altitude || route[a.next - 1]?.[4]);
      const fleeing = route.stolen && a.next === route.length - 1;
      const scattering = feline(i) && route[a.next].retreat;
      const hurry =
        pedestrian && !visiting && !a.transit
          ? 1 +
            0.75 * T.MathUtils.smoothstep(rain, 0.7, 1.4) +
            0.35 * T.MathUtils.smoothstep(rain, 0.72, 0.92)
          : 1;
      const step = Math.min(
        dt *
          (jumping
            ? 1.18 / 0.36
            : fleeing || scattering
              ? 3.85
              : a.speed * hurry),
        dist,
      );
      // A crossing or lane waypoint is a guide, not a mandatory spot.
      // An occupied waypoint can be passed within one body width.
      const reachedLane =
        !cover &&
        !visiting &&
        !drone &&
        !feline(i) &&
        !a.transit &&
        dist < 0.73 &&
        (a.next < route.length - 1 || (guest && guest.goal !== "meet")) &&
        !pause &&
        (Math.hypot(camera.position.x - tx, camera.position.z - tz) < 0.61 ||
          walkers.some(
            (b) =>
              b !== a &&
              b.guest?.stage !== "meal" &&
              Math.hypot(b.x - tx, b.z - tz) < 0.61,
          ));
      const talking = !!sprite.userData.conversation;
      let moving =
        !cover?.waiting &&
        !talking &&
        !a.chat &&
        a.wait <= 0 &&
        dist > 0.01 &&
        !reachedLane;
      if (talking) sprite.userData.action = "conversation";
      else if (a.chat)
        sprite.userData.action = a.chat === "scuffle" ? "watchFight" : "chat";
      else if (cover?.waiting) {
        a.yaw = cover.slot.yaw;
        sprite.userData.action = "shelter";
      } else if (a.wait > 0) a.wait -= dt;
      else if (moving) {
        a.yaw = Math.atan2(dx, dz);
        if (!drone && !feline(i) && !visiting) {
          moving = walk(a, walkers, camera.position, walls, dx, dz, step, dist);
          a.streetWalking =
            !approach && moving && step > 0 && roadDistance(a) <= 5;
        } else {
          a.x += (dx * step) / dist;
          a.z += (dz * step) / dist;
          a.pace += step;
        }
      } else if (
        !cover &&
        !checkup &&
        (!drone || Math.abs(altitude - a.h) < 0.07)
      ) {
        if (a.transit) {
          a.next++;
        } else if (guest && visits.arrive(guest)) {
          if (guest.stage === "meal") {
            visits.seated(guest, camera);
            return;
          }
        } else {
          a.wait = pause;
          if (pause) a.yaw = angle;
          a.next = (a.next + 1) % route.length;
          if (i >= 32 && i < 36 && a.next === 0) {
            a.route = errands(i, [a.x, a.z], route.machine);
            a.next = 1;
          }
          if (feline(i) && a.next === 0) {
            a.route = catTrip(route.destination);
            a.next = 1;
          }
        }
      }
      if (drone && a.wait <= 0)
        a.h += T.MathUtils.clamp(altitude - a.h, -dt * 1.1, dt * 1.1);
      const cx = camera.position.x - a.x,
        cz = camera.position.z - a.z;
      const near = Math.hypot(cx, cz);
      const view = Math.atan2(cx, cz);
      // The photographer turns toward passing traffic at each stop.
      const looking = i === 27 && a.wait > 0;
      const diff = talking
        ? 0
        : looking
          ? Math.sin(time * 1.75) * 1.22
          : a.yaw - view;
      const { x, z } = a;
      const phase = a.pace * (i === 4 ? 2.3 : 1.52);
      const facingOff = !!a.scuffleStop && route[a.next - 1] === a.scuffleStop;
      const pose =
        feline(i) &&
        !facingOff &&
        catPose(
          a,
          moving,
          route[(a.next + route.length - 1) % route.length],
          route[a.next],
          Math.sin(diff) < 0,
          cats,
        );
      if (pose) sprite.userData.action = pose[4];
      if (fleeing) sprite.userData.action = "flee";
      else if (route.stolen && a.wait > 0) sprite.userData.action = "steal";
      const [texture, uv, aspect] =
        pose ||
        strideFrame(
          a.identity,
          diff,
          facingOff ? 0.32 : a.pace,
          time,
          moving || facingOff,
        );
      sprite.material.uniforms.sheet.value = texture;
      rect.set(...uv);
      const stride = moving ? Math.sin(phase * Math.PI) ** 2 : 0;
      if (i === 7)
        scan.position.set(
          x + 1.4 * Math.sin(time * 1.66),
          0.019,
          z + 0.5 * Math.cos(time),
        );
      const lift = drone
        ? 0.098 * Math.sin(time * 2.5 + i)
        : pose
          ? 0
          : stride * (feline(i) ? 0.022 : 0.009);
      const floor =
        guest?.stop?.mic &&
        guest.stage === "watch" &&
        a.wait > 0 &&
        guest.stop.audience.get(guest) === 0
          ? 0.165
          : roadDistance({ x, z }) > 3.15
            ? 0.094
            : 0.008;
      const size =
        height *
        (pose ? pose[3] : feline(i) && (moving || facingOff) ? 0.79 : 1) *
        (moving || facingOff ? 1 : 1 + 0.005 * Math.sin(time * 2.9 + i));
      sprite.scale.set(size * aspect, size, 1);
      const base = feline(i) && pose && a.h > 0 ? a.h + 0.003 : floor + a.h;
      sprite.position.set(x, base + lift + size / 2, z);
      sprite.rotation.y = Math.atan2(
        camera.position.x - x,
        camera.position.z - z,
      );
      sprite.visible =
        (near > 0.38 || drone) &&
        !!a.sprite.material.uniforms.sheet.value.image;
      if (i === 7) {
        const side = Math.sin(time * 5);
        beacons.forEach((b, k) => {
          b.material.opacity = 0.08 + 0.89 * Math.max(0, k ? side : -side);
          b.position.copy(sprite.position);
          const offset = (k ? 1 : -1) * size * aspect * 0.29;
          b.position.x += offset * Math.cos(view) + 0.04 * Math.sin(view);
          b.position.z -= offset * Math.sin(view) - 0.04 * Math.cos(view);
          b.position.y += 0.04;
          b.scale.setScalar(0.47);
        });
        scan.material.uniforms.time.value = time;
      }
      if (!cover && !talking && !a.transit) drinks.interact(a, i, dt);
      shade.position.set(x, (pose && a.wait > 0 ? base : floor) + 0.007, z);
      shade.scale.set(
        drone ? 1.26 : height * 0.65,
        drone ? 0.87 : height * 0.36,
        1,
      );
    });
    audience(scuffles(dt), camera, dt);
    visits.deliver(camera, dt);
  };
}
