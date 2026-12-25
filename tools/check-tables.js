#!/usr/bin/env node
/*
  Independent numerical checks of the shared gas-dynamics code (src/shared/core.js
  and src/shared/quasi1d.js) against Anderson's tables (App. A, B, C; gamma = 1.4),
  plus mass and momentum (Eq. 10.5) balances on the nozzle solutions used by the
  Chapter 10 explorer.  Run: npm run check  (exit code 1 on any failure)
*/
const C=require('../src/shared/core.js');global.nsFromMn=C.nsFromMn;global.thetaOf=C.thetaOf;global.nu=C.nu;global.betaMax=C.betaMax;
const N=require('../src/shared/quasi1d.js');const g=1.4;let bad=0;
const chk=(name,v,ref,tol)=>{const ok=Math.abs(v-ref)<=tol;if(!ok)bad++;console.log((ok?'ok  ':'BAD ')+name.padEnd(34),v.toFixed(5),'ref',ref);};
// App A
chk('M=2 p0/p',1/N.pp0(2,g),7.824,0.001);chk('M=2 T0/T',1/N.TT0(2,g),1.8,1e-6);chk('M=2 rho0/rho',1/N.rr0(2,g),4.347,0.001);chk('M=2 A/A*',N.AoAs(2,g),1.688,0.001);
chk('M=0.5 A/A*',N.AoAs(0.5,g),1.340,0.001);chk('M=3 A/A*',N.AoAs(3,g),4.235,0.001);chk('M=1 p*/p0',N.pp0(1,g),0.5283,0.0001);
chk('A/A*=1.688 sup root',N.Mfromarea(1.688,g,true),2.0,0.002);chk('A/A*=1.340 sub root',N.Mfromarea(1.340,g,false),0.5,0.002);
chk('Mfromp(1/7.824)',N.Mfromp(1/7.824,g),2.0,0.001);
// App B normal shock M=2
const s=N.NS(2,g);chk('NS M=2 p2/p1',s.p21,4.5,1e-6);chk('NS M=2 M2',s.M2,0.5774,0.0001);chk('NS M=2 p02/p01',s.p0r,0.7209,0.0001);chk('NS M=2 T2/T1',s.T21,1.687,0.001);chk('NS M=2 rho2/rho1',s.r21,2.667,0.001);
chk('NS M=3 p02/p01',N.NS(3,g).p0r,0.3283,0.0001);
// App C
chk('nu(2) deg',C.nu(2,g)*180/Math.PI,26.38,0.01);chk('nu(1.5) deg',C.nu(1.5,g)*180/Math.PI,11.91,0.01);chk('nu(10) deg',C.nu(10,g)*180/Math.PI,102.3,0.05);
// choked mass flow constant for air: mdot sqrt(T0)/(p0 A*) = 0.0404 (SI, R=287)
chk('mdot const air',Math.sqrt(1.4/287*Math.pow(2/2.4,2.4/0.4)),0.04042,0.00005);
// Fig 10.18/10.19
chk('Me=2.5 Ae/A*',N.AoAs(2.5,g),2.637,0.001);chk('Me=2.5 p0/pe',1/N.pp0(2.5,g),17.09,0.01);chk('Me=2.5 p2/p1',N.NS(2.5,g).p21,7.125,0.001);
chk('Fig 10.19 p0 (atm)',1/N.pp0(2.5,g)/N.NS(2.5,g).p21,2.40,0.005);
// Chapter 8: characteristic Mach number, Rayleigh Pitot formula (App. B), sonic ratios, standard atmosphere (App. D)
chk('M=3.5 M*',N.Mstar(3.5,g),2.064,0.001);chk('M->inf M*',N.Mstar(1e6,g),2.4495,0.0001);
chk('Pitot M=1 p02/p1',N.pitot(1,g),1.893,0.001);chk('Pitot M=2 p02/p1',N.pitot(2,g),5.640,0.001);chk('Pitot M=3 p02/p1',N.pitot(3,g),12.06,0.01);chk('Pitot M=8 p02/p1',N.pitot(8,g),82.87,0.01);
chk('NS M=5 T2/T1',N.NS(5,g).T21,5.800,0.001);chk('NS M=3 M2',N.NS(3,g).M2,0.4752,0.0001);chk('NS M=10 p02/p01',N.NS(10,g).p0r,0.003045,0.000002);
chk('T*/T0',N.TT0(1,g),0.8333,0.0001);chk('rho*/rho0',N.rr0(1,g),0.6339,0.0001);
const At=require('../src/shared/atmosphere.js');
chk('App D 5 km T',At.atm(5000).T,255.69,0.02);chk('App D 10 km T',At.atm(10000).T,223.26,0.02);chk('App D 25 km T',At.atm(25000).T,216.66,0.01);
chk('App D 5 km p/1e4',At.atm(5000).p/1e4,5.4048,0.003);chk('App D 25 km p/1e3',At.atm(25000).p/1e3,2.5273,0.006);chk('App D 10 km rho',At.atm(10000).rho,0.41351,0.0005);
// Potential flow (Chapter 3): the shared functions, the numbers in the text and examples of the lesson, and the integrals behind them
{const P=require('../src/shared/potential.js'),D=Math.PI/180,T=2*Math.PI,h=1e-5;let worst=0;
 for(const k of Object.keys(P.elem)) for(const [x,y] of [[1.3,0.7],[-0.8,1.1],[0.4,-1.6]]){const e=P.elem[k],o=e(5,x,y),d=(f,a,b)=>(e(5,x+a,y+b)[f]-e(5,x-a,y-b)[f])/(2*h);
  worst=Math.max(worst,Math.abs(d('phi',h,0)-o.u),Math.abs(d('phi',0,h)-o.v),Math.abs(d('psi',0,h)-o.u),Math.abs(d('psi',h,0)+o.v));}
 chk('elementary flows: V = grad phi = curl psi',worst,0,1e-6);
 {const d=998*9.81*0.12,t=P.duct(d,8,1.225),u=P.duct(d,2,1.225);chk('Example 1: p1 - p2',d,1174.8,0.05);chk('Example 1: V2',t.V2,44.14,0.005);chk('Example 1: V1',t.V1,5.52,0.005);chk('duct: Bernoulli',t.q2-t.q1,d,1e-9);chk('duct: Venturi (3) against (4)',Math.sqrt(2*d/(1.225*3)),u.V1,1e-9);
  chk('Example 1: V1 neglected, % low',100*(1-Math.sqrt(2*d/1.225)/t.V2),0.8,0.05);chk('Example 1: reading for 60 m/s, mm',0.5*1.225*3600*(1-1/64)/(998*9.81)*1000,221.7,0.05);chk('Example 1: M at 60 m/s',60/340.3,0.18,0.005);
  chk('Example 2: V',P.pitot(1800,0.9093),62.92,0.005);chk('Example 2: speed shown',P.pitot(1800,1.225),54.21,0.005);}
 const b=P.body(20,12,0);chk('half-body: nose',-b.nose,0.0955,5e-5);chk('half-body: V at the nose',b.vel(b.nose,0)[0],0,1e-9);chk('half-body: height at the source',b.top(0),0.15,1e-9);chk('half-body: Cp there',b.cp(0,b.top(0)),-4/Math.PI**2,1e-9);chk('half-body: far half-width',b.top(1e4),0.3,1e-4);
 let lo=[0,0];for(let t=1;t<179;t+=0.05){const r=12*(Math.PI-t*D)/(T*20*Math.sin(t*D)),c=b.cp(r*Math.cos(t*D),r*Math.sin(t*D));if(c<lo[0])lo=[c,t];}chk('half-body: lowest Cp',lo[0],-0.587,5e-4);chk('half-body: at theta (deg)',lo[1],63,0.1);
 const r=P.body(20,12,1);chk('Rankine oval: stagnation point',Math.hypot(...r.vel(r.nose,0),...r.vel(r.tail,0)),0,1e-9);chk('Rankine oval: length (20)',r.tail-r.nose,2*Math.sqrt(0.25+12/(T*20)),1e-9);chk('Rankine oval: h equation',12/(Math.PI*20)*Math.atan(1/(2*r.half)),r.half,1e-9);
 const near=P.body(20,12/0.01,0.01),R0=Math.sqrt(12/(T*20));chk('oval, L -> 0: radius of the cylinder (21)',near.half,R0,1e-4);
 const c=P.cylinder(30,0.2,40);chk('Example 7: stagnation angle',Math.asin(c.g)/D,32.0,0.05);chk('Example 7: lowest Cp',c.cp(Math.PI/2),-8.370,5e-4);chk('Example 7: cl',c.cl,6.667,5e-4);
 let cl=0,cd=0,eq=0;const N=3600;for(let i=0;i<N;i++){const t=T*(i+0.5)/N;cl-=c.cp(t)*Math.sin(t)*T/N/2;cd-=c.cp(t)*Math.cos(t)*T/N/2;const g=40/(T*0.2*30);eq=Math.max(eq,Math.abs(c.cp(t)-(1-(4*Math.sin(t)**2+4*g*Math.sin(t)+g*g))));}
 chk('cylinder: cl from the pressure integral (31)',cl,c.cl,1e-9);chk('cylinder: cd from the pressure integral',cd,0,1e-9);chk('cylinder: Cp against (30)',eq,0,1e-12);
 {const c0=P.cylinder(30,0.2,0),half=(a,b,g)=>{let s=0;for(let i=0;i<N;i++){const t=a+(b-a)*(i+0.5)/N;s-=c0.cp(t)*g(t)*(b-a)/N/2;}return s;},Q=Math.PI/2;chk('no circulation: cd',half(0,T,Math.cos),0,1e-9);chk('no circulation: cl',half(0,T,Math.sin),0,1e-9);chk('  cd of the front half',half(Q,3*Q,Math.cos),-1/3,1e-5);chk('  cd of the rear half',half(-Q,Q,Math.cos),1/3,1e-5);}
 const u=P.cylinder(1,1,6*Math.PI);chk('Gamma = 6 pi V R: r/R (28)',-u.stag[0][1],2.62,0.005);chk('  speed there',Math.hypot(...u.vel(...u.stag[0])),0,1e-9);
 const v=P.cylinder(1,1,6);chk('circulation: curve around the cylinder',P.circulation(v.vel,0.6,0.1,1.9),6,1e-6);chk('circulation: curve beside it',P.circulation(v.vel,2.6,0,1),0,1e-6);
 const w=500/(1.225*25),us=w/(T*0.15);chk('Example 8: Gamma',w,16.327,5e-4);chk('Example 8: rev/min',us/0.15*60/T,1103,1);}
