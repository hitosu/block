import * as T from "three";

const hologram = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
};

// Tilt, spin, roll and the two emission colours of each projection.
const skies = [
  [0.52, 0.28, 0.24, [0.13, 0.54, 1], [0.98, 0.21, 0.74]],
  [1.08, -0.21, -0.4, [1, 0.45, 0.08], [1, 0.86, 0.4]],
  [0.76, 0.17, -0.28, [0.1, 0.77, 1], [1, 0.17, 0.4]],
  [1.1, 0.12, 0.37, [0.04, 0.98, 0.61], [0.14, 0.35, 1]],
  [0, 0.33, -0.34, [1, 0.36, 0.06], [0.55, 0.12, 1]],
  [0, -0.22, 0.24, [1, 0.18, 0.56], [0.04, 0.88, 1]],
];
export function projectionVisible(scene, camera, point) {
  camera.updateMatrixWorld();
  const p = point.clone().project(camera);
  if (!(Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) <= 1))
    return false;
  const ray = new T.Ray(
    camera.position,
    point.clone().sub(camera.position).normalize(),
  );
  const distance = camera.position.distanceTo(point);
  return !scene.userData.signBlockers?.some(
    (box) =>
      ray.intersectBox(box, p) &&
      p.distanceTo(camera.position) < distance - 0.025,
  );
}
export function switchHologram(d, allowPlan = false) {
  d.plan = allowPlan && Math.random() < 0.1;
  if (!d.plan)
    d.variant =
      d.variant === undefined
        ? Math.floor(Math.random() * skies.length)
        : (d.variant + 1) % skies.length;
}

// Refill the same GPU buffers on selection. Local noise keeps the star
// positions stable each time a visitor returns to the same object.
function populate(geo, variant) {
  const { position, star } = geo.attributes;
  let state = 217 + variant;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const noise = () => random() + random() + random() - 1.5;
  for (let i = 0; i < position.count; i++) {
    const side = i % 2 ? 1 : -1;
    let r = i % 13 === 0 ? random() * 0.24 : random() ** 0.83 * 0.93;
    let angle = random() * Math.PI * 2;
    let mix = 0.5 + 0.48 * Math.sin(r * 12 + random() * 2);
    if (variant < 3) {
      const barred = variant === 1,
        pair = variant === 2;
      angle =
        (barred
          ? Math.PI * (i % 2) + Math.max(0, r - 0.35) * 6
          : Math.floor(random() * 3) * 2.0944 + Math.log(1 + 6 * r) * 2.75) +
        noise() * (0.21 + 0.07 / (r + 0.08)) +
        (i % 11 === 0 ? random() * 6 : 0);
      const depth = noise() * (i % 13 === 0 ? 0.14 : 0.085 * (1 - r) + 0.018);
      if (pair) {
        position.setXYZ(
          i,
          side * (0.38 + 0.58 * r * Math.cos(angle)),
          depth + side * 0.09,
          0.48 * r * Math.sin(angle),
        );
        mix = 0.5 + 0.42 * side;
      } else
        position.setXYZ(i, r * Math.cos(angle), depth, r * Math.sin(angle));
    } else if (variant === 3) {
      // An expanding ring of gas with scalloped rims.
      r =
        i % 35 === 0
          ? random() * 0.09
          : 0.58 + 0.06 * Math.sin(7 * angle) + noise() * 0.21;
      position.setXYZ(
        i,
        1.08 * r * Math.cos(angle),
        noise() * 0.22,
        0.74 * r * Math.sin(angle),
      );
    } else {
      const x = random() * 0.87;
      // Bipolar outflow and a pair of winding, filamentary streams.
      const bipolar = variant === 4;
      const width = bipolar
        ? (0.04 + x * 0.6) * (0.81 + noise() * 0.23)
        : 0.28 + noise() * 0.09;
      if (!bipolar) angle = x * 9 + Math.PI * (i % 2) + noise() * 0.47;
      r = bipolar ? x : 0.28 + x * 0.71;
      position.setXYZ(
        i,
        bipolar ? side * x : x * 2 - 0.87,
        width * Math.cos(angle),
        width * Math.sin(angle),
      );
      mix = bipolar ? x : 0.5 + 0.42 * side;
    }
    star.setXYZW(i, r, random(), i % 5 === 0 ? 1 : 0, mix);
  }
  position.needsUpdate = star.needsUpdate = true;
}
function cloud() {
  const geo = new T.BufferGeometry();
  for (const [key, n] of [
    ["position", 3],
    ["star", 4],
  ])
    geo.setAttribute(
      key,
      new T.BufferAttribute(new Float32Array(14500 * n), n),
    );
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.3);
  return new T.Points(
    geo,
    new T.ShaderMaterial({
      ...hologram,
      uniforms: {
        time: { value: 0 },
        a: { value: new T.Color() },
        b: { value: new T.Color() },
        size: { value: 1 },
      },
      vertexShader: `
      attribute vec4 star;
      uniform float time,size; uniform vec3 a,b;
      varying vec4 tint;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        float hot=pow(star.y,9.);
        float dust=star.z;
        gl_PointSize=clamp(size*mix(1.4+hot*5.,25.+star.y*44.,dust)/max(.25,-eye.z),1.2,128.);
        vec3 col=mix(a,b,star.w);
        col=mix(col,vec3(1.,.76,.38),1.-smoothstep(.025,.29,star.x));
        col+=hot*.45;
        float fade=1.-smoothstep(.68,.94,star.x);
        tint=vec4(col,fade*mix(.45+.27*sin(time*2.+star.y*73.)+hot*.48,.046,dust)*(.24+.76*smoothstep(.01,.42,star.x)));
      }`,
      fragmentShader: `
      varying vec4 tint;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float f=max(0.,1.-dot(q,q));
        gl_FragColor=vec4(tint.rgb,tint.a*f*f*f);
      }`,
    }),
  );
}

