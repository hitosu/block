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
void main(){
 vec3 endPoint=surface()-cameraPosition;
 float limit=min(42.,length(endPoint));
 vec3 ray=normalize(endPoint);
 float stepSize=limit/18.;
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
   density*=1.-smoothstep(4.,10.,p.y);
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
const vec3 radius=vec3(1.38,1.66,1.38);
void main(){
 vec3 delta=surface()-cameraPosition;
 vec3 ray=normalize(delta);
 vec3 a=(cameraPosition-source-vec3(0.,1.38,0.))/radius;
 vec3 b=ray/radius;
 float q=dot(a,b),r=dot(b,b),h=q*q-r*(dot(a,a)-1.);
 if(h<=0.)discard;
 float start=max(0.,(-q-sqrt(h))/r);
 float stop=min(length(delta),(-q+sqrt(h))/r);
 if(stop<=start)discard;
 float dt=(stop-start)/20.;
 float seed=dot(source.xz,vec2(2.721,3.625));
 float strength=.68+.29*sin(seed+time*1.37)+.15*sin(time*2.1-seed);
 float t=start+dt*jitter();
 vec4 sum=vec4(0.);
 for(int i=0;i<20;i++){
  vec3 p=cameraPosition+ray*t;
  t+=dt;
  vec3 local=p-source;
  float y=local.y;
  if(y<0.)continue;
  float age=y/2.95;
  vec3 uv=local*vec3(.56,.42,.56)-vec3(time*.048,time*.283,0.)+seed;
  float twist=vapor(uv*.61);
  vec2 bend=vec2(.22+.27*sin(seed+y*2.9-time*1.2),.28*cos(seed+y*2.-time))*(.17+y*.44);
  vec2 radial=local.xz-bend-(twist-.5)*(.22+y*.49);
  float width=.115+.24*y+.15*exp(-y*6.);
  float shape=dot(radial,radial)/(width*width);
  if(shape>3.)continue;
  float n=vapor(uv+(twist-.5)*.33);
  float detail=vapor(uv*2.65+vec3(time*.054,0.,time*.06));
  float billow=smoothstep(.29,.69,n*.72+detail*.28);
  float density=exp(-1.52*shape)*(.22+billow*2.6)*(1.-smoothstep(.19,.98,age));
  density*=smoothstep(0.,.14,y)*strength*smoothstep(.06,.62,t);
  float opacity=1.-exp(-density*dt*1.24);
  vec3 light=lighting(p).rgb;
  vec3 tint=vec3(.48,.56,.67)+.59*light+.19*(detail-.42);
  sum+=vec4(tint,1.)*opacity*(1.-sum.a);
 }
 gl_FragColor=sum;
}`;

export function atmosphere(target, shared, vents) {
  target.depthTexture = new T.DepthTexture(1, 1);
  const buffer = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const uniforms = {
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
  void main(){
   source=instanceMatrix[3].xyz;
   vec3 p=source+vec3(0.,1.38,0.)+position*vec3(1.48,1.76,1.48);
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
  plumes.frustumCulled = false;
  scene.add(plumes);
  const m = new T.Matrix4(),
    frustum = new T.Frustum(),
    sphere = new T.Sphere(new T.Vector3(), 1.78);
  return {
    texture: buffer.texture,
    render(gl, camera) {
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
      for (const p of vents)
        if (
          p.distanceToSquared(camera.position) < 34 ** 2 &&
          frustum.intersectsSphere(
            sphere.set(sphere.center.set(p.x, 1.39, p.z), 1.78),
          )
        )
          plumes.setMatrixAt(
            plumes.count++,
            m.makeTranslation(p.x, 0.012, p.z),
          );
      plumes.instanceMatrix.needsUpdate = true;
      gl.setRenderTarget(buffer);
      gl.render(scene, camera);
    },
  };
}