// Oblique shocks (Section 9.2): classical values for air, limits, and two independent solution methods
const OD=Math.PI/180;
chk('M=2 theta_max deg',C.thetaMax(2,g)/OD,22.97,0.005);chk('M=2 beta at theta_max deg',C.betaMax(2,g)/OD,64.67,0.005);
chk('M->inf theta_max deg',C.thetaMax(1e6,g)/OD,45.58,0.005);
chk('theta->0 weak beta = mu, M=2',C.oblique(2,1e-9,g,false).beta/OD,30,1e-4);chk('theta->0 strong beta = 90, M=2',C.oblique(2,1e-9,g,true).beta/OD,90,1e-4);
{let worst=0,n=0,miss=0,rt=0;   // closed form (Rudd & Lewis 1998) vs bisection, both branches, and round trip theta(beta)
 for(const gg of [1.1,1.3,1.4,1.67]) for(let i=0;i<200;i++){const M=1.05+0.05*i,tm=C.thetaMax(M,gg);
  for(const f of [0.05,0.25,0.5,0.75,0.9,0.99,0.9999]){const th=f*tm,cf=C.obliqueClosed(M,th,gg);
   for(const strong of [false,true]){const b=C.oblique(M,th,gg,strong).beta,bc=strong?cf.strong:cf.weak;
    if(!isFinite(bc)){miss++;continue;} worst=Math.max(worst,Math.abs(bc-b)/OD);rt=Math.max(rt,Math.abs(C.thetaOf(M,b,gg)-th)/OD);n++;}}}
 chk('closed form vs bisection, max deg',worst,0,1e-6);chk('round trip theta(beta), max deg',rt,0,1e-9);
 if(miss){bad++;console.log('BAD closed form gave no pair of physical roots in',miss,'cases');}
 console.log('    ('+n+' oblique-shock solutions, gamma 1.1-1.67, M1 1.05-11, theta up to 0.9999 theta_max: largest differences '+worst.toExponential(1)+' and '+rt.toExponential(1)+' deg)');}