// Technical projection with recessed collector, latitude rings, hull
// segments, a cutaway wedge and an independently pulsing reactor.
function station() {
  const globe = new T.Group();
  const shell = new T.Mesh(
    new T.SphereGeometry(0.59, 80, 60),
    new T.ShaderMaterial({
      ...hologram,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 } },
      vertexShader: `
     varying vec3 p;
     varying float facing;
     void main(){
       p=normal;
       vec4 eye=modelViewMatrix*vec4(position,1.);
       facing=dot(normalMatrix*normal,normalize(-eye.xyz));
       gl_Position=projectionMatrix*eye;
     }`,
      fragmentShader: `
     varying vec3 p;
     varying float facing;
     uniform float time;
     float grid(float x){
       float d=abs(fract(x+.5)-.5);
       return 1.-smoothstep(0.,max(.004,fwidth(x)),d);
     }
     void main(){
       vec3 n=normalize(p);
       float y=n.y;
       float u=atan(n.x,n.z)/6.283185;
       float dish=length(n-normalize(vec3(-.35,.45,.83)));
       float v=asin(y)/3.14159;
       float panel=fract(sin(dot(floor(vec2(u*90.,v*65.)),vec2(31.,53.)))*2415.);
       float lines=.55*grid(v*28.)+.32*grid(u*36.)+.17*grid(u*90.+floor(v*65.)*.34);
       float lum=.09+lines+panel*.14+pow(1.-abs(facing),3.)*.72;
       if(abs(y)<.03) lum=abs(abs(y)-.023)<.006?1.5:.015;
       if(dish<.35) lum=.045+.55*grid(dish*17.)+step(.332,dish)+1.-smoothstep(0.,.047,dish);
       if(u>.045 && u<.24 && y<.26 && y>-.61) discard;
       lum*=gl_FrontFacing?1.:.18;
       lum+=.22*exp(-85.*abs(y-sin(time*.81)));
       gl_FragColor=vec4(.18,.77,1.,lum*.73);
     }`,
    }),
  );
  globe.add(shell);
  const core = new T.Mesh(
    new T.IcosahedronGeometry(0.146, 1),
    new T.MeshBasicMaterial({ ...hologram, color: 0xff9754, wireframe: true }),
  );
  globe.add(core);
  for (let j = 0; j < 3; j++) {
    const ring = new T.Mesh(
      new T.TorusGeometry(0.23 + j * 0.099, 0.004, 6, 72),
      new T.MeshBasicMaterial({ ...hologram, color: 0xff8945 }),
    );
    ring.rotation.x = 1.57 - j * 0.39;
    globe.add(ring);
  }
  return globe;
}

