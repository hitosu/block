import { weather } from "./weather.js";
import { handGame } from "./handGame.js";
import { roomActions } from "./roomActions.js";
import { cameras } from "./instruments.js";
import { sewerRat } from "./rat.js";
import { setSeed } from "./routes.js";
import { streetWind } from "./wind.js";
import { showroom } from "./showpieces.js";
import { vinylDisplays } from "./vinyl.js";
import { printRoom } from "./workshops.js";
import { salonMirror } from "./salonMirror.js";
import { displays } from "./exhibits.js";
import { arcadeDisplays } from "./arcade.js";
import { isWalker, roster, spriteMaps } from "./cast.js";
import facades from "./assets/surfaces-facades.png";
import shutters from "./assets/surfaces-shutters.png";
import skyline from "./assets/condos.png";
import surfaces from "./assets/surfaces.png";
import skyArt from "./assets/clouds.png";
import { smallProps } from "./props.js";
import machineURL from "./assets/machines.png";
import { signAtlas, resetShops, shops, brightness } from "./shops.js";
import { population } from "./life.js";
import { residents } from "./windows.js";
import { grade } from "./grade.js";
import * as T from "three";
import { atlas, checkpointArt, rand } from "./art.js";
import { district, gates, lights, vents, walls } from "./district.js";

// Bake overlapping light sources into a half-meter irradiance grid.
function bake() {
  const w = 160,
    h = 40,
    d = 216;
  const data = new Uint8Array(w * h * d * 4);
  for (const { p, color, r, s, glow } of lights) {
    const X = p.x * 2 + w / 2,
      Y = p.y * 2,
      Z = p.z * 2 + d / 2,
      R = 2 * r;
    for (let z = Math.max(0, Math.floor(Z - R)); z <= Z + R && z < d; z++)
      for (let y = Math.max(0, Math.floor(Y - R)); y <= Y + R && y < h; y++)
        for (let x = Math.max(0, Math.floor(X - R)); x <= X + R && x < w; x++) {
          const f = 1 - Math.hypot(x - X, y - Y, z - Z) / R;
          if (f <= 0) continue;
          let i = 4 * (x + w * (y + h * z));
          if (glow === 4.6 && Y > y) {
            const depth = (Y - y) / 2;
            const spread = Math.hypot(X - x, Z - z) / (1 + depth * 0.94);
            data[i + 3] = Math.round(
              255 *
                Math.exp(-spread * spread * 1.8) *
                Math.max(0, 1 - depth / 5.4),
            );
          }
          const power = f * f * s * 198;
          for (const c of color) {
            data[i] = Math.min(255, data[i] + power * c * c);
            i++;
          }
        }
  }
  const t = new T.Data3DTexture(data, w, h, d);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const distanceHaze = `
vec3 distanceHaze(vec3 c,vec3 p){
 float d=length(p-cameraPosition);
 float density=.008+.09*mistAmount;
 float f=1.-exp(-density*max(0.,d-5.));
 return mix(c,mix(vec3(.33,.43,.54),vec3(.13,.18,.29),smoothstep(7.,55.,p.y)),f);
}
`;

// Standalone shop meshes, screens and effects bypass the city shaders.
// Use the final projected vertex so instancing, billboards and animation
// agree with the main view and its mirrored camera.
function fogSceneMaterials(scene, mistAmount) {
  const seen = new Set();
  function apply(material) {
    if (!material?.depthTest || seen.has(material)) return;
    seen.add(material);
    if (material.fragmentShader?.includes("mistAmount")) return;
    const additive = material.blending === T.AdditiveBlending;
    material.customProgramCacheKey = () => "city-haze-" + additive;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.mistAmount = mistAmount;
      shader.vertexShader = `
        varying vec3 hazePosition;
        #define main objectVertex
        ${shader.vertexShader}
        #undef main
        void main(){
          objectVertex();
          vec3 eye=vec3(gl_Position.x/projectionMatrix[0][0],
                        gl_Position.y/projectionMatrix[1][1],-gl_Position.w);
          hazePosition=cameraPosition+eye*mat3(viewMatrix);
        }`;
      shader.fragmentShader = `
        varying vec3 hazePosition;
        uniform float mistAmount;
        ${distanceHaze}
        #define main objectFragment
        ${shader.fragmentShader}
        #undef main
        void main(){
          objectFragment();
          gl_FragColor.rgb=distanceHaze(gl_FragColor.rgb,hazePosition);
          ${additive ? "gl_FragColor.rgb-=distanceHaze(vec3(0.),hazePosition);" : ""}
        }`;
    };
  }
  scene.traverse(({ material }) => {
    if (Array.isArray(material)) material.forEach(apply);
    else apply(material);
  });
}