// Conical shocks (Section 13.6): NASA SP-3004 (J. L. Sims, 1964, cone of 2.5 deg), an independent solution (DOP853 with a root search for
// beta, relative tolerance 1e-12), limits, both branches, and the residuals of continuity and momentum
Object.assign(global,{shockFromBeta:C.shockFromBeta,T0T:C.T0T});
const K=require('../src/shared/conical.js');
for(const [M,p] of [[2,1.0302014],[3,1.0575531],[5,1.1305648]])chk('SP-3004 cone 2.5 deg, M='+M+' pc/p1',K.coneShock(M,2.5*OD,g).pc1,p,0.0001);
for(const [gg,M,t,b,Mc,p] of [[1.4,2,2.5,30.00577,1.98084,1.03024],[1.4,2.35,10,26.73672,2.14683,1.37394],[1.4,2,20,37.79594,1.56774,1.91153],[1.4,4,20,26.48511,2.88898,4.00618],[1.4,1.5,10,42.66603,1.37484,1.19501],[1.4,6,45,52.79380,1.57967,28.08121],[1.4,1.2,2,56.44458,1.19255,1.00975],[1.3,3,20,29.24455,2.37855,2.65154]]){
  const r=K.coneShock(M,t*OD,gg),n='cone '+t+' deg, M='+M+', gamma='+gg;chk(n+' beta',r.beta/OD,b,2e-5);chk(n+' Mc',r.Mc,Mc,2e-5);chk(n+' pc/p1',r.pc1/p,1,1e-5);}
