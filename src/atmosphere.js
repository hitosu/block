import * as T from "three";

// Tileable value noise. Precompute the octaves once, then advect the
// resulting density volume in world space instead of scrolling a screen mask.
function turbulence() {
  const n = 64,
    data = new Uint8Array(n ** 3);
  let seed = 197;
  for (let m = 4; m <= 32; m *= 2) {
    const samples = Float32Array.from(
      { length: m ** 3 },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    );
    const smooth = (x) => x * x * (3 - 2 * x);
    const mix = (a, b, t) => a + (b - a) * t;
    const at = (x, y, z) => samples[(x % m) + m * ((y % m) + m * (z % m))];
    const step = m / n;
    for (let z = 0; z < n; z++)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const i = Math.floor(x * step),
            j = Math.floor(y * step),
            k = Math.floor(z * step);
          const u = smooth(x * step - i),
            v = smooth(y * step - j),
            w = smooth(z * step - k);
          const row = (b, c) => mix(at(i, b, c), at(i + 1, b, c), u);
          const slice = (c) => mix(row(j, c), row(j + 1, c), v);
          data[x + n * (y + n * z)] += Math.floor(
            mix(slice(k), slice(k + 1), w) *
              [124, 70, 39, 21][Math.log2(m) - 2],
          );
        }
  }
  const tex = new T.Data3DTexture(data, n, n, n);
  tex.format = T.RedFormat;
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const volume = `
uniform highp sampler3D cloud;
uniform highp sampler3D field;
uniform highp sampler2D depthMap;
uniform mat4 unproject;
uniform vec2 resolution;
uniform float time;
float vapor(vec3 q){return texture(cloud,q).r;}
vec4 lighting(vec3 q){
 return texture(field,(q+vec3(40.25,.25,54.25))/vec3(80.,20.,108.));
}
vec3 surface(){
 vec2 uv=gl_FragCoord.xy/resolution;
 float d=texture(depthMap,uv).r;
 vec4 world=unproject*vec4(2.*uv-1.,2.*d-1.,1.);
 return world.xyz/world.w;
}
float jitter(){
 return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
}
`;

const fog =
  volume +
  `
uniform float mistAmount;
void main(){
 vec3 endPoint=surface()-cameraPosition;
 float limit=min(42.,length(endPoint));
 vec3 ray=normalize(endPoint);
 float stepSize=limit/18.;
 float damp=.45+4.75*mistAmount;
 vec3 samplePos=cameraPosition+ray*(stepSize*jitter());
 vec4 sum=vec4(0.);
 for(int i=0;i<18;i++){
   vec3 p=samplePos;
   samplePos+=ray*stepSize;
   if(p.y>10.||p.y<0.)break;
   vec2 lanes=abs(mod(p.xz+16.,32.)-16.);
   float outside=1.-smoothstep(3.4,5.,min(lanes.x,lanes.y));
   float cloudiness=vapor(p*vec3(.054,.137,.054)+time*vec3(-.012,.002,.004));
   float drift=smoothstep(.23,.74,cloudiness);
   vec4 light=lighting(p);
   float low=exp(-1.8*p.y);
   float density=(.0025+.008*drift+.038*low*drift)*outside;
   density*=(1.-smoothstep(4.,10.,p.y))*damp;
   float scatter=(1.-sum.a)*stepSize*density;
   vec3 color=vec3(.43,.54,.67)+light.rgb*vec3(.89,.72,.68);
   sum+=vec4(color,1.)*scatter;
   sum.rgb+=vec3(1.,.86,.64)*light.a*stepSize*(.018+.053*drift);
 }
 gl_FragColor=sum;
}`;

