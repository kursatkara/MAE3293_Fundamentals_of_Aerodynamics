/* ---------- duct flow by Bernoulli and continuity; plane potential flow: elementary flows, half-body, Rankine oval, circular cylinder with circulation ---------- */
/* Signs follow Anderson: a positive circulation is clockwise, and θ is measured counterclockwise from the +x axis (the rear of a body in a
   stream from the left). Every velocity is [u, v]. Needs no other script. */
const PF=(()=>{
  const TAU=2*Math.PI;
  /* one elementary flow at the origin; k = V∞ (uniform), Λ (source), Γ (vortex) or κ (doublet) */
  const elem={
    uniform:(k,x,y)=>({u:k,v:0,phi:k*x,psi:k*y}),
    source:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:a*x/q,v:a*y/q,phi:a*Math.log(q)/2,psi:a*Math.atan2(y,x)};},
    vortex:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:a*y/q,v:-a*x/q,phi:-a*Math.atan2(y,x),psi:a*Math.log(q)/2};},
    doublet:(k,x,y)=>{const q=x*x+y*y,a=k/TAU;return {u:-a*(x*x-y*y)/(q*q),v:-2*a*x*y/(q*q),phi:a*x/q,psi:-a*y/q};}};
  /* source Λ at the origin in a stream V along x and, when L > 0, a sink of equal strength at (L, 0). ψ (y >= 0) is zero on the body. */
  function body(V,Lam,L){
    const m=Lam/TAU,oval=L>0;
    const vel=(x,y)=>{const q=x*x+y*y;let u=V+m*x/q,v=m*y/q;if(oval){const X=x-L,p=X*X+y*y;u-=m*X/p;v-=m*y/p;}return [u,v];};
    const psi=(x,y)=>V*y-m*((oval?Math.atan2(y,x-L):Math.PI)-Math.atan2(y,x));
    const nose=oval?(L-Math.sqrt(L*L+4*m*L/V))/2:-m/V, tail=oval?L-nose:Infinity;
    const top=x=>{if(x<=nose||x>=tail)return 0;let a=1e-9,b=Lam/(2*V)+1e-6;for(let i=0;i<60;i++){const c=(a+b)/2;if(psi(x,c)<0)a=c;else b=c;}return (a+b)/2;};
    const line=(x,c)=>{let a=top(x),b=c/V+Lam/(2*V)+1e-6;for(let i=0;i<50;i++){const d=(a+b)/2;if(psi(x,d)<c)a=d;else b=d;}return (a+b)/2;};   // height of the streamline ψ = c > 0
    const cp=(x,y)=>{const [u,v]=vel(x,y);return 1-(u*u+v*v)/(V*V);};
    return {oval,m,vel,psi,nose,tail,top,line,cp,half:oval?top(L/2):Lam/(2*V)};}
  /* circular cylinder of radius R with circulation Γ */
  function cylinder(V,R,Gam){
    const k=Gam/TAU,g=Gam/(4*Math.PI*V*R);
    const vel=(x,y)=>{const q=x*x+y*y,a=R*R/(q*q);return [V*(1-a*(x*x-y*y))+k*y/q,-2*V*a*x*y-k*x/q];};
    const psi=(x,y)=>{const q=x*x+y*y;return V*y*(1-R*R/q)+k*Math.log(Math.sqrt(q)/R);};
    const vt=t=>-2*V*Math.sin(t)-k/R, cp=t=>1-Math.pow(vt(t)/V,2);
    const stag=g<1?[[-R*Math.sqrt(1-g*g),-R*g],[R*Math.sqrt(1-g*g),-R*g]]:[[0,-R*(g+Math.sqrt(g*g-1))]];   // on the surface, or the one in the flow
    return {g,vel,psi,vt,cp,stag,cl:Gam/(R*V)};}
  /* streamline from p by the classical Runge-Kutta method with steps of length h (h < 0: upstream) until stop(q) */
  function trace(vel,p,h,stop,max=4000){
    const dir=(x,y)=>{const [u,v]=vel(x,y),s=Math.hypot(u,v)||1e-12;return [u/s,v/s];};
    const pts=[p];let [x,y]=p;
    for(let i=0;i<max;i++){const a=dir(x,y),b=dir(x+h/2*a[0],y+h/2*a[1]),c=dir(x+h/2*b[0],y+h/2*b[1]),d=dir(x+h*c[0],y+h*c[1]);
      x+=h/6*(a[0]+2*b[0]+2*c[0]+d[0]);y+=h/6*(a[1]+2*b[1]+2*c[1]+d[1]);if(!isFinite(x+y))break;pts.push([x,y]);if(stop([x,y],i))break;}
    return pts;}
  /* circulation Γ = -∮V·ds, counterclockwise around a circle */
  function circulation(vel,xc,yc,s,n=720){let c=0;for(let i=0;i<n;i++){const t=TAU*(i+0.5)/n,[u,v]=vel(xc+s*Math.cos(t),yc+s*Math.sin(t));c-=(-u*Math.sin(t)+v*Math.cos(t))*s*TAU/n;}return c;}
  /* one-dimensional incompressible flow in a duct: pressure drop dp = p1 - p2 (N/m²), area ratio c = A1/A2 > 1, density rho.
     Station 1 is the wide section, station 2 the narrow one. */
  function duct(dp,c,rho){const V2=Math.sqrt(2*dp/(rho*(1-1/(c*c)))),V1=V2/c;return {V1,V2,q1:0.5*rho*V1*V1,q2:0.5*rho*V2*V2};}
  /* speed from the reading p0 - p of a Pitot-static tube */
  const pitot=(dp,rho)=>Math.sqrt(2*dp/rho);
  return {duct,pitot,elem,body,cylinder,trace,circulation};
})();
if(typeof module!=='undefined')module.exports=PF;
