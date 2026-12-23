import * as T from "three";

const planeVertex = `
varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const lightField = `
varying vec2 v;
uniform float t;
void main(){
  float u=v.x+.12*v.y+.012*sin(v.y*6.+t);
  float rays=pow(.5+.5*sin(55.*u+2.*sin(34.*u+t*.6)+sin(18.*u-t)),3.);
  float surf=sin(33.*v.x+1.8*sin(v.y*23.+t))+sin(28.*v.y+t+1.6*cos(38.*v.x-t*.7));
  vec3 blue=mix(vec3(.009,.012,.07),vec3(.008,.18,.31),pow(v.y,2.));
  blue+=vec3(.02,.44,.55)*(rays*.23*v.y+.42*pow(v.y,14.)+.10*pow(abs(surf)*.5,5.));
  gl_FragColor=vec4(blue,1.);
}`;

// The bell and trailing filaments share a pulse phase. Long threads lag the rim.
function jellyGeometry() {
  const g = new T.SphereGeometry(1, 64, 20, 0, Math.PI * 2, 0, 1.76);
  const threads = new T.BufferGeometry(),
    vertices = [],
    indices = [];
  for (let j = 0; j < 16; j++) {
    const base = vertices.length / 3;
    for (let k = 0; k <= 26; k++) {
      for (let side = 0; side < 5; side++) {
        vertices.push(j, k / 26, side * Math.PI * 0.4);
        if (k === 26) continue;
        const a = base + k * 5 + side,
          b = base + k * 5 + ((side + 1) % 5);
        indices.push(a, b, a + 5, b, b + 5, a + 5);
      }
    }
  }
  threads.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  threads.setIndex(indices);
  threads.boundingSphere = new T.Sphere(new T.Vector3(), 5);
  return [g, threads];
}
const bellVertex = `
uniform float phase;
varying vec2 v;
varying float facing;
void main(){
  vec3 p=position;
  float a=uv.x*6.2831853;
  p.xz*=1.+.105*sin(phase)+.032*cos(12.*a);
  p.y=p.y*(.82-.13*sin(phase))+.054*cos(12.*a)*pow(1.-uv.y,5.);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  facing=abs(dot(normalize(normalMatrix*normal),normalize(eye.xyz)));
  v=uv;gl_Position=projectionMatrix*eye;
}`;
const bellFragment = `
uniform vec3 tint;
varying vec2 v;
varying float facing;
void main(){
  float a=v.x*6.2831853;
  float rib=pow(.5+.5*cos(a*12.+.25*sin(v.y*11.)),22.);
  float petals=1.-smoothstep(.019,.047,abs(v.y-.68-.12*cos(a*4.)));
  float flecks=pow(.5+.5*cos(a*32.),7.)*exp(-800.*pow(abs(v.y-.12-.04*sin(a*8.)),2.));
  float rim=pow(1.-facing,2.)+.8*exp(-v.y*40.);
  float glow=.26+rim+.23*rib+.5*petals+.65*flecks+.18*v.y;
  gl_FragColor=vec4(tint*glow+vec3(.4,.52,.6)*(rim+flecks+.4*petals),.81);
}`;
const threadVertex = `
uniform float phase;
varying float fade;
void main(){
  float j=position.x,s=position.y,theta=position.z;
  float a=j*2.39996;
  bool arm=j<4.;
  float radius=arm?.2:.8;
  float w=(arm?.088+.034*sin(24.*s+phase):.031)*(1.-s*.88);
  float lag=phase-s*5.;
  vec3 p=vec3(cos(a),0.,sin(a))*radius*(1.+.11*sin(lag)+.2*s*cos(6.*s+a));
  p.y=-.05-s*(arm?1.82:2.39+.47*sin(j*7.));
  p.xz+=s*vec2(.36*sin(lag)+.16*sin(9.*s+a+phase),.26*cos(lag+a));
  p.xz+=w*vec2(cos(theta),sin(theta));
  fade=(1.-.73*s)*(.77+.23*cos(theta));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

export function aquarium(scene, d) {
  const tank = new T.Group();
  tank.name = "Jellyfish Aquarium";
  tank.position.copy(d.center);
  tank.rotation.y = Math.atan2(d.normal.x, d.normal.z);
  scene.add(tank);
  const clock = { value: 0 };
  const { width: w, height: h, depth: z } = d;
  function mesh(geometry, material, parent = tank) {
    const m = new T.Mesh(geometry, material);
    parent.add(m);
    return m;
  }
  const water = new T.ShaderMaterial({
    uniforms: { t: clock },
    vertexShader: planeVertex,
    fragmentShader: lightField,
  });
  mesh(new T.PlaneGeometry(w, h), water).position.z = -z / 2;
  for (const side of [-1, 1]) {
    const surface = mesh(new T.PlaneGeometry(w, z), water);
    surface.rotation.x = (side * Math.PI) / 2;
    surface.position.y = side * (h / 2 - 0.041);
  }
  // Rounded gravel sits just above the floor and catches the blue light.
  const gravel = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial(),
    440,
  );
  const pebble = new T.Matrix4();
  for (let i = 0; i < gravel.count; i++) {
    const size = 0.026 + 0.041 * ((i * 0.413) % 1);
    gravel.setMatrixAt(
      i,
      pebble
        .makeScale(size, size * 0.56, size * 0.8)
        .setPosition(
          (((i * 0.618034) % 1) - 0.5) * (w - 0.13),
          0.044 - h / 2,
          (((i * 0.392063) % 1) - 0.5) * (z - 0.13),
        ),
    );
    gravel.setColorAt(
      i,
      new T.Color().setHSL(
        0.52 + 0.16 * ((i * 0.39) % 1),
        0.6,
        0.035 + 0.114 * ((i * 0.421) % 1),
      ),
    );
  }
  tank.add(gravel);
  const glass = mesh(
    new T.BoxGeometry(w, h, z),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 n,e;varying vec2 v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        n=normalMatrix*normal;e=-p.xyz;v=uv;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 n,e;varying vec2 v;
      void main(){
        vec3 dir=normalize(e);
        float edge=pow(1.-abs(dot(dir,normalize(n))),3.);
        float stripe=pow(.5+.5*cos(21.*reflect(-dir,normalize(n)).x+v.y*1.9),65.);
        float line=step(.991,max(abs(2.*v.y-1.),abs(2.*v.x-1.)));
        gl_FragColor=vec4(.22,.72,.89,.034+.18*edge+.052*stripe+.23*line);
      }`,
    }),
  );
  glass.renderOrder = 6;
  const shapes = jellyGeometry();
  const colors = [0x68ecff, 0xff86cf, 0xb294ff, 0x66ffdc, 0xffae80, 0x77afff];
  const school = colors.map((color, i) => {
    const body = new T.Group();
    tank.add(body);
    const uniforms = {
      phase: { value: 0 },
      tint: { value: new T.Color(color) },
    };
    const common = {
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    };
    mesh(
      shapes[0],
      new T.ShaderMaterial({
        ...common,
        vertexShader: bellVertex,
        fragmentShader: bellFragment,
      }),
      body,
    );
    mesh(
      shapes[1],
      new T.ShaderMaterial({
        ...common,
        vertexShader: threadVertex,
        fragmentShader: `
      uniform vec3 tint;varying float fade;
      void main(){gl_FragColor=vec4(tint+vec3(.16),fade*.69);}`,
      }),
      body,
    );
    const radius = [0.174, 0.14, 0.165, 0.126, 0.15, 0.134][i];
    body.scale.setScalar(radius);
    return { body, phase: uniforms.phase, radius };
  });
  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({
      color: 0x82eaff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
    68,
  );
  const food = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.014),
    new T.MeshBasicMaterial({ color: 0xffbf64 }),
    24,
  );
  bubbles.frustumCulled = food.frustumCulled = false;
  tank.add(bubbles, food);
  const mat = new T.Matrix4();
  return (camera, t) => {
    tank.visible = camera.position.distanceToSquared(d.center) < 20 ** 2;
    if (!tank.visible) return;
    clock.value = t;
    const age = (performance.now() - d.since) / 1000;
    const feeding = age < 6 ? Math.sin((Math.PI * age) / 6) ** 2 : 0;
    school.forEach(({ body, phase, radius }, i) => {
      const a = i * 2.4 + t * 0.48;
      phase.value = t * (2.3 + i * 0.13) + i;
      const x = (i - 2.5) * ((w - 0.68) / 5) + 0.13 * Math.sin(a);
      const y =
        radius * 1.25 -
        0.1 +
        0.156 * Math.cos(a * 1.1) +
        0.035 * Math.sin(phase.value);
      body.position.set(
        x * (1 - 0.62 * feeding),
        y + 0.063 * feeding,
        (i % 2 ? 1 : -1) * 0.18 + 0.068 * Math.cos(a),
      );
      body.rotation.z = 0.21 * Math.cos(a);
      body.rotation.y = t * 0.25 + i;
    });
    for (let i = 0; i < bubbles.count; i++) {
      const r = 0.003 + 0.008 * ((i * 0.37) % 1);
      mat
        .makeScale(r, r, r)
        .setPosition(
          (w - 0.12) * (((i * 0.618) % 1) - 0.5) +
            0.028 * Math.sin(t * 1.8 + i),
          (h - 0.09) * (((i * 0.293 + t * (0.068 + r * 9)) % 1) - 0.5),
          (z - 0.08) * (((i * 0.41) % 1) - 0.5),
        );
      bubbles.setMatrixAt(i, mat);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    food.visible = age < 5;
    if (food.visible) {
      for (let i = 0; i < food.count; i++) {
        const f = (age - i * 0.036) / 4;
        mat
          .makeScale(1, 1, 1)
          .setPosition(
            0.33 * Math.sin(i * 37 + f),
            0.58 - f * 1.17,
            0.24 * Math.cos(i * 23),
          );
        if (f < 0 || f > 1) mat.makeScale(0, 0, 0);
        food.setMatrixAt(i, mat);
      }
      food.instanceMatrix.needsUpdate = true;
    }
  };
}
