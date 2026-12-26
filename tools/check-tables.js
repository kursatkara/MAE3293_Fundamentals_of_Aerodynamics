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
// Airfoils (Chapter 4): thin airfoil theory against numerical integration of its own equations, the panel method against the exact Joukowski
// solution and the separate panel method of the playgrounds, and the numbers in the text and examples of the lesson
{const A=require('../src/shared/airfoil.js'),P=require('../src/shared/potential.js'),D=Math.PI/180,pi=Math.PI;
 const I=(fn,a=0,b=pi,n=20000)=>{let s=0;for(let i=0;i<n;i++)s+=fn(a+(b-a)*(i+0.5)/n);return s*(b-a)/n;},split=(tp,fn)=>I(fn,0,tp)+I(fn,tp,pi);
 const F=A.naca(0.02,0.4,0.12),T=A.thin(4*D,0.02,0.4,400),s=t=>F.slope((1-Math.cos(t))/2),sp=fn=>split(T.tp,fn);
 chk('thin: A0 by quadrature',T.A[0],4*D-sp(s)/pi,1e-7);for(const n of [1,2,7])chk('thin: A'+n+' by quadrature',T.A[n],2/pi*sp(t=>s(t)*Math.cos(n*t)),1e-7);
 chk('thin: alpha L=0 by (16)',T.a0,-sp(t=>s(t)*(Math.cos(t)-1))/pi,1e-7);chk('thin: slope of the camber line',(F.zc(0.7001)-F.zc(0.6999))/2e-4,F.slope(0.7),1e-9);
 chk('thin: cl from the circulation',I(t=>T.gamma(t)*Math.sin(t),0,pi,4000),T.cl,1e-4);chk('thin: cm,le from the load',-I(t=>T.gamma(t)*(1-Math.cos(t))/2*Math.sin(t),0,pi,4000),T.cmle,1e-4);
 {let worst=0;const n=40000;for(const x0 of [0.7,1.1,1.9,2.6]){let v=0;for(let i=0;i<n;i++){const t=pi*(i+0.5)/n;v+=(T.gamma(t)*Math.sin(t)-T.gamma(x0)*Math.sin(x0))/(Math.cos(t)-Math.cos(x0));}worst=Math.max(worst,Math.abs(v/n/2-(4*D-s(x0))));}
  chk('thin: camber line is a streamline (8)',worst,0,2e-3);}   // the principal value of ∫dθ/(cos θ - cos θ0) is zero
 chk('Example 5: integral of the slope',sp(s),0.0141,5e-5);chk('Example 5: theta_p',T.tp,1.3694,5e-5);chk('Example 5: alpha L=0',T.a0/D,-2.077,5e-4);chk('Example 5: cl',T.cl,0.6664,5e-5);chk('Example 5: cm,c/4',T.cm,-0.0531,5e-5);chk('Example 5: xcp',T.xcp,0.3297,5e-5);
 {const p=A.thin(0,0.02,0.5);chk('Example 4: alpha L=0 = -2h/c',p.a0,-0.04,1e-9);chk('Example 4: cm = -pi h/c',p.cm,-0.02*pi,1e-9);chk('  per percent of camber: deg',-0.02/D,-1.15,0.005);chk('  cl',4*pi*0.01,0.126,5e-4);chk('  cm',-pi*0.01,-0.031,5e-4);chk('preset: zero lift at -4.15 deg',A.thin(0,0.04,0.4).a0/D,-4.15,0.005);}
 {const q=0.5*1.225*3600,L=q*1.5*0.65;chk('Example 1: L',L,2149.9,0.05);chk('Example 1: Gamma',L/(1.225*60),29.25,1e-9);chk('Example 1: Re/1e6',1.225*60*1.5/1.789e-5/1e6,6.163,5e-4);chk('Example 1: xcp (m)',1.5*(0.25+0.05/0.65),0.490,5e-4);
  chk('Example 2: angle (deg)',29.25/(2*pi*15)/60/D,0.296,5e-4);chk('Example 3: L',2*pi*4*D*1531.25*2,1343.4,0.05);chk('Example 3: pl - pu',1.225*50*2*4*D*50*1.5/Math.sin(pi/3),740.6,0.05);chk('Example 3: lift of the front half',0.5+1/pi,0.82,0.005);
  chk('Example 6: xac/c',0.25-0.006/0.84,0.2429,5e-5);chk('Example 6: cm,ac at both points',-0.049+0.02*(-0.006/0.84),-0.043+0.86*(-0.006/0.84),1e-9);
  const g=[3/8,1/8];chk('Example 7: first condition',4*g[0]-4*g[1],1,1e-12);chk('Example 7: second condition',4/3*g[0]+4*g[1],1,1e-12);chk('Example 7: xcp/c',(g[0]/8+5*g[1]/8)/(g[0]+g[1]),0.25,1e-12);}
 for(const [e,h] of [[0.1,0],[0.1,0.1]]){const J=A.joukowski(e,h,5*D,1,P.cylinder),o=[];for(let i=0;i<=300;i++){const t=J.te-2*pi*i/300;o.push(J.foil(J.a*Math.cos(t),J.a*Math.sin(t)));}
  chk('Joukowski h='+h+': panels against exact, cl ratio',A.panels(o).at(5*D).cl/J.cl,1,0.01);
  const n=J.speed(J.te+1e-4);chk('  speed at the cusp',J.edge,n,2e-3);}
 {const rd=f=>require('fs').readFileSync(__dirname+'/../src/shared/'+f,'utf8').split('\n').filter(l=>!/module\.exports/.test(l)).join('\n'),Play=new Function(['core.js','quasi1d.js','figures.js'].map(rd).join('\n')+'\nreturn Play;')();
  const C=Play.calc,mine=(m,p,t,a)=>A.panels(A.naca(m,p,t).outline(140)).at(a*D);
  for(const [code,m,p,t] of [['0012',0,0.4,0.12],['2412',0.02,0.4,0.12],['6409',0.06,0.4,0.09]])for(const a of [0,5]){const q=C.panels(code,a*D),r=mine(m,p,t,a);chk('panels '+code+' at '+a+' deg: cl against figures.js',r.cl,q.clGamma,1e-6);let w=0;r.mid.forEach((z,i)=>{w=Math.max(w,Math.abs(z.cp-q.pts[i].cp));});chk('  Cp, largest difference',w,0,1e-6);}}
 {const B=A.panels(A.naca(0,0.4,0.12).outline(200)),lift=a=>B.at(a*D).cl;chk('0012: panel slope per deg',lift(1),0.121,5e-4);chk('0012: panels over 2 pi',lift(1)/(2*pi*D),1.10,0.005);chk('0012: panel suction peak at 10 deg',Math.min(...B.at(10*D).mid.map(q=>q.cp)),-6.0,0.05);chk('0012: panels over the test at 10.10 deg',lift(10.1)/1.0775,1.13,0.005);
  // least squares through the points of Ladson (120 grit) from -4 to 8 deg
  const Q=[[-4.01,-0.4466],[-2.12,-0.2425],[-0.01,-0.0120],[2.15,0.2236],[4.11,0.4397],[6.01,0.6487],[8.08,0.8701]],m=Q.length,x=Q.reduce((s,q)=>s+q[0],0)/m,y=Q.reduce((s,q)=>s+q[1],0)/m;
  chk('0012: measured slope per deg',Q.reduce((s,q)=>s+(q[0]-x)*(q[1]-y),0)/Q.reduce((s,q)=>s+(q[0]-x)**2,0),0.109,5e-4);
  let c=1e9;for(const n of [20,60,200]){const d=Math.abs(A.panels(F.outline(n)).at(4*D).cd);if(!(d<c)){bad++;console.log('BAD panel drag does not fall');}c=d;}chk('pressure drag with 200 panels',c,0,0.002);}}