export function planetarium(scene, d) {
  const root = new T.Group();
  root.position.copy(d.point);
  root.rotation.y = Math.atan2(d.normal.x, d.normal.z);
  scene.add(root);
  // Dark, recessed star field behind the transparent projection.
  const sky = new T.Mesh(
    new T.PlaneGeometry(d.span, 2.66),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
      void main(){
        vec2 uv=v*19.;
        vec2 cell=floor(uv);
        float h=fract(sin(dot(cell,vec2(39.,17.)))*13876.);
        float stars=step(.78,h)*(1.-smoothstep(.0,.07,length(fract(uv)-vec2(h*.7,fract(h*78.)))));
        float mist=.5+.5*sin(v.y*3.+sin(v.x*2.));
        gl_FragColor=vec4(vec3(.025,.036,.1)+mist*vec3(.04,.016,.055)+stars*vec3(.39,.52,.7),1.);
      }`,
    }),
  );
  sky.position.copy(d.backdrop);
  sky.rotation.y = root.rotation.y;
  scene.add(sky);
  let shown;
  const galaxy = cloud(),
    plan = station();
  root.add(galaxy, plan);
  for (const [y, r] of [
    [-0.71, 0.53],
    [-0.706, 0.42],
    [-0.7, 0.21],
  ]) {
    const ring = new T.Mesh(
      new T.TorusGeometry(r, 0.007, 6, 80),
      new T.MeshBasicMaterial({ ...hologram, color: 0x5feaff }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    root.add(ring);
  }
  const cone = new T.Mesh(
    new T.CylinderGeometry(0.78, 0.2, 0.72, 64, 1, true),
    new T.ShaderMaterial({
      ...hologram,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.16,.7,1.,pow(1.-v.y,2.)*(.11+.04*sin(v.x*452.39)));}`,
    }),
  );
  cone.position.y = -0.345;
  root.add(cone);
  return (camera, t) => {
    const age = (performance.now() - d.since) * 0.001;
    // The plan temporarily covers the selected sky. Restoring it is not a new visit.
    if (d.plan && age >= 10) d.plan = false;
    const size = 1 - 0.78 * Math.max(0, 1 - age * 2.3) ** 2;
    galaxy.visible = !d.plan;
    plan.visible = !!d.plan;
    if (d.plan) {
      plan.scale.setScalar(size);
      plan.rotation.set(0.12, t * 0.32, 0.14);
      plan.children[0].material.uniforms.time.value = t;
      plan.children[1].scale.setScalar(1 + 0.1 * Math.sin(t * 4));
    } else {
      const id = d.variant ?? 0;
      const [tilt, spin, roll, a, b] = skies[id];
      const u = galaxy.material.uniforms;
      if (shown !== id) {
        populate(galaxy.geometry, id);
        u.a.value.setRGB(...a);
        u.b.value.setRGB(...b);
        shown = id;
      }
      const sway = 0.1 * Math.sin(t * 0.42);
      if (id >= 4) galaxy.rotation.set(t * spin, sway, roll, "ZYX");
      else galaxy.rotation.set(tilt + sway, t * spin, roll, "ZXY");
      galaxy.scale.setScalar(size);
      u.time.value = t;
      u.size.value =
        (size *
          camera.projectionMatrix.elements[5] *
          document.body.clientHeight) /
        1100;
    }
  };
}
