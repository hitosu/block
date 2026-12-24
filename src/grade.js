import { atmosphere } from "./atmosphere.js";
import * as T from "three";

// Sample a mip pyramid for a soft, wide halo around luminous surfaces.
export function grade(shared, vents) {
  const target = new T.WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: 2,
  });
  const air = atmosphere(target, shared, vents);
  const pass = new T.Scene();
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new T.ShaderMaterial({
    uniforms: {
      doubling: { value: 0 },
      strength: { value: 0 },
      time: shared.time,
      flash: shared.flash,
      mist: { value: air.texture },
      view: { value: target.texture },
    },
    vertexShader: `varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st;
  uniform sampler2D view,mist;
  uniform float strength,doubling,time,flash;
  vec2 uvView;
  vec3 glow(float lod){
   vec3 c=textureLod(view,uvView,lod).rgb;
   return max(c-.26,0.);
  }
  void main(){
   uvView=st;
   vec2 p=st-.5;
   if(strength>0.) {
     float sway=sin(.91*time)+.35*sin(1.71*time);
     float roll=.029*strength*sway;
     uvView=.5+mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p*
       (1.-strength*(.055+.014*sin(time*1.37)));
     uvView+=strength*vec2(.007*sin(1.8*time+5.*p.y),.005*cos(time+6.*p.x));
   }
   vec3 c=textureLod(view,uvView,0.).rgb;
   if(doubling>0.) {
     vec2 offset=doubling*vec2(.012+.005*sin(time*1.3),.003*cos(time));
     vec3 ghost=textureLod(view,uvView+offset,1.).rgb;
     c=mix(c,ghost,doubling*.36);
     c.r=mix(c.r,textureLod(view,uvView-.32*offset,0.).r,.6*doubling);
   }
   vec3 b=glow(2.)*.19+glow(4.)*.38+glow(5.)*.48+glow(6.)*.49;
   c=c*.95+b*(1.-c*.76);
   vec4 volume=texture2D(mist,uvView); c=c*(1.-volume.a)+volume.rgb;
   c=mix(c,vec3(dot(c,vec3(.26,.59,.15))),.14);
   c*=vec3(.98,1.,1.04)*(1.05-.63*dot(st-.5,st-.5));
   c+=flash*vec3(.085,.115,.17)*(.3+c);
   float film=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   gl_FragColor=vec4(c+(film-.5)*.022,1.);
  }`,
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return {
    target,
    finish(gl, camera, ventWind) {
      mat.uniforms.doubling.value = camera.userData.drinks?.double ?? 0;
      mat.uniforms.strength.value = camera.userData.drinks?.strength ?? 0;
      air.render(gl, camera, ventWind);
      gl.setRenderTarget(null);
      gl.render(pass, lens);
    },
  };
}