// Finite wings (Chapter 5): closed forms of the elliptical wing, integration of the lift and the drag, the vortex lattice, and the
// numbers in the text and examples of the lesson. check-playgrounds.js compares the lifting line with that of the playground.
{const W=require('../src/shared/wing.js'),D=Math.PI/180,pi=Math.PI,sum=(n,a,b,f)=>{let s=0;const h=(b-a)/n;for(let i=0;i<n;i++)s+=f(a+(i+0.5)*h)*h;return s;};
 for(const R of [4,8,20]){const w=W.wing({AR:R,elliptic:true}),q=w.lift(0.6);chk('elliptic wing AR='+R+': slope',w.slope,2*pi/(1+2/R),1e-9);chk('  delta',q.delta,0,1e-12);chk('  induced angle near the tip',q.ai(0.1),0.6/(pi*R),1e-9);chk('  cl near the tip',q.cl(0.1),0.6,1e-9);}
 for(const [R,t,tw] of [[6,1,0],[8,0.4,-3],[12,0.2,2]]){const w=W.wing({AR:R,taper:t,twist:tw*D}),q=w.lift(0.5),n='AR='+R+', taper '+t+', twist '+tw;chk(n+': CL by integration',2*R*sum(4000,0,pi,x=>q.gamma(x)*Math.sin(x)/2),0.5,1e-6);
  chk('  CDi by integration over (18)',2*R*sum(4000,0,pi,x=>q.gamma(x)*q.ai(x)*Math.sin(x)/2)/(0.25*(1+q.delta)/(pi*R)),1,1e-6);let r=0;for(const x of [0.3,0.7,1.1,1.5])r=Math.max(r,Math.abs(q.cl(x)/(2*pi)+q.ai(x)-q.local(x))/D);chk('  residual of (9) between the points, deg',r,0,0.03);}
 {const q=W.wing({AR:8,taper:0.4}).lift(0.5),x=0.9,y0=-Math.cos(x)/2,h=1e-5,d=0.1;      // the integral (8): its principal value within d of y0, and the rest in θ
  const g=t=>(q.gamma(t+h)-q.gamma(t-h))/(2*h),dg=y=>{const t=Math.acos(-2*y);return g(t)*2/Math.sin(t);},near=sum(4000,0,d,s=>(dg(y0-s)-dg(y0+s))/s),out=(a,b)=>sum(4000,a,b,t=>g(t)/(y0+Math.cos(t)/2));
  chk('induced angle against the integral (8), ratio',(near+out(0,Math.acos(-2*(y0-d)))+out(Math.acos(-2*(y0+d)),pi))/(4*pi)/q.ai(x),1,1e-4);}
 for(const n of [1,5,30]){const H=W.horseshoes(n);chk(n+' steps: the trailing vortices add up to',H.D.reduce((a,b)=>a+b,0),0,1e-12);chk('  the same w at all dots',Math.max(...H.mid.map(H.w))-Math.min(...H.mid.map(H.w)),0,1e-9);}chk('30 steps: w at the dots',W.horseshoes(30).w(W.horseshoes(30).mid[3]),-0.5,5e-4);
 chk('infinite filament',W.filament(1,2),1/(4*pi),1e-12);chk('semi-infinite filament',W.filament(1,2,pi/2),1/(8*pi),1e-12);chk('segment against (5)',Math.abs(W.segment(1,2,0,0,3,0)),W.filament(1,2,Math.atan2(2,1),pi-Math.atan2(2,2)),1e-12);
 for(const R of [1,6])chk('vortex lattice AR='+R+': 72 against 200 panels',W.lattice({AR:R})/W.lattice({AR:R,nx:10,ny:20}),1,0.001);chk('vortex lattice, AR=0.1, over pi AR/2',W.lattice({AR:0.1})/(pi*0.05),1,0.02);chk('Helmbold, AR=0.01, over pi AR/2',W.slope.helmbold(0.01)/(pi*0.005),1,0.01);
 for(const [R,p] of [[10,4],[6,8],[2,23],[1,40]])chk('lifting line over the lattice, AR='+R+', percent',100*(W.wing({AR:R}).slope/W.lattice({AR:R})-1),p,0.5);let m=0;for(let R=0.5;R<=20;R+=0.5)m=Math.max(m,Math.abs(W.slope.helmbold(R)/W.lattice({AR:R})-1));chk('Helmbold against the lattice, largest %',100*m,7.7,0.3);
 const d=t=>W.wing({AR:8,taper:t}).at(0.1).delta;chk('AR 8, rectangular: delta',d(1),0.068,5e-4);chk('AR 8, taper 0.4: delta',d(0.4),0.013,5e-4);let b=[9,0];for(let t=0.1;t<=1;t+=0.01)if(d(t)<b[0])b=[d(t),t];chk('AR 8: best taper',b[1],0.36,0.03);chk('elliptic, AR 6: slope',W.slope.elliptic(6),4.71,0.005);
 const two=W.wing({AR:6,N:2}).at(5*D),all=W.wing({AR:6}).at(5*D);chk('Example 4: A1',two.A[0],0.02073,5e-6);chk('Example 4: A3',two.A[1],0.00185,5e-6);chk('Example 4: CL two terms / 24',100*(two.CL/all.CL-1),-1.2,0.05);chk('Example 4: CDi two terms / 24',100*(two.CDi/all.CDi-1),-4.6,0.05);chk('Example 4: delta ratio',two.delta/all.delta,0.5,0.01);
 const l=2*pi*(8*D-Math.atan(1.2/50));chk('Example 1: lift lost, percent',100*(1-l/(2*pi*8*D)),17,0.5);const G2=2.5e6/(1.225*75*15*pi);chk('Example 2: sinking speed',G2/(2*pi*15*pi),1.95,0.005);
 const c3=29000/(0.5*0.909*1e4*22.5);chk('Example 3: Di/L, percent',100*c3/(pi*11.2**2/22.5),1.6,0.05);const c6=0.029-0.36/pi*(1/6-1/10);chk('Example 6: L/D second wing',0.6/c6,28.1,0.05);
 const K=1/(pi*0.8*121/16),q7=0.5*1.225*3025,di=K*(11000/(q7*16))**2,qm=11000/16*Math.sqrt(K/0.027);chk('Example 7: induced part, percent',100*di/(di+0.027),21,0.5);chk('Example 7: speed of least drag',Math.sqrt(2*qm/1.225),39.6,0.05);}