// Integrate only inside the ellipsoid around each active drain. Intersect
// the view ray with opaque geometry first so smoke can wrap around feet.
const steam =
  volume +
  `
varying vec3 source;
varying vec2 drift;
const vec3 radius=vec3(1.38,1.66,1.38);
void main(){
 vec3 delta=surface()-cameraPosition;
 vec3 ray=normalize(delta);
 // Trace in the same leaning volume as the bounding mesh.
 vec3 origin=cameraPosition-source;
 origin.xz-=drift*origin.y;
 vec3 a=(origin-vec3(0.,1.38,0.))/radius;
 vec3 b=ray;
 b.xz-=drift*ray.y;
 b/=radius;
 float q=dot(a,b),r=dot(b,b),h=q*q-r*(dot(a,a)-1.);
 if(h<=0.)discard;
 float start=max(0.,(-q-sqrt(h))/r);
 float stop=min(length(delta),(-q+sqrt(h))/r);
 if(stop<=start)discard;
 // Spend extra samples only on nearby plumes.
 int steps=start<6.?30:18;
 float dt=(stop-start)/float(steps);
 float seed=dot(source.xz,vec2(2.721,3.625));
 float t=start+dt*jitter();
 vec4 sum=vec4(0.);
 for(int i=0;i<steps;i++){
  vec3 p=cameraPosition+ray*t;
  t+=dt;
  vec3 local=p-source;
  float y=local.y;
  if(y<=0.||y>2.91)continue;
  // A narrow jet rises first. Older steam travels further downwind.
  float lift=y*(1.-exp(-1.65*y));
  float flutter=.12*sin(seed+2.6*(time-y*.78));
  vec2 offset=local.xz-drift*lift*(1.+flutter);
  offset-=vec2(-drift.y,drift.x)*lift*.09*sin(seed+3.5*y-time*2.1);
  float width=.15+.225*y+.07*exp(-y*8.);
  if(length(offset)>2.5*width)continue;
  float rising=y-time*.79;
  vec3 uv=vec3(offset.x,rising,offset.y)*vec3(.52,.36,.52)+fract(seed);
  vec2 curl=vec2(vapor(uv*.65),vapor(uv*.65+.47))-.5;
  vec2 radial=offset-curl*(.14+y*.62);
  float shape=dot(radial,radial)/(width*width);
  if(shape>3.6)continue;
  uv.xz+=.32*curl;
  float n=vapor(uv);
  float detail=vapor(uv*2.73+vec3(.038*time,0.,-.031*time));
  float cloudiness=.71*n+.29*detail;
  float billow=smoothstep(.27,.68,cloudiness-.052*shape);
  float pulse=.84+.22*sin(seed+1.91*rising)+.13*sin(3.1*rising-seed);
  float mist=1.-smoothstep(.32,2.9,y);
  float density=exp(-1.18*shape)*(.29*mist+3.2*billow)*mist*pulse;
  density*=smoothstep(0.,.06,y)*smoothstep(.06,.58,t);
  density*=1.-smoothstep(1.06,1.36,length(local.xz-drift*y));
  float opacity=1.-exp(-density*dt);
  vec4 light=lighting(p);
  vec3 tint=vec3(.51,.59,.69)+.69*light.rgb+vec3(.23,.18,.12)*light.a;
  tint*=1.07-.23*billow+.28*(detail-.45);
  sum+=vec4(tint,1.)*opacity*(1.-sum.a);
 }
 gl_FragColor=sum;
}`;

export function atmosphere(target, shared, vents) {
  target.depthTexture = new T.DepthTexture(1, 1);
  const buffer = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
    mistAmount: shared.mistAmount,
    field: shared.field,
    time: shared.time,
    cloud: { value: turbulence() },
    depthMap: { value: target.depthTexture },
    resolution: { value: new T.Vector2() },
    unproject: { value: new T.Matrix4() },
  };
  const scene = new T.Scene();
  const air = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: fog,
      depthWrite: false,
      depthTest: false,
    }),
  );
  air.frustumCulled = false;
  scene.add(air);
  const plumes = new T.InstancedMesh(
    new T.SphereGeometry(1, 14, 12),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 source;
varying vec2 drift;
  attribute vec2 breeze;
  void main(){
   drift=.72*breeze/(1.+.39*length(breeze));
   source=instanceMatrix[3].xyz;
   vec3 p=source+vec3(0.,1.38,0.)+position*vec3(1.48,1.76,1.48);
   p.xz+=drift*(p.y-source.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
      fragmentShader: steam,
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
      transparent: true,
      premultipliedAlpha: true,
    }),
    vents.length,
  );
  const breeze = new T.InstancedBufferAttribute(
    new Float32Array(vents.length * 2),
    2,
  );
  plumes.geometry.setAttribute("breeze", breeze);
  const currents = new WeakMap(),
    sample = new T.Vector2();
  let lastTime = 0;
  plumes.frustumCulled = false;
  scene.add(plumes);
  const m = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere(new T.Vector3(), 1.78);
  return {
    texture: buffer.texture,
    render(gl, camera, ventWind) {
      const w = Math.ceil(target.width * 0.5),
        h = Math.ceil(target.height * 0.5);
      buffer.setSize(w, h);
      uniforms.resolution.value.set(w, h);
      uniforms.unproject.value.multiplyMatrices(
        camera.matrixWorld,
        camera.projectionMatrixInverse,
      );
      plumes.count = 0;
      frustum.setFromProjectionMatrix(
        m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      );
      const now = shared.time.value;
      const response = 1 - Math.exp(-Math.max(0, now - lastTime) * 2.8);
      lastTime = now;
      for (const p of vents) {
        ventWind(p, sample);
        let drift = currents.get(p);
        if (!drift) currents.set(p, (drift = sample.clone()));
        else drift.lerp(sample, response);
        if (
          p.distanceToSquared(camera.position) < 34 ** 2 &&
          frustum.intersectsSphere(
            sphere.set(sphere.center.set(p.x, 1.39, p.z), 3.65),
          )
        ) {
          breeze.setXY(plumes.count, drift.x, drift.y);
          plumes.setMatrixAt(
            plumes.count++,
            m.makeTranslation(p.x, 0.012, p.z),
          );
        }
      }
      breeze.needsUpdate = plumes.instanceMatrix.needsUpdate = true;
      gl.setRenderTarget(buffer);
      gl.render(scene, camera);
    },
  };
}
