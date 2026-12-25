/* ---------- conical shock: the Taylor-Maccoll equation for a right circular cone at zero angle of attack (needs core.js) ----------
   Everything is constant along rays from the vertex, so the flow depends only on the angle t from the axis. Velocities are in parts of
   the maximum speed: vr along the ray, vt = d(vr)/dt across it, positive away from the axis. The march starts behind an oblique shock
   of angle b and goes toward the axis until vt = 0: that ray is the surface of the cone. Angles in radians.
   Behind a shock that is nearly a Mach wave the velocity changes in a layer about as thin as b - mu (the denominator of tmSlope is then
   close to zero), so the steps start at a small part of b - mu and grow with the distance from the shock. */
function tmSlope(t,vr,vt,g){const a=(g-1)/2*(1-vr*vr-vt*vt);return (vt*vt*vr-a*(2*vr+vt/Math.tan(t)))/(a-vt*vt);}
function tmStep(t,vr,vt,h,g){ // fourth-order Runge-Kutta
  const k1=tmSlope(t,vr,vt,g),v2=vt+h/2*k1,k2=tmSlope(t+h/2,vr+h/2*vt,v2,g),v3=vt+h/2*k2,k3=tmSlope(t+h/2,vr+h/2*v2,v3,g),v4=vt+h*k3,k4=tmSlope(t+h,vr+h*v3,v4,g);
  return [vr+h/6*(vt+2*v2+2*v3+v4),vt+h/6*(k1+2*k2+2*k3+k4)];}
const vOfM=(M,g)=>1/Math.sqrt(1+2/((g-1)*M*M)), MofV=(v,g)=>Math.sqrt(2/(g-1)*v*v/(1-v*v));
/* the cone whose shock has the angle b at Mach M; path = [t, vr, vt] from the shock to the surface when keep is true */
function coneFromBeta(M,b,g,keep){
  const s=shockFromBeta(M,b,g),v=vOfM(s.M2,g);let t=b,vr=v*Math.cos(b-s.theta),vt=-v*Math.sin(b-s.theta);const path=keep?[[t,vr,vt]]:null,e=b-Math.asin(1/M);
  if(e<1e-14)return {beta:b,cone:0,Mc:M,shock:s,path}; // a Mach wave: no cone
  for(let i=0;i<4000;i++){
    let h=-Math.min(b/150,0.02*t,0.08*(b-t)+0.04*e),n=tmStep(t,vr,vt,h,g);
    if(n[1]>=0){let lo=0,hi=h;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(tmStep(t,vr,vt,m,g)[1]<0)lo=m;else hi=m;}n=tmStep(t,vr,vt,hi,g);t+=hi;vr=n[0];vt=0;if(path)path.push([t,vr,0]);break;}
    t+=h;[vr,vt]=n;if(path)path.push([t,vr,vt]);if(t<1e-6)break;}
  return {beta:b,cone:t,Mc:MofV(vr,g),shock:s,path};}
/* [vr, vt] on the ray t of a solution that kept its path */
function coneAt(r,t){const p=r.path;let i=0,j=p.length-1;while(j-i>1){const m=(i+j)>>1;if(p[m][0]>t)i=m;else j=m;}
  const a=p[i],b=p[j],q=b[0]===a[0]?0:Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return [a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q];}
/* largest cone angle with an attached shock, and its shock angle, by golden-section search */
const coneMaxOf={};
function coneMax(M,g){const key=M+'|'+g;if(coneMaxOf[key])return coneMaxOf[key];
  const q=(Math.sqrt(5)-1)/2,F=b=>coneFromBeta(M,b,g).cone;let a=Math.asin(1/M)+1e-9,b=Math.PI/2-1e-9,c=b-q*(b-a),d=a+q*(b-a),fc=F(c),fd=F(d);
  for(let i=0;i<48;i++){if(fc>fd){b=d;d=c;fd=fc;c=b-q*(b-a);fc=F(c);}else{a=c;c=d;fc=fd;d=a+q*(b-a);fd=F(d);}}
  const o={beta:(a+b)/2,cone:F((a+b)/2)},k=Object.keys(coneMaxOf);if(k.length>400)delete coneMaxOf[k[0]];return (coneMaxOf[key]=o);}
/* all properties from a solution: behind the shock (2) and on the surface (c), in parts of the free stream (1) */
function coneState(r,M,g){const s=r.shock,T=T0T(s.M2,g)/T0T(r.Mc,g),T1=s.T21*T,p1=s.p21*Math.pow(T,g/(g-1));
  return Object.assign(r,{M1:M,Tc1:T1,pc1:p1,rc1:p1/T1,p0r:s.p0r,pc2:p1/s.p21,cp:2/(g*M*M)*(p1-1)});}
/* the shock on a cone of half-angle tc, weak or strong solution; {type:'detached'} when none is attached */
function coneShock(M,tc,g,strong,keep){
  const m=coneMax(M,g);if(tc>m.cone+1e-10)return {type:'detached',M1:M,cone:tc,max:m};
  let lo=strong?m.beta:Math.asin(1/M),hi=strong?Math.PI/2:m.beta;
  for(let i=0;i<46;i++){const b=(lo+hi)/2;if((coneFromBeta(M,b,g).cone<tc)!==!!strong)lo=b;else hi=b;}
  return Object.assign(coneState(coneFromBeta(M,(lo+hi)/2,g,keep),M,g),{type:'cone',max:m});}
/* node: */ if(typeof module!=='undefined') module.exports={tmSlope,tmStep,coneFromBeta,coneAt,coneMax,coneState,coneShock,vOfM,MofV};
