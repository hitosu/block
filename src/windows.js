// Soft silhouettes on backlit curtains. Coordinates are in window heights.
export const residents = `
float silhouette(vec2 q, vec2 a, vec2 b, float r){
 vec2 ab=b-a;
 float t=clamp(dot(q-a,ab)/max(.00001,dot(ab,ab)),0.,1.);
 return 1.-smoothstep(r-.033,r+.042,length(q-a-t*ab));
}
float neighbor(vec2 q,float lean,float swing,float reach,float hair){
 vec2 shoulder=vec2(lean,.48);
 vec2 head=shoulder+vec2(.025+.45*lean,.156);
 float shape=silhouette(q,head,head+vec2(0,.052),.095);
 if(hair>.65)shape=max(shape,silhouette(q,head-vec2(.082,.016),head-vec2(.113,.19),.064));
 else if(hair>.36)shape=max(shape,silhouette(q,head+vec2(-.065,.078),head+vec2(-.094,.102),.059));
 shape=max(shape,silhouette(q,vec2(0.,-.07),shoulder,.132));
 vec2 elbow=shoulder+vec2(.09*swing+.14*reach,-.19+.13*reach);
 shape=max(shape,silhouette(q,shoulder,elbow,.061));
 return max(shape,silhouette(q,elbow,elbow+vec2(.105*swing+.106*reach,-.156+.32*reach),.049));
}
float resident(vec2 st,vec3 center,float time){
 float seed=fract(sin(dot(floor(center*2.),vec3(14.2,37.7,19.36)))*738.9);
 float cycle=time*(.038+.046*seed)+seed*27.;
 float t=fract(cycle);
 if(t>.89)return 1.;
 float sceneId=floor(7.*fract(seed*43.+floor(cycle)*.381966));
 float beat=time*(1.8+seed)+seed*81.;
 float side=mod(floor(cycle),2.)<1.?1.:-1.;
 vec2 p=vec2((st.x-.5)*side*1.7,st.y);
 float u=.5*(smoothstep(0.,.25,t)+smoothstep(.62,.89,t));
 float pause=smoothstep(.19,.25,t)*(1.-smoothstep(.62,.68,t));
 float lean=.028, reach=0., drop=0., other=0.;
 if(sceneId==0.){ // Cross without stopping.
  u=t/.89;
  pause=0.;
 }else if(sceneId==1.){ // Pick something up.
  lean+=.18*pause;
  drop=.33*pause;
 }else if(sceneId==2.){ // Reach up to a shelf.
  reach=pause*(.91+.09*sin(beat));
  drop=-.05*reach;
 }else if(sceneId==3.){ // Sit down and read.
  drop=.29*pause;
  lean+=pause*(.08+.026*sin(beat));
  reach=.47*pause;
 }else if(sceneId==4.){ // Two neighbors talking.
  u*=.78;
  reach=pause*(.42+.3*sin(beat));
  vec2 friendPos=vec2(-p.x+1.3-1.29*u,p.y)/.86;
  other=neighbor(friendPos,.04+.02*sin(beat),0.,pause*.45*(1.-sin(beat)),1.-seed)*.84;
 }else if(sceneId==5.){ // Look out and turn back.
  u=.56*(smoothstep(0.,.29,t)-smoothstep(.59,.89,t));
  lean+=pause*.06;
 }else{ // A cat walks along the sill.
  vec2 q=p-vec2(2.6*t/.89-1.3,.095+.008*sin(beat*6.));
  float cat=silhouette(q,vec2(-.09,0),vec2(.065,.012),.077);
  cat=max(cat,silhouette(q,vec2(.106,.054),vec2(.124,.075),.062));
  cat=max(cat,silhouette(q,vec2(.092,.091),vec2(.089,.159),.025));
  cat=max(cat,silhouette(q,vec2(-.13,0),vec2(-.22+.04*sin(beat),.211),.032));
  return 1.-cat*.68;
 }
 float stride=sin(u*34.)*(1.-pause);
 vec2 q=(p-vec2((u-.5)*2.6,0.))/(.86+.23*seed);
 q.y+=.028*abs(stride)+drop;
 float shape=neighbor(q,lean,stride,reach,fract(seed*13.));
 return 1.-max(shape,other)*(.48+.25*seed);
}`;