chk('M=2 largest cone deg',K.coneMax(2,g).cone/OD,40.69,0.005);chk('M->inf largest cone deg',K.coneMax(1e5,g).cone/OD,57.686,0.001);
{let worst=0,cont=0,order=0,n=0;
 for(const gg of [1.1,1.3,1.4,1.67])for(const M of [1.05,1.2,1.5,2,3,5,10,20,50]){const m=K.coneMax(M,gg);
  for(const q of [0.1,0.3,0.6,0.9,0.99,0.9999])for(const strong of [false,true]){const t=q*m.cone,r=K.coneShock(M,t,gg,strong,true);n++;
   worst=Math.max(worst,Math.abs(r.cone-t)/OD);if(strong!==(r.beta>m.beta)||!(r.pc1>=r.shock.p21&&r.Mc<=r.shock.M2+1e-9))order++;
   // mass between the shock and the surface: rho v_t sin t from the shock changes by the integral of -2 rho v_r sin t
   const rho=(a,b)=>Math.pow(1-a*a-b*b,1/(gg-1));let I=0;const P=r.path,F=x=>2*rho(x[1],x[2])*x[1]*Math.sin(x[0]);for(let i=1;i<P.length;i++)I+=(F(P[i])+F(P[i-1]))/2*(P[i-1][0]-P[i][0]);
   const s=P[0],lhs=-rho(s[1],s[2])*s[2]*Math.sin(s[0]);cont=Math.max(cont,Math.abs(lhs-I)/lhs);}}
 chk('cone angle of the solution, max deg',worst,0,1e-6);chk('mass balance shock to surface, max relative',cont,0,3e-4);
 if(order){bad++;console.log('BAD order of cone solutions in',order,'cases');}
 console.log('    ('+n+' conical-shock solutions, gamma 1.1-1.67, M1 1.05-50: largest differences '+worst.toExponential(1)+' deg and '+cont.toExponential(1)+' in mass)');}
console.log(bad?bad+' table checks FAILED':'all table checks pass');
// Momentum (Eq. 10.5) balance on nozzle profiles: mdot u_e + p_e A_e - mdot u_i - p_i A_i = int p dA
function Ax(x,Ae){const XT=0.3,AI=3;return x<=XT?1+(AI-1)*(1-Math.cos(Math.PI*(XT-x)/XT))/2:1+(Ae-1)*(1-Math.cos(Math.PI*(x-XT)/(1-XT)))/2;}
let worst=0;
for(const Ae of [1.5,2,3,5]) for(const pb of [0.98,0.9,0.8,0.6,0.4,0.2,0.05]){
  const st=N.nozzle(Ae,pb,g);if(st.regime==='none')continue;
  const pts=[];const n=4001;
  for(let i=0;i<n;i++){const x=i/(n-1),A=Ax(x,Ae);let M,p;
    if(st.regime==='subsonic'){M=N.Mfromarea(A/st.Astar,g,false);p=N.pp0(M,g);}
    else if(x<=0.3||st.regime==='choked-subsonic'){M=N.Mfromarea(A,g,false);p=N.pp0(M,g);}
    else if(st.regime==='shock-inside'){if(A<st.As){M=N.Mfromarea(A,g,true);p=N.pp0(M,g);}else{M=N.Mfromarea(A/st.A2s,g,false);p=st.p02*N.pp0(M,g);}}
    else {M=N.Mfromarea(A,g,true);p=N.pp0(M,g);}
    pts.push({A,M,p,T:N.TT0(M,g)});}
  // nondimensional: p/p0, rho u^2 = gamma p M^2
  const imp=P=>(P.p*(1+g*P.M*P.M))*P.A;  // (p + rho u^2) A
  let I=0;for(let i=1;i<n;i++)I+=(pts[i].p+pts[i-1].p)/2*(pts[i].A-pts[i-1].A);
  const lhs=imp(pts[n-1])-imp(pts[0]);const err=Math.abs(lhs-I)/Math.max(1e-9,Math.abs(imp(pts[0])));
  worst=Math.max(worst,err);
  // mass: rho u A / (rho0 a0 At) = (p/p0)/(T/T0)*M*sqrt(T/T0)*A, constant
  const mf=P=>P.p/P.T*P.M*Math.sqrt(P.T)*P.A;const mspread=Math.abs(mf(pts[n-1])-mf(pts[0]))/mf(pts[0]);
  if(err>1e-4||mspread>1e-6){bad++;console.log('BALANCE',Ae,pb,st.regime,err.toExponential(2),mspread.toExponential(2));}
  // exit pressure match for subsonic exits
  if(['subsonic','shock-inside'].includes(st.regime)&&Math.abs(pts[n-1].p-pb)>1e-6){bad++;console.log('EXIT p mismatch',Ae,pb,pts[n-1].p);}
}
console.log('worst momentum residual (Eq. 10.5), relative:',worst.toExponential(2));
process.exit(bad?1:0);