const common = `
uniform highp sampler3D field;
uniform sampler2D grain,surfaces,facades,shutters;
vec3 surfaceColor(float id,vec2 q){
 vec2 cell=vec2(mod(id,3.),2.-floor(id/3.));
 vec2 repeatUV=1.-abs(mod(q,2.)-1.);
 vec3 tex=texture2D(surfaces,(cell+.024+.952*repeatUV)/3.).rgb;
 float avg=id==0.? .58:id==1.?.32:id==2.?.42:id==3.?.34:id==4.?.24:id==5.?.34:id==6.?.32:.48;
 return clamp((tex-.04)/avg,vec3(.22),vec3(1.85));
}
uniform float time,intensity,mistAmount;
varying vec3 p;
float noise(vec2 q){return texture2D(grain,q/256.).r;}
float fb(vec2 q){return .55*noise(q)+.28*noise(q*2.3)+.17*noise(q*6.4);}
vec3 irradiance(vec3 a){
 return texture(field,(a+vec3(40.25,.25,54.25))/vec3(80.,20.,108.)).rgb;
}
${distanceHaze}
vec3 haze(vec3 c){return distanceHaze(c,p);}
`;
const facade = `
uniform sampler2D art,signs,machines;uniform float glowLevel[72];
varying vec3 center;
${residents}
varying vec4 ink;
varying vec2 st;
varying vec3 n;
varying float front;
void main(){
 float id=ink.a;
 vec3 c=ink.rgb;
 vec2 q=vec2(p.x+p.z,p.y);
 if(abs(n.y)>.5)q=p.xz;
 float age=fb(q*vec2(4.,.6))*.38+.64+noise(q*39.)*.21;
 float shade=.58+.25*n.y+.13*n.x+.08*n.z;
 vec3 light=irradiance(p+n*.18);
 if(id==-3.){
  vec2 joint=smoothstep(vec2(.0),vec2(.026),fract(p.xz*vec2(.75,1.)));
  age*=.68+.32*joint.x*joint.y;
  shade*=.68;
 }
 if(id<=-10.||id==-3.){
   float mat=id==-3.?7.:-10.-id;
   vec2 coords=abs(n.y)>.53?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
   if(mat==8.)coords=p.xz;
   float span=mat==3.?1.7:mat==4.?.63:mat==1.?2.3:mat==8.?2.5:3.8;
   vec3 tex;
   if(mat>=10.){
    float idx=floor(mat-10.+.5);
    vec2 tile=vec2(mod(idx,4.),3.-floor(idx*.25));
    // Use a continuous horizontal phase around interior corners.
    vec2 wallUV=abs(n.y)>.53?coords:vec2(p.x+p.z,p.y-.09);
    // Keep the first vertical repeat above every shop ceiling. The painted
    // atlas has uneven borders, particularly on the brick and tile rows.
    float pitch=max(3.12,2.7+.29*mod(idx,5.));
    vec2 repeatUV=1.-abs(mod(wallUV/pitch,2.)-1.);
    vec3 sampleColor=texture2D(facades,(tile+.085+.83*repeatUV)*.25).rgb;
    tex=clamp((sampleColor-.13)*2.48,vec3(.22),vec3(2.35));
   }else tex=surfaceColor(mat,coords/span);
   c*=mix(vec3(1.),tex,mat==4.?.55:.85);
   age*=1.12;
 }
 float lit=0.;
 if(id>=240.){
   float idx=id-240.;
   vec2 cell=vec2(mod(idx,4.),3.-floor(idx/4.));
   c=front>.9?texture2D(shutters,(cell+.014+.972*st)*.25).rgb*.79:vec3(.1);
 }else if(id>=220.){
  float tile=id-220.;
  vec2 uv=(vec2(mod(tile,2.),1.-floor(tile*.5))+.01+st*.98)*.5;
  c=texture2D(machines,uv).rgb;
  lit=.68+.39*smoothstep(.43,.53,st.y);
 }else if(id>=32.){
  float tile=id-32.;
  vec2 uv=st;
  if(tile<144.&&mod(tile,2.)>.5)uv=vec2(st.y,1.-st.x);
  vec2 a=(vec2(mod(tile,8.),floor(tile/8.))+.012+.976*vec2(uv.x,1.-uv.y))/vec2(8.,24.);
  c=front>.9?texture2D(signs,vec2(a.x,1.-a.y)).rgb:vec3(.065);
  lit=tile>=144.?1.:1.19*glowLevel[int(tile*.5)];
 }else if(id>=0.&&(front>.9||id==27.)){
  vec2 uv=st;
  if(id>=10.&&id<20.)uv=vec2(st.y,1.-st.x);
  vec2 a=(vec2(mod(id,4.),floor(id/4.))+.009+.982*vec2(uv.x,1.-uv.y))/vec2(4.,8.);
  c*=texture2D(art,vec2(a.x,1.-a.y)).rgb;
  if(id>=20.&&id<=24.&&center.y>4.&&ink.r>.5)c*=resident(st,center,time);
  lit=id==27.?1.15:(id==25.||id==28.?0.:id<20.?1.03:.85);
 }
 if(id==-2.)lit=1.;
 if(id==-6.){
   // Wrap the paper grain and the bamboo hoops around the lathed shade.
   vec2 paper=st*vec2(256.,112.);
   float fiber=fb(paper*vec2(.7,2.2))-.5;
   float cloud=fb(paper*.09)-.5;
   float turn=st.y*20.;
   float ring=abs(fract(turn+.5)-.5);
   float aa=min(.22,fwidth(turn));
   float hoop=(1.-smoothstep(.025,.065+aa,ring))*(1.-smoothstep(.08,.22,aa));
   float facing=abs(dot(normalize(n),normalize(cameraPosition-p)));
   float core=sin(3.141593*st.y)*facing;
   c=mix(c,vec3(1.,.84,.56),.52*core*core);
   lit=(.46+.94*core)*(.98+.23*fiber+.17*cloud-.29*hoop);
 }
 if(id==-5.){
   lit=1.;
   c*=.74+.15*sin(247.*p.y)+.12*sin(20.*p.y+time*1.5);
   c+=.18*pow(max(0.,dot(normalize(n),normalize(cameraPosition-p))),9.);
 }
 if(id==-4.){
   float center=pow(max(0.,dot(normalize(cameraPosition-p),normalize(n))),2.);
   lit=1.;c=mix(vec3(.84,.125,.074),vec3(1.,.71,.32),center);
 }
 vec2 lane=abs(mod(p.xz+16.,32.)-16.);
 float curb=min(lane.x,lane.y);
 float ao=.52+.48*smoothstep(.08,1.1,p.y);
 if(id==-3.)ao=1.-.79*smoothstep(3.5,4.94,curb);
 float eaves=smoothstep(2.1,2.86,p.y)*(1.-smoothstep(2.96,3.3,p.y));
 vec3 result=(c*age*(shade+light*1.27)+light*.19)*ao*(1.-.55*eaves);
 if(lit>0.)result=c*lit;
 gl_FragColor=vec4(haze(result),1.);
}`;
const street = `
uniform sampler2D reflection;
// One jittered impact per cell, entirely in street coordinates.
vec2 rings(vec2 q, float pool, float dist){
 if(intensity<=0. || dist>10. || pool<.04) return vec2(0.);
 vec2 grid=q*2.05;
 vec2 cell=floor(grid);
 float cycle=time*1.45+textureLod(grain,(cell+.5)/256.,0.).r;
 vec3 h=fract(vec3(cell,floor(cycle))*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 h=fract((h.xxy+h.yzz)*h.zyx);
 float chance=intensity*(.25+.75*intensity);
 if(h.z>=chance) return vec2(0.);
 vec2 delta=fract(grid)-.5-(h.xy-.5)*.45;
 float t=fract(cycle);
 float x=length(delta)-.24*t;
 float wave=max(0.,1.-abs(x)*37.)-.48*max(0.,1.-abs(x+.05)*34.);
 float fade=pool*(1.-smoothstep(5.,10.,dist))*smoothstep(0.,.12,t)*(1.-t);
 return vec2(wave*fade*smoothstep(0.,.015,chance-h.z),delta.y);
}
uniform vec2 size;
void main(){
 vec2 q=p.xz;
 float dist=length(p-cameraPosition);
 float wet=fb(q*1.32)+.14*noise(q*14.);
 float pool=smoothstep(.49,.65,wet);
 float grit=noise(q*85.);
 vec2 uv=gl_FragCoord.xy/size;
 uv.y=1.-uv.y;
 float ripple=(noise(q*vec2(4.,48.)+time*.66)-.5)*intensity;
 float bump=fb(q*vec2(6.,24.))-.5;
 float amp=(1.-.79*pool)*min(1.,11./dist);
 uv+=vec2(bump*.046,(bump*.28+ripple*.052))*amp;
 vec2 ring=rings(q,pool,dist);
 if(intensity>1.) ring.x+=rings(q+vec2(4.67,2.39),pool,dist).x*smoothstep(1.,2.6,intensity);
 uv.y+=ring.x*ring.y*.15;
 vec3 refl=vec3(0.);
 for(int i=-3;i<=3;i++)refl+=texture2D(reflection,uv+vec2(0.,float(i)*amp*.014)).rgb/7.;
 vec2 lanes=abs(mod(q+16.,32.)-16.);
 float dash=step(lanes.x,.066)*step(mod(q.y+1.,4.),1.38)*step(4.,abs(lanes.y-16.));
 float cross=step(lanes.x,2.7)*step(abs(lanes.y-10.),.92)*step(mod(q.x+.18,.72),.34);
 float edge=step(abs(lanes.x-2.84),.037)*step(5.,abs(lanes.y-16.));
 vec3 base=vec3(.084,.104,.15)*(.68+grit*.6+wet*.39)+irradiance(p)*.35;
 base+=(dash+cross+edge)*(.14+.29*grit)*smoothstep(.26,.52,wet);
 vec3 asphalt=surfaceColor(6.,q/4.2);
 base*=mix(vec3(1.),asphalt,.81);
 pool*=clamp(asphalt.g+.14,.35,1.);
 vec3 c=mix(haze(base),refl,.16+pool*.47)+refl*refl*.48;
 c+=ring.x*(vec3(.16,.21,.26)+refl*.55);
 gl_FragColor=vec4(c,1.);
}`;
// Reconstruct only nearby poses. Keep separate pools so a crowd cannot
// displace the shopkeeper in front of the camera.
function characterDetails(gl, staff = false) {
  const slots = [];
  const sheet = { value: null },
    rect = { value: new T.Vector4() };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { sheet, rect },
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 v;
      uniform sampler2D sheet;
      uniform vec4 rect;
      void main(){
        vec2 stepUV=1./vec2(textureSize(sheet,0));
        vec2 uv=rect.xy+v*rect.zw;
        vec2 f=fract(uv/stepUV-.5);
        uv+=(smoothstep(0.,1.,f)-f)*stepUV*.55;
        vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
        vec4 c=texture2D(sheet,uv);
        vec4 blur=.25*(texture2D(sheet,uv+dx)+texture2D(sheet,uv-dx)
                     +texture2D(sheet,uv+dy)+texture2D(sheet,uv-dy));
        // Limit contrast at ink edges and preserve premultiplied alpha.
        vec3 detail=clamp((c.rgb-blur.rgb)*.65,vec3(-.075),vec3(.075));
        gl_FragColor=vec4(clamp(c.rgb+detail*min(c.a,blur.a),0.,c.a),c.a);
      }`,
    }),
  );
  quad.frustumCulled = false;
  const view = new T.Camera();
  const limit = staff ? 4 : 8;
  const height = staff ? 864 : 576;
  const width = staff ? 768 : 384;
  return (actors, camera) => {
    let used = 0;
    for (const actor of actors) {
      if (
        !actor.visible ||
        actor.position.distanceToSquared(camera.position) > 16
      )
        continue;
      const u = actor.material.uniforms,
        source = u.sheet.value,
        frame = u.rect.value;
      if (
        !source?.image ||
        (!staff && source !== roster[actor.userData.resident].map) ||
        source.image.height * Math.abs(frame.w) >= (staff ? height : 500)
      )
        continue;
      const slot = (slots[used++] ??= {
        target: new T.WebGLRenderTarget(width, height, {
          depthBuffer: false,
          generateMipmaps: staff,
          minFilter: staff ? T.LinearMipmapLinearFilter : T.LinearFilter,
        }),
        frame: new T.Vector4(),
      });
      if (slot.source !== source || !slot.frame.equals(frame)) {
        slot.source = sheet.value = source;
        rect.value.copy(frame);
        slot.frame.copy(frame);
        gl.setRenderTarget(slot.target);
        gl.render(quad, view);
      }
      u.sheet.value = slot.target.texture;
      frame.set(0, 0, 1, 1);
      if (used === limit) break;
    }
  };
}

export function renderer(progress) {
  const gl = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  document.body.append(gl.domElement);
  const detail = characterDetails(gl);
  const staffDetail = characterDetails(gl, true);
  T.Cache.enabled = true;
  const camera = new T.PerspectiveCamera(68, 1, 0.042, 190);
  const mirror = camera.clone(),
    rt = new T.WebGLRenderTarget(1, 1);
  const tex = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => rand() * 255),
    256,
    256,
    T.RedFormat,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const forecast = weather();
  const uniforms = {
    intensity: { value: 0.48 },
    mistAmount: { value: 0.1 },
    flash: { value: 0 },
    direction: { value: 0 },
    grain: { value: tex },
    facades: { value: new T.TextureLoader().load(facades) },
    shutters: { value: new T.TextureLoader().load(shutters) },
    surfaces: { value: new T.TextureLoader().load(surfaces) },
    condos: { value: new T.TextureLoader().load(skyline) },
    panorama: { value: new T.TextureLoader().load(skyArt) },
    machines: { value: new T.TextureLoader().load(machineURL) },
    art: { value: atlas() },
    signs: { value: null },
    glowLevel: { value: new Float32Array(72) },
    time: { value: 0 },
    field: { value: null },
    reflection: { value: rt.texture },
    size: { value: new T.Vector2() },
  };
  const resetArt = checkpointArt();
  const engine = buildScene(progress);
  const { target, finish } = grade(uniforms, vents);
  function resize() {
    const { clientWidth: width, clientHeight: height } = document.body;
    gl.setPixelRatio(Math.min(1.5, devicePixelRatio, 1800 / width));
    gl.setSize(width, height);
    gl.getDrawingBufferSize(uniforms.size.value);
    target.setSize(uniforms.size.value.x, uniforms.size.value.y);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    rt.setSize(Math.floor(width * 0.58), Math.floor(height * 0.58));
  }
  resize();
  new ResizeObserver(resize).observe(document.body);
  engine.changeBlock = async (code) => {
    // Retain compiled programs until the new materials have used them.
    const materials = releaseScene(engine.scene, uniforms);
    setSeed(code);
    resetShops();
    resetArt();
    Object.assign(engine, buildScene());
    await engine.ready;
    pendingDisposal = materials;
  };
  let pendingDisposal;
  return engine;

  function buildScene(progress) {
    const scene = new T.Scene();
    function shader(v, f, options = {}) {
      return new T.ShaderMaterial({
        uniforms,
        vertexShader: "varying vec3 p;" + v,
        fragmentShader: common + f,
        ...options,
      });
    }
    const vertex =
      "void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}";
    const cull = district(
      scene,
      shader(
        `
 attribute vec4 paint; varying vec3 center;
 varying vec4 ink;varying vec2 st;varying vec3 n;varying float front;
 void main(){
  center=instanceMatrix[3].xyz;st=uv;ink=paint;n=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);front=normal.z;
  p=(instanceMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
        facade,
        { side: T.DoubleSide },
      ),
      shader(
        vertex,
        "uniform vec3 cableColor; void main(){ gl_FragColor=vec4(haze(cableColor),1.); }",
        {
          uniforms: {
            mistAmount: uniforms.mistAmount,
            cableColor: { value: new T.Color(0x171a27) },
          },
        },
      ),
    );
    uniforms.signs.value = signAtlas(gates);
    uniforms.surfaces.value.anisotropy = 4;
    uniforms.facades.value.anisotropy = 4;
    const drawProps = smallProps(scene, uniforms, common);
    const rat = sewerRat(scene, vents, walls);
    const blow = streetWind(scene, walls, shader);
    uniforms.field.value = bake();
    const road = new T.Mesh(
      new T.PlaneGeometry(240, 240),
      shader(vertex, street),
    );
    road.rotation.x = -Math.PI / 2;
    scene.add(road);
    const sky = new T.Mesh(
      new T.SphereGeometry(160, 32, 24),
      shader(
        vertex,
        `
 uniform sampler2D panorama,condos;
 uniform float flash,direction;
 float bolt(float x,float y){
   float offset=.15*(fb(vec2(y*9.,direction*33.))-.5)
     +.025*(noise(vec2(y*121.,direction*61.))-.5);
   float r=abs(x-offset);
   return .86*(1.-smoothstep(.0007,.0032,r))+.35*exp(-r*78.);
 }
 // Project onto three concentric panoramas. Each band has independent parallax.
 vec3 city(vec3 base,vec3 d,float radius,float high,float top,float bottom,float rotation){
  vec2 v=normalize(d.xz);
  vec2 o=cameraPosition.xz;
  float b=dot(o,v);
  float t=sqrt(radius*radius-dot(o,o)+b*b)-b;
  vec2 hit=o+t*v;
  float y=(cameraPosition.y+t*d.y/max(.001,length(d.xz)))/high;
  if(y>=1.)return base;
  float x=1.-abs(mod(atan(hit.x,-hit.y)/3.141593+rotation,2.)-1.);
  vec4 towers=texture2D(condos,vec2(x,1.-mix(bottom,top,max(y,0.))));
  return mix(base,towers.rgb*.83+vec3(.022,.031,.042),towers.a);
 }
 void main(){
  vec3 d=normalize(p-cameraPosition);
  vec3 moon=normalize(vec3(.022,.55,-1.));
  float r=length(d-moon);
  float h=asin(clamp(d.y,0.,1.))*.63662;
  // Stereographic cap keeps cloud scale finite at the zenith.
  float wind=time*.00565487;
  vec2 cap=mat2(cos(wind),sin(wind),-sin(wind),cos(wind))*d.xz/(1.+abs(d.y));
  vec3 sky=texture2D(panorama,vec2(.52,.55)+cap*vec2(.53,.96)).rgb;
  if(d.y<.92){
   float u=atan(d.x,-d.z)/6.2831853+time*.0009;
   float longitude=1.-abs(mod(u*2.+.5,2.)-1.);
   vec3 horizon=texture2D(panorama,vec2(longitude,.03+.95*h)).rgb;
   sky=mix(horizon,sky,smoothstep(.63,.92,d.y));
  }
  sky*=.74;
  sky+=vec3(.16,.19,.24)*exp(-6.*h);
  sky+=vec3(.26,.39,.57)*exp(-9.*r);
  float rock=fb(d.xy*94.)*.19+fb(d.xy*270.)*.11;
  sky=mix(sky,vec3(.97,1.02,1.1)-rock*1.49,1.-smoothstep(.046,.048,r));
  if(flash>0.){
    vec2 axis=vec2(sin(direction),-cos(direction));
    float facing=dot(axis,d.xz);
    float x=dot(vec2(-axis.y,axis.x),d.xz);
    float y=d.y;
    float light=.35+.65*max(facing,0.);
    if(facing>0. && abs(x)<.42 && y>.12 && y<.98){
      float stroke=bolt(x+.16*(y-.6),y);
      stroke+=.57*bolt(x+.16*(y-.6)+max(0.,.71-y)*.63,y)*smoothstep(.41,.65,y);
      light+=stroke*2.*smoothstep(.12,.38,y)*(1.-smoothstep(.86,.98,y));
    }
    sky+=flash*light*vec3(.45,.58,.91);
  }
  if(d.y<.85){
  sky=city(sky,d,350.,169.,.004,.302,.56);
  sky=city(sky,d,194.,86.,.317,.615,1.28);
  sky=city(sky,d,109.,32.,.631,.995,.25);
  }
  float veil=smoothstep(.05,1.,mistAmount)*(1.-smoothstep(.12,.88,d.y));
  gl_FragColor=vec4(mix(sky,vec3(.28,.37,.48),veil*.93),1.);
 }`,
        { side: T.BackSide, depthWrite: false },
      ),
    );
    scene.add(sky);
    // Surface halos. The light shafts are integrated in the atmosphere pass.
    const sprites = [];
    for (const { p, color, glow, s } of lights)
      if (glow) sprites.push([...p, glow, ...color, s * 0.56]);
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
    const buffer = new T.InstancedInterleavedBuffer(
      new Float32Array(sprites.flat()),
      8,
    );
    for (const [name, k, n] of [
      ["spot", 0, 4],
      ["tint", 4, 4],
    ])
      g.setAttribute(name, new T.InterleavedBufferAttribute(buffer, n, k));
    g.instanceCount = sprites.length;
    const halos = new T.Mesh(
      g,
      shader(
        `
 uniform float time;
 attribute vec4 spot,tint;
 varying vec4 color;varying vec2 v;
 void main(){
  p=spot.xyz;v=uv-.5;color=tint;
  float scale=spot.w;
  vec4 a=viewMatrix*vec4(p,1.);
  a.xy+=position.xy*scale;
  gl_Position=projectionMatrix*a;
 }`,
        `
 varying vec4 color;varying vec2 v;
 void main(){
  float r=length(v);
  gl_FragColor=vec4(color.rgb,color.a*pow(max(0.,1.-2.*r),2.1)*exp(-(.019+.09*mistAmount)*distance(p,cameraPosition)));
 }`,
        { transparent: true, blending: T.AdditiveBlending, depthWrite: false },
      ),
    );
    halos.frustumCulled = false;
    scene.add(halos);
    const frustum = new T.Frustum(),
      matrix = new T.Matrix4(),
      sphere = new T.Sphere();
    function renderView(view) {
      view.updateMatrixWorld();
      frustum.setFromProjectionMatrix(
        matrix.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse),
      );
      drawProps(view, frustum);
      const count = cull(view, frustum);
      if (view === camera) gl.domElement.dataset.drawn = count;
      g.instanceCount = 0;
      for (const a of sprites) {
        sphere.center.fromArray(a);
        sphere.radius = a[3] * 0.72;
        if (frustum.intersectsSphere(sphere))
          buffer.array.set(a, 8 * g.instanceCount++);
      }
      buffer.needsUpdate = true;
      gl.render(scene, view);
    }
    // A small plan of the fabric awnings keeps streaks off sheltered people.
    const cover = new Uint8Array(640 * 864);
    for (const shop of shops) {
      if (!shop.awning) continue;
      const n = shop.normal;
      for (let i = -26; i <= 26; i++)
        for (let j = 0; j <= 8; j++) {
          const x = Math.floor(320 + 8 * shop.origin.x + n.z * i + n.x * j);
          const z = Math.floor(432 + 8 * shop.origin.z - n.x * i + n.z * j);
          cover[z * 640 + x] = 255;
        }
    }
    const canopy = new T.DataTexture(cover, 640, 864, T.RedFormat);
    canopy.needsUpdate = true;
    const drops = new T.BufferGeometry();
    const points = [];
    for (let i = 0; i < 15340; i++) {
      const x = rand() * 28,
        y = rand() * 12,
        z = rand() * 28;
      points.push(x, y, z, x, y, z);
    }
    drops.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const rain = new T.LineSegments(
      drops,
      shader(
        `
 uniform float time;
 uniform float intensity;
 varying float visibility;
 void main(){
 float threshold=float(gl_VertexID/2)/5900.;
 visibility=smoothstep(0.,min(.12,.012+threshold*.32),intensity-threshold);
 p=vec3(float(gl_VertexID%2))*vec3(.014,.10+.16*min(intensity,1.6),0.)+mod(position-vec3(time*.61,time*9.,0.)-cameraPosition,vec3(28.,12.,28.))+cameraPosition-vec3(14.,4.,14.);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
        `uniform sampler2D canopy; varying float visibility; void main(){
        if(p.y<2.67 && texture2D(canopy,p.xz/vec2(80.,108.)+.5).r>.5)discard;
        if(min(abs(mod(p.x+16.,32.)-16.),abs(mod(p.z+16.,32.)-16.))>5. && p.y<3.1)discard;
        gl_FragColor=vec4(vec3(.63,.77,.9)+irradiance(p),visibility*(.058+.092*min(intensity,1.9)));}`,
        { transparent: true, depthWrite: false },
      ),
    );
    rain.material.uniforms = { ...uniforms, canopy: { value: canopy } };
    rain.frustumCulled = false;
    scene.add(rain);
    for (const shop of shops) if (shop.mirror) salonMirror(scene, shop);
    const lenses = cameras(shops, camera);
    const show = showroom(scene, shops);
    const updatePress = printRoom(scene, shops);
    const updateVinyl = vinylDisplays(scene, shops);
    const updateExhibits = displays(scene, shops);
    const screens = arcadeDisplays(scene, shops);
    const animate = population(scene, uniforms, common);
    const armShop = shops.find((s) => s.duelPoint);
    if (armShop) armShop.duel = handGame(scene, armShop);
    const rooms = roomActions(scene, shops, gates);
    scene.userData.activities = rooms.targets;
    fogSceneMaterials(scene, uniforms.mistAmount);
    const walkers = scene.children.filter((o) => isWalker(o.userData.resident));
    const staff = scene.children.filter((o) => o.userData.owner !== undefined);
    // All TextureLoader requests were issued in this same task. Wait for the
    // separate canvas atlases too before exposing any gameplay.
    // Weight completed stages, including GPU upload and the first render.
    progress?.(75);
    const manager = T.DefaultLoadingManager;
    const texturesReady = new Promise((resolve, reject) => {
      manager.onProgress = (_, loaded, total) =>
        progress?.(75 + (13 * loaded) / total);
      manager.onLoad = () => {
        manager.onProgress = manager.onError = manager.onLoad = undefined;
        resolve();
      };
      manager.onError = () => reject(new Error("Texture loading failed"));
    });
    const ready = Promise.all([
      texturesReady,
      uniforms.signs.value.userData.ready,
    ]).then(async () => {
      if (!progress) return;
      progress(88);
      let uploaded = 0,
        lastPaint = performance.now();
      for (const texture of spriteMaps.values()) {
        gl.initTexture(texture);
        uploaded++;
        if (progress && performance.now() - lastPaint >= 16) {
          progress(88 + (10 * uploaded) / spriteMaps.size);
          await new Promise(requestAnimationFrame);
          lastPaint = performance.now();
        }
      }
      progress?.(98);
    });
    return {
      camera,
      canvas: gl.domElement,
      scene,
      animate,
      ready,
      draw(t) {
        const storm = forecast(t);
        camera.userData.weather = storm;
        uniforms.intensity.value = storm.rain;
        uniforms.mistAmount.value = storm.fog;
        uniforms.flash.value = storm.flash;
        uniforms.direction.value = storm.direction;
        drops.setDrawRange(0, 2 * Math.round(5900 * storm.rain));
        rooms.update();
        lenses.before();
        screens(t);
        updateExhibits(camera, t);
        updateVinyl(camera, t);
        updatePress(camera, t);
        show(camera, t);
        animate(camera, t);
        armShop?.duel.update(camera);
        rat(camera, t);
        const ventWind = blow(camera.position, t);
        detail(walkers, camera);
        staffDetail(staff, camera);
        for (const shop of shops)
          uniforms.glowLevel.value[shop.id] = brightness(shop, t);
        uniforms.time.value = t;
        sky.position.copy(camera.position);
        mirror.copy(camera);
        mirror.position.y *= -1;
        mirror.rotation.x *= -1;
        road.visible = rain.visible = false;
        gl.setRenderTarget(rt);
        renderView(mirror);
        road.visible = true;
        rain.visible = true;
        gl.setRenderTarget(target);
        renderView(camera);
        finish(gl, camera, ventWind);
        lenses.after(gl.domElement);
        if (pendingDisposal) {
          for (const material of pendingDisposal) material.dispose();
          pendingDisposal = null;
        }
      },
    };
  }
}

// Keep the renderer, postprocessing targets and shared atlases across doors.
function releaseScene(scene, uniforms) {
  const keep = new Set(spriteMaps.values());
  for (const [key, { value }] of Object.entries(uniforms))
    if (key !== "field" && key !== "signs" && value?.isTexture) keep.add(value);
  const resources = new Set([uniforms.signs.value, uniforms.field.value]);
  const materials = new Set();
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) resources.add(obj);
    if (obj.geometry && !obj.isSprite) resources.add(obj.geometry);
    if (!obj.material) return;
    for (const mat of [obj.material].flat()) {
      materials.add(mat);
      if (mat.map) resources.add(mat.map);
      if (mat.matcap) resources.add(mat.matcap);
      for (const { value } of Object.values(mat.uniforms || {}))
        if (value?.isTexture && !value.isRenderTargetTexture)
          resources.add(value);
    }
  });
  for (const resource of resources) if (!keep.has(resource)) resource.dispose();
  return materials;
}