// Boundary layers (Chapters 17-19): published values of the similar solutions, the momentum integral, closed forms of Thwaites' method,
// the airfoil drag against the test shown in the lesson, and the numbers in its text and examples
{const B=require('../src/shared/boundary.js'),A=require('../src/shared/airfoil.js'),D=Math.PI/180,z=B.similar(0),nu=1.789e-5/1.225;
 chk('Blasius: f\'\'(0)',z.fw,0.332057,2e-6);chk('Blasius: delta*',z.ds,1.72079,2e-4);chk('Blasius: theta',z.th,0.664115,2e-4);chk('Blasius: 99% point',z.d99,4.91,0.005);chk('Blasius: H',z.H,2.59,0.005);
 // Hartree's values of f''(0) in his variable, which is sqrt(2/(m+1)) times ours: beta = 1, 0.5, 0.2; and the separation profile
 for(const [b,w] of [[1,1.23259],[0.5,0.92768],[0.2,0.68671]]){const m=b/(2-b),q=B.similar(m);chk('Falkner-Skan beta='+b,q.fw*Math.sqrt(2/(m+1)),w,2e-5);}
 chk('Falkner-Skan: friction at m = -0.0904',B.similar(B.SEP).fw,0,0.006);
 {let w=0;for(const m of [B.SEP,-0.08,-0.05,-0.02,0,0.05,0.2,0.42,0.56,0.7,1]){const q=B.similar(m);w=Math.max(w,Math.abs((1-m)/2*q.th+(2+q.H)*m*q.th-q.fw));}chk('Falkner-Skan: momentum integral (12), worst residual',w,0,1e-3);}
 {const y=B.integrate(0,0.2,10),U=y[y.length-1][2];chk('shooting: guess 0.2 ends at',U,0.7132,5e-5);chk('  corrected guess',0.2*U**-1.5,0.332,5e-4);const v=B.integrate(0,0.4,10);chk('quiz: guess 0.4 ends at',v[v.length-1][2],1.13,0.005);}
 // assumed profiles of Example 3, by quadrature: [g, g'(0), c_f sqrt(Re) in the table]
 for(const [n,g,s,c] of [['line',e=>e,1,0.577],['parabola',e=>2*e-e*e,2,0.730],['cubic',e=>(3*e-e**3)/2,1.5,0.646],['sine',e=>Math.sin(Math.PI*e/2),Math.PI/2,0.655],['quartic',e=>2*e-2*e**3+e**4,2,0.685]]){let t=0;const N=4000;for(let i=0;i<N;i++){const u=g((i+0.5)/N);t+=u*(1-u)/N;}chk('Example 3, '+n,2*s/Math.sqrt(2*s/t),c,5e-4);}
 chk('fifth root: delta from the momentum integral',(1.25*72/7*0.0225)**0.8,0.37,0.001);chk('  C_f',2*7/72*(1.25*72/7*0.0225)**0.8,0.072,2e-4);
 chk('C_f: turbulent over laminar at 5e5',B.tur.CF(5e5)/B.lam.CF(5e5),2.9,0.05);chk('  at 1e7',B.tur.CF(1e7)/B.lam.CF(1e7),7,0.05);chk('(16): constant for 5e5',5e5*(B.tur.CF(5e5)-B.lam.CF(5e5)),1743,0.5);chk('fifth root against Schlichting at 5e6',B.tur.CF(5e6)/B.schlichting(5e6),1,0.01);
 const Re=50*1.5/nu,q=0.5*1.225*2500;chk('Example 4: laminar',2*q*1.5*B.lam.CF(Re),2.69,0.005);chk('Example 4: turbulent',2*q*1.5*B.tur.CF(Re),15.46,0.005);chk('Example 4: mixed',2*q*1.5*B.mixed(Re,5e5),13.90,0.005);chk('Example 4: theta continuous, ratio',B.joined(Re,5e5)/B.mixed(Re,5e5),1.05,0.005);
 chk('Example 2: drag',2*88.2*0.4*B.lam.CF(12*0.4/nu),0.1634,5e-5);{const ut=50*Math.sqrt(B.tur.cf(50/nu)/2);chk('Example 5: friction velocity',ut,1.911,5e-4);chk('Example 5: y+ = 1 (micrometers)',1e6*nu/ut,7.6,0.05);}
 {const n=2000,L=Array.from({length:n+1},(_,i)=>({s:0.2*i/n,x:i/n,y:0,u:1-0.2*i/n})),r=B.march(L,1e4,1);chk('Thwaites, linear deceleration: closed form',B.howarth.sep,0.1231,5e-5);chk('  marching',0.2*(r.off??r.bubble),B.howarth.sep,2e-4);
  let I=0;const x=0.1;for(let i=0;i<n;i++)I+=(1-x*(i+0.5)/n)**5*x/n;chk('  theta squared by quadrature',0.45*I/(1-x)**6,B.howarth.theta2(x),1e-7);chk('Thwaites on a flat plate',Math.sqrt(0.45),0.671,5e-4);
  const c=B.march(Array.from({length:720},(_,i)=>({s:i*Math.PI/1440,x:i/720,y:0,u:2*Math.sin(i*Math.PI/720)})),1e4,1);chk('Thwaites, cylinder: separation (deg)',180*(c.off??c.bubble),103,0.5);}
 {const S=A.panels(A.naca(0,0.4,0.12).outline(140)),cd=(a,t)=>B.drag(...B.around({pts:S.at(a*D).mid},6e6,t));
  for(const [a,m] of [[-0.01,0.00811],[2.15,0.00823],[4.11,0.00879],[6.01,0.00842],[8.08,0.00995],[10.10,0.01175]])chk('0012 drag over the test at '+a+' deg',cd(a,0.05)/m,1,0.06);
  chk('0012: drag without a trip',cd(0,1)/cd(0,0.05),0.76,0.01);chk('Example 7: plate over measured',2*B.tur.CF(60*1.5/nu)/0.0084,0.77,0.005);}
 {let w=0;for(const u of [1,3,5])w=Math.max(w,Math.abs(B.spalding(u)/u-1));chk('Spalding: u+ = y+ to y+ of 5, largest difference',w,0,0.04);const y=B.spalding(20);chk('Spalding: logarithmic law at u+ = 20',Math.log(y)/B.KAPPA+B.B,20,0.1);}}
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
