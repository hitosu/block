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
    uniforms: { mist: { value: air.texture }, view: { value: target.texture } },
    vertexShader: `varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st;
  uniform sampler2D view,mist;
  vec3 glow(float lod){
   vec3 c=textureLod(view,st,lod).rgb;
   return max(c-.26,0.);
  }
  void main(){
   vec3 c=textureLod(view,st,0.).rgb;
   vec3 b=glow(2.)*.19+glow(4.)*.38+glow(5.)*.48+glow(6.)*.49;
   c=c*.95+b*(1.-c*.76);
   vec4 volume=texture2D(mist,st); c=c*(1.-volume.a)+volume.rgb;
   c=mix(c,vec3(dot(c,vec3(.26,.59,.15))),.14);
   c*=vec3(.98,1.,1.04)*(1.05-.63*dot(st-.5,st-.5));
   float film=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   gl_FragColor=vec4(c+(film-.5)*.022,1.);
  }`,
  });
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return {
    target,
    finish(gl, camera, ventWind) {
      air.render(gl, camera, ventWind);
      gl.setRenderTarget(null);
      gl.render(pass, lens);
    },
  };
}
