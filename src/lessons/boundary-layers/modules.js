/* Boundary layers (Chapters 15 and 17-19, Section 4.12). Uses boundary.js (BL), airfoil.js (AF), helpers.js, kit.js and flowkit.js.
   γ plays no part here. */
const RHO=1.225, MU=1.789e-5, NU=MU/RHO, RD=180/Math.PI;
const mid='text-anchor="middle"', end='text-anchor="end"', tint=c=>`style="fill:var(--${c})"`;
const halo=(x,y,t,a='start',c='ink')=>`<text x="${fx(x)}" y="${fx(y)}" class="flab" text-anchor="${a}" style="fill:var(--${c});paint-order:stroke;stroke:var(--bg);stroke-width:4px">${t}</text>`;
const area=(pts,c,o=1,extra='')=>`<polygon points="${pts.map(p=>fx(p[0])+','+fx(p[1])).join(' ')}" style="fill:var(--${c});fill-opacity:${o}" ${extra}/>`;
const lin=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
const lg=Math.log10, pow10=v=>`10${String(Math.round(v)).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
const bad=(id,ok)=>{if(!ok)$(id).innerHTML='';return !ok;};
const FLAT=BL.similar(0), LAST=BL.similar(BL.SEP), BL_FAV=BL.similar(0.3);
const TURB='turbulent-ink';

/* =====================================================================
   Static figures: the layer on a plate, the law of the wall, separation
   ===================================================================== */
(function(){
  /* laminar layer on a plate, profiles from the Blasius solution */
  let k='bl',s=markers(k);const X=x=>92+300*x,y0=176,h=x=>86*Math.sqrt(x),edge=lin(0,1,60).map(x=>[X(x),y0-h(x)]);
  s+=area([...edge,[X(1),y0]],'laminar')+pl(edge,'exp',2,'stroke-dasharray="6 4"')+wall([[X(0),y0],[X(1),y0]]);
  for(const y of [70,96,122,148,172])s+=arrow([18,y],[66,y],'stream',k,1.8);s+=tx([18,54],'V∞','flab',tint('stream'));
  for(const x of [0.12,0.45,0.82]){const H=h(x),top=y0-H-22,p=lin(0,1,24).map(e=>[X(x)+44*FLAT.u(e*FLAT.d99),y0-e*H]);s+=ln([X(x),y0],[X(x),top],'mach',1.2)+pl([...p,[X(x)+44,top]],'ink',2);
    for(const e of [0.25,0.5,0.75,1])if(H*0.25>8)s+=arrow([X(x),y0-e*H],[X(x)+44*FLAT.u(e*FLAT.d99),y0-e*H],'ink',k,1.2);}
  s+=tx([190,40],'outer flow: inviscid','flab',mid)+tx([X(0.635),y0-h(0.635)-26],'u = 0.99uₑ','flab',tint('exp')+' '+mid)+tx([X(0.5),206],'at the wall u = 0','flab',mid);
  $('bl_fig').innerHTML=s;
  /* law of the wall */
  const P=frame({x0:52,y0:16,w:350,h:236,xmin:0,xmax:3,ymin:0,ymax:24,xt:[0,1,2,3],yt:[0,5,10,15,20],fx:v=>f(10**v,0),xlab:'y⁺ (logarithmic)',ylab:'u⁺',ylabdx:32});
  const sp=lin(0.9,23,180).map(u=>[lg(BL.spalding(u)),u]).filter(q=>q[0]>=0&&q[0]<=3);
  s=P.svg+pl(lin(0,1.2,60).map(v=>[P.X(v),P.Y(10**v)]),'exp',1.8,'stroke-dasharray="6 4"')+pl([0.7,3].map(v=>[P.X(v),P.Y(v*Math.LN10/BL.KAPPA+BL.B)]),TURB,1.8,'stroke-dasharray="6 4"')+pl(sp.map(q=>[P.X(q[0]),P.Y(q[1])]),'ink',2.4);
  for(const y of [5,30])s+=ln([P.X(lg(y)),P.Y(0)],[P.X(lg(y)),P.Y(24)],'mach',1,'stroke-dasharray="3 4"')+halo(P.X(lg(y))+4,P.Y(0)-8,`y⁺ = ${y}`,'start','muted');
  s+=halo(P.X(1.14),P.Y(17.6),'u⁺ = y⁺','end','exp')+halo(P.X(2.35),P.Y(14.6),'logarithmic law','middle',TURB);
  $('lw_fig').innerHTML=s;
  /* toward separation; the last profile is a sketch */
  k='sp';s=markers(k);const w0=196,Q=[[24,58,e=>BL_FAV.u(e*BL_FAV.d99),'full'],[118,74,e=>FLAT.u(e*FLAT.d99),''],[212,96,e=>LAST.u(e*LAST.d99),'separation'],[310,132,e=>{const z=e;return z>=1?1:-0.9*z*(1-z)**3*2.2+LAST.u(Math.max(0,(z-0.22)/0.78)*LAST.d99);},'reversed flow']];
  s+=wall([[10,w0],[412,w0]]);
  const zero=[[212,w0],[250,w0-7],[310,w0-29],[360,w0-46],[408,w0-60]];s+=pl(zero,'mach',1.6,'stroke-dasharray="5 4"');
  s+=pl([[10,w0-54],[24,w0-58],[118,w0-74],[212,w0-96],[310,w0-132],[408,w0-170]],'exp',1.6,'stroke-dasharray="6 4"');
  Q.forEach(([x,H,g],i)=>{const u=lin(0,1,50).map(e=>[x+54*g(e),w0-e*H]);s+=ln([x,w0],[x,w0-H-8],'mach',1.2)+pl([...u,[x+54,w0-H-8]],i<2?'ink':'comp',2.2);
    for(const e of i===3?[0.07,0.6,0.85]:[0.35,0.6,0.85]){const v=54*g(e);if(Math.abs(v)>7)s+=arrow([x,w0-e*H],[x+v,w0-e*H],i<2?'ink':'comp',k,1.2);}});
  s+=dot([212,w0],'comp',5)+tx([212,226],'τ_w = 0'.replace('_w','<tspan font-size="10" dy="3">w</tspan><tspan dy="-3">')+'</tspan>','flab',mid+' '+tint('comp'))+tx([345,226],'reversed flow','flab',mid)+tx([60,226],'attached','flab',mid);
  s+=arrow([24,40],[180,40],'muted',k,1.6)+tx([24,28],'pressure rises downstream','axlab');
  $('sp_fig').innerHTML=s;
})();

/* =====================================================================
   Interactive 1 · Displacement and momentum thickness
   ===================================================================== */
(function(){
  const go=sched(render);
  const KIND=[['Straight line',e=>Math.min(1,e),1],['Parabola',e=>e>=1?1:2*e-e*e,1],['Blasius, laminar plate',e=>FLAT.u(e*FLAT.d99),2],['1/7 power law, turbulent',e=>Math.min(1,e**(1/7)),1],['Laminar, at separation',e=>LAST.u(e*LAST.d99),2]];
  const T=KIND.map(([,u,top])=>{const n=4000;let d=0,t=0;for(let i=0;i<n;i++){const v=u(top*(i+0.5)/n);d+=(1-v)*top/n;t+=v*(1-v)*top/n;}return {d,t,H:d/t};});
  let kind=2;const box=$('tk_kind');box.innerHTML=KIND.map((q,i)=>`<button type="button" class="mini" aria-pressed="${i===kind}">${q[0]}</button>`).join('');
  [...box.children].forEach((b,i)=>b.onclick=()=>{kind=i;[...box.children].forEach((c,j)=>c.setAttribute('aria-pressed',String(i===j)));go();});
  const S=controls('tk_ctl',[{k:'d',id:'tk_d',label:'Thickness, δ',unit:'mm',min:1,max:50,step:0.5,v:10,dec:1,aria:'Thickness slider'},{k:'V',id:'tk_V',label:'Edge velocity, uₑ',unit:'m/s',min:1,max:100,step:1,v:20,dec:0,aria:'Edge velocity slider'}],go);renderers.push(go);
  function render(){
    const [name,u]=KIND[kind],q=T[kind],ym=1.4,pts=lin(0,ym,280).map(e=>[u(e),e]);
    const A=frame({x0:56,y0:20,w:390,h:320,xmin:0,xmax:1.1,ymin:0,ymax:ym,xt:[0,0.25,0.5,0.75,1],yt:[0,0.25,0.5,0.75,1,1.25],xlab:'u/uₑ',ylab:'y/δ',ylabdx:40});
    let s=A.svg+area([...pts.map(p=>[A.X(p[0]),A.Y(p[1])]),[A.X(1),A.Y(ym)],[A.X(1),A.Y(0)]],'comp',0.16);
    s+=area([[A.X(0),A.Y(0)],[A.X(1),A.Y(0)],[A.X(1),A.Y(q.d)],[A.X(0),A.Y(q.d)]],'comp',0.16)+ln([A.X(0),A.Y(q.d)],[A.X(1),A.Y(q.d)],'comp',2.2,'stroke-dasharray="7 4"');
    s+=ln([A.X(1),A.Y(0)],[A.X(1),A.Y(ym)],'mach',1.4)+ln([A.X(0),A.Y(1)],[A.X(1.1),A.Y(1)],'mach',1.2,'stroke-dasharray="4 4"')+pl(pts.map(p=>[A.X(p[0]),A.Y(p[1])]),'exp',2.8);
    s+=halo(A.X(0)+8,A.Y(q.d)-7,`δ* = ${f(q.d,3)}δ`,'start','comp')+halo(A.X(0)+8,A.Y(1)-7,'edge of the layer','start','muted');
    const B=frame({x0:520,y0:20,w:220,h:320,xmin:0,xmax:0.3,ymin:0,ymax:ym,xt:[0,0.1,0.2,0.3],yt:[0,0.25,0.5,0.75,1,1.25],fx:v=>f(v,1),xlab:'(u/uₑ)(1 − u/uₑ)',ylab:'y/δ',ylabdx:40}),m=pts.map(p=>[B.X(p[0]*(1-p[0])),B.Y(p[1])]);
    s+=B.svg+area([...m,[B.X(0),B.Y(ym)],[B.X(0),B.Y(0)]],'accent',0.16)+pl(m,'accent',2.6)+halo(B.X(0.29),B.Y(1.2),`area: θ = ${f(q.t,3)}δ`,'end','accent');
    $('tk_fig').innerHTML=s;const d=S.d/1000,V=S.V;
    tiles('tk_tiles',[['δ*',f(q.d*S.d,2)+' mm','the outer flow is pushed out'],['θ',f(q.t*S.d,2)+' mm','(5)'],['H = δ*/θ',f(q.H,2),name],['Missing momentum',f(RHO*V*V*q.t*d,3)+' N/m','ρuₑ²θ per unit span']]);
    $('tk_short').innerHTML=`Missing mass flow ρu<sub>e</sub>δ* = ${f(RHO*V*q.d*d,4)} kg/(s·m)`;
  }
})();

/* =====================================================================
   Interactive 2 · Shooting for the Blasius solution
   ===================================================================== */
(function(){
  const go=sched(render),fin=s=>{const y=BL.integrate(0,s,10,160);return y[y.length-1][2];};
  const S=controls('sh_ctl',[{k:'s',id:'sh_s',label:'Guess for f″(0)',unit:'',min:0.05,max:0.7,step:0.001,v:0.2,dec:3,aria:'Guess slider'}],go);
  presets('sh_pre',[['Too small: 0.2',{s:0.2}],['Too large: 0.5',{s:0.5}],['The solution: 0.332',{s:0.332}]],S);renderers.push(go);
  const MISS=lin(0.05,0.7,65).map(s=>[s,fin(s)]);
  dragX('sh_fig',{x0:500,w:240,xmin:0,xmax:0.7,y0:20,y1:350},v=>S.set({s:Math.max(0.05,Math.min(0.7,Math.round(v*1000)/1000))}));
  function render(){
    const y=BL.integrate(0,S.s,10,200),U=fin(S.s),A=frame({x0:52,y0:20,w:370,h:330,xmin:0,xmax:1.8,ymin:0,ymax:8,xt:[0,0.5,1,1.5],yt:[0,2,4,6,8],xlab:'f′ = u/V∞',ylab:'η',ylabdx:32});
    let s=A.svg+ln([A.X(1),A.Y(0)],[A.X(1),A.Y(8)],'mach',1.4)+pl(FLAT.y.filter(q=>q[0]<=8).map(q=>[A.X(q[2]),A.Y(q[0])]),'mach',2,'stroke-dasharray="6 5"')+pl(y.filter(q=>q[0]<=8.001).map(q=>[A.X(q[2]),A.Y(q[0])]),'accent',2.8);
    s+=halo(A.X(1)+8,A.Y(0.25),'required: 1','start','muted')+dot([A.X(y.find(q=>q[0]>=7.99)[2]),A.Y(8)],'accent',5);
    const B=frame({x0:500,y0:20,w:240,h:330,xmin:0,xmax:0.7,ymin:0,ymax:1.8,xt:[0,0.2,0.4,0.6],yt:[0,0.5,1,1.5],fx:v=>f(v,1),fy:v=>f(v,1),xlab:'guess for f″(0)',ylab:'f′ far from the wall',ylabdx:38});
    s+=B.svg+ln([B.X(0),B.Y(1)],[B.X(0.7),B.Y(1)],'mach',1.4)+ln([B.X(FLAT.fw),B.Y(0)],[B.X(FLAT.fw),B.Y(1)],'mach',1.4,'stroke-dasharray="5 4"')+pl(MISS.map(q=>[B.X(q[0]),B.Y(q[1])]),'ink',2)+halo(B.X(FLAT.fw)+6,B.Y(0.1),'0.332','start','muted')+dot([B.X(S.s),B.Y(U)],'accent',6.5);
    $('sh_fig').innerHTML=s;const ok=Math.abs(U-1)<0.0025;
    tiles('sh_tiles',[['Guess f″(0)',f(S.s,3),'slope of the profile at the wall'],['f′ at η = 10',f(U,4),ok?'the outer condition holds':U<1?'too small':'too large'],['Missing',f(U-1,4),'has to be zero'],['Corrected guess',f(S.s*U**-1.5,4),'s·U<sup>−3/2</sup>, see below']]);
    $('sh_short').innerHTML=ok?`Solved: c<sub>f</sub> = 2f″(0)/√Re<sub>x</sub> = 0.664/√Re<sub>x</sub>`:U<1?'The velocity ends below V∞: increase the guess':'The velocity ends above V∞: reduce the guess';
  }
})();

/* =====================================================================
   Interactive 3 · Flat plate with transition
   ===================================================================== */
(function(){
  const go=sched(render);
  const S=controls('fp_ctl',[{k:'V',id:'fp_V',label:'Velocity, V∞',unit:'m/s',min:2,max:100,step:1,v:30,dec:0,aria:'Velocity slider'},{k:'L',id:'fp_L',label:'Length, L',unit:'m',min:0.1,max:3,step:0.05,v:1,dec:2,aria:'Length slider'},
    {k:'c',id:'fp_c',label:'Critical Re<sub>x</sub>',unit:'in 10<sup>5</sup>',min:1,max:30,step:0.5,v:5,dec:1,aria:'Critical Reynolds number slider'},{k:'x',id:'fp_x',label:'Station, x/L',unit:'',min:0.02,max:1,step:0.01,v:0.7,aria:'Station slider'}],go);
  presets('fp_pre',[['All laminar: 7 m/s',{V:7,L:1,c:5}],['Mixed: 30 m/s',{V:30,L:1,c:5}],['Mostly turbulent: 100 m/s, 3 m',{V:100,L:3,c:5}],['Early transition, rough surface',{V:30,L:1,c:1}]],S);renderers.push(go);
  const x0=54,W=686,y0=172,LO=4.5,HI=7.5;
  dragX('fp_fig',{x0,w:W,xmin:0,xmax:1,y0:20,y1:200},v=>S.set({x:Math.max(0.02,Math.round(v*100)/100)}));
  function render(){
    const V=S.V,L=S.L,Re=V*L/NU,cr=S.c*1e5,t=Math.min(1,cr/Re),mix=Re>cr,k='fp',X=x=>x0+W*x;
    const dl=x=>5*L*Math.sqrt(x/Re),dt=x=>0.37*L*x**0.8*Re**-0.2,d=x=>x<=t?dl(x):dt(x),big=Math.max(d(1),dl(t)),Y=v=>y0-118*v/big;
    let s=markers(k);const a=lin(0,t,60).map(x=>[X(x),Y(dl(x))]);s+=area([...a,[X(t),y0]],'laminar')+pl(a,'exp',2.2);
    if(mix){const b=lin(t,1,60).map(x=>[X(x),Y(dt(x))]);s+=area([[X(t),y0],...b,[X(1),y0]],'turbulent')+pl(b,TURB,2.2)+ln([X(t),y0],[X(t),34],'ink',1.4,'stroke-dasharray="5 4"')+halo(X(t)+(t>0.75?-6:6),44,`transition, x = ${f(t*L,3)} m`,t>0.75?'end':'start');}
    s+=wall([[X(0),y0],[X(1),y0]])+arrow([X(0),20],[X(0)+58,20],'stream',k,2.2)+tx([X(0)+66,25],'V∞','flab',tint('stream'));
    const x=S.x,tur=x>t,D=d(x),xs=X(x);s+=ln([xs,y0],[xs,Y(D)],'ink',2.4)+dot([xs,Y(D)],'ink',6);
    s+=halo(X(1),25,`heights enlarged ${f(118/big/(W/L),0)} times`,'end','muted');
    /* friction coefficient against Reynolds number */
    const A=frame({x0:x0+12,y0:236,w:348,h:264,xmin:LO,xmax:HI,log:true,ymin:2e-4,ymax:1.2e-2,xt:[5,6,7],yt:[5e-4,1e-3,2e-3,5e-3,1e-2],fx:pow10,fy:v=>f(v,4),xlab:'Re, plate length (logarithmic)',ylab:'C_f'.replace('_f','<tspan font-size="10" dy="3">f</tspan>'),ylabdx:54});
    const run=(fn,a,b)=>lin(a,b,60).map(v=>[A.X(v),A.Y(fn(10**v))]);
    s+=A.svg+pl(run(BL.lam.CF,LO,HI),'exp',2)+pl(run(BL.tur.CF,LO,HI),TURB,2);if(lg(cr)<HI)s+=pl(run(r=>BL.mixed(r,cr),lg(cr),HI),'ink',2.4);
    s+=halo(A.X(6.9),A.Y(BL.lam.CF(10**6.9))+22,'laminar','end','exp')+halo(A.X(5.2),A.Y(BL.tur.CF(10**5.2))-8,'turbulent','start',TURB);
    const cf=BL.mixed(Re,cr);if(lg(Re)>=LO&&lg(Re)<=HI)s+=dot([A.X(lg(Re)),A.Y(cf)],'ink',6.5);
    /* the two profiles at the station */
    const l=1000*dl(x),u=1000*dt(x),top=1.15*Math.max(l,u),st=[0.5,1,2,5,10,20,50].find(z=>top/z<=6)||100,B=frame({x0:498,y0:236,w:242,h:264,xmin:0,xmax:1.05,ymin:0,ymax:top,xt:[0,0.5,1],yt:lin(0,Math.floor(top/st)*st,Math.floor(top/st)),fy:v=>f(v,st<1?1:0),xlab:'u/V∞ at the station',ylab:'y (mm)',ylabdx:34});
    const pL=lin(0,top,160).map(y=>[B.X(FLAT.u(y/l*5)),B.Y(y)]),pT=lin(0,1,160).map(q=>q*q*top).map(y=>[B.X(Math.min(1,(y/u)**(1/7))),B.Y(y)]),off='stroke-dasharray="6 5"';
    s+=B.svg+pl(pL,'exp',tur?1.8:3,tur?off:'')+pl(pT,TURB,tur?3:1.8,tur?'':off);
    $('fp_fig').innerHTML=s;
    const rx=Re*x,c=tur?BL.tur.cf(rx):BL.lam.cf(rx),q=0.5*RHO*V*V;
    tiles('fp_tiles',[['Re<sub>L</sub>',sci(Re,3),mix?`laminar up to ${f(100*t,0)}% of L`:'laminar all along'],['δ at the station',f(1000*D,1)+' mm',tur?'0.37x/Re<sub>x</sub><sup>1/5</sup>':'5.0x/√Re<sub>x</sub>'],['τ<sub>w</sub> at the station',f(c*q,3)+' Pa',`c<sub>f</sub> = ${f(c,5)}`],['C<sub>f</sub>',f(cf,5),`drag of one side ${f(cf*q*L,3)} N/m`]]);
    $('fp_short').innerHTML=mix?`Laminar, then turbulent. All laminar: C<sub>f</sub> = ${f(BL.lam.CF(Re),5)}. All turbulent: ${f(BL.tur.CF(Re),5)}.`:'Re<sub>L</sub> is below the critical value: no transition';
  }
})();

/* =====================================================================
   Interactive 4 · Falkner-Skan flows
   ===================================================================== */
(function(){
  const go=sched(render),cache={};let table=null;
  const sol=m=>{const k=m.toFixed(4);if(!cache[k]){const o=Object.keys(cache);if(o.length>40)delete cache[o[0]];cache[k]=BL.similar(m);}return cache[k];};
  const S=controls('fs_ctl',[{k:'m',id:'fs_m',label:'Exponent m in uₑ = Cxᵐ',unit:'',min:-0.0904,max:1,step:0.0004,v:-0.06,dec:4,aria:'Exponent slider'}],go);
  presets('fs_pre',[['Stagnation point, m = 1',{m:1}],['Wedge of 90°, m = 1/3',{m:0.3333}],['Flat plate, m = 0',{m:0}],['Slowing down, m = −0.06',{m:-0.06}],['Separation, m = −0.0904',{m:-0.0904}]],S);renderers.push(go);
  function render(){
    if(!table)table=[BL.SEP,-0.0895,-0.087,-0.083,-0.077,-0.07,-0.06,-0.05,-0.035,-0.02,0,0.03,0.07,0.12,0.2,0.3,0.42,0.56,0.7,0.85,1].map(BL.similar);
    const m=S.m,q=sol(m),k='fs';
    const A=frame({x0:52,y0:20,w:330,h:352,xmin:0,xmax:1.05,ymin:0,ymax:8,xt:[0,0.25,0.5,0.75,1],yt:[0,2,4,6,8],xlab:'u/uₑ',ylab:'η = y√(uₑ/νx)',ylabdx:32});
    let s=markers(k)+A.svg;const P=z=>lin(0,8,200).map(e=>[A.X(z.u(e)),A.Y(e)]);s+=pl(P(FLAT),'mach',2,'stroke-dasharray="6 5"')+pl(P(q),'accent',3);
    s+=ln([A.X(0),A.Y(q.d99)],[A.X(0.99),A.Y(q.d99)],'accent',1.2,'stroke-dasharray="3 4"')+halo(A.X(0)+8,A.Y(q.d99)-7,`δ: η = ${f(q.d99,2)}`,'start','accent');
    if(m<-0.0005){let j=0;const y=q.y;for(let i=1;i<y.length;i++)if(y[i][3]>y[j][3])j=i;if(y[j][0]>0.05)s+=dot([A.X(y[j][2]),A.Y(y[j][0])],'ink',5)+halo(A.X(y[j][2])+10,A.Y(y[j][0])+5,'inflection','start');}
    /* the body: a wedge, a plate, or a wall turning away */
    const O=[520,70],a=Math.PI*m/(m+1),L=110;s+=arrow([430,70],[490,70],'stream',k,2.2);
    if(m>0.98)s+=wall([[520,14],[520,126]],-1);else if(a>0.004){const r=Math.min(1,56/(L*Math.sin(a)));s+=`<polygon points="${O} ${fx(O[0]+L*r*Math.cos(a))},${fx(O[1]-L*r*Math.sin(a))} ${fx(O[0]+L*r*Math.cos(a))},${fx(O[1]+L*r*Math.sin(a))}" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.2"/>`;}
    else s+=wall([[430,84],[520,84],[520+L*Math.cos(a),84-L*Math.sin(a)]]);
    s+=tx([748,30],m>0.98?'stagnation point':a>0.004?`wedge, half-angle ${f(a*RD,1)}°`:a>-0.004?'flat plate':`wall turns away by ${f(-a*RD,1)}°`,'flab',end)+tx([748,50],m>0.0005?'outer flow speeds up':m<-0.0005?'outer flow slows down':'constant pressure','axlab',end);
    /* friction and shape factor against m */
    const B=frame({x0:450,y0:150,w:290,h:222,xmin:-0.12,xmax:1,ymin:0,ymax:5,xt:[0,0.25,0.5,0.75,1],yt:[0,1,2,3,4,5],xlab:'m',ylab:'c_f √Re and H'.replace('c_f','c<tspan font-size="10" dy="3">f</tspan><tspan dy="-3">')+'</tspan>',ylabdx:28});
    s+=B.svg+ln([B.X(BL.SEP),B.Y(0)],[B.X(BL.SEP),B.Y(5)],'mach',1.2,'stroke-dasharray="4 4"')+pl(table.map(z=>[B.X(z.m),B.Y(2*z.fw)]),'exp',2.4)+pl(table.map(z=>[B.X(z.m),B.Y(z.H)]),'comp',2.4)+dot([B.X(m),B.Y(2*q.fw)],'accent',6)+dot([B.X(m),B.Y(q.H)],'accent',6);
    s+=halo(B.X(0.75),B.Y(2.32)-10,'H','middle','comp')+halo(B.X(0.62),B.Y(1.35),'friction','middle','exp')+halo(B.X(0.02),B.Y(4.55),'separation at m = −0.0904','start','muted');
    $('fs_fig').innerHTML=s;
    tiles('fs_tiles',[['c<sub>f</sub>√Re<sub>x</sub>',f(2*q.fw,3),'2f″(0)'],['H',f(q.H,2),'2.59 on the flat plate'],['δ√Re<sub>x</sub>/x',f(q.d99,2),m>0.98?'δ is the same at every x':'99% thickness'],['λ, (22)',f(m*q.th*q.th,4),'separation: about −0.09 by Thwaites']]);
    $('fs_short').innerHTML=q.fw<0.01?'No friction at the wall: the layer is about to separate at every x':m<-0.0005?'Adverse pressure gradient: less friction, inflection point':m>0.0005?'Favorable pressure gradient: fuller profile, more friction':'Flat plate: the Blasius solution';
  }
})();

/* =====================================================================
   Interactive 5 · Drag of an airfoil
   ===================================================================== */
/* C. L. Ladson, NASA TM 4074 (1988), NACA 0012, Re = 6 million, M = 0.15, transition fixed with 120 grit: [α in degrees, cl, cd] */
const TEST=[[-0.01,-0.0120,0.00811],[2.15,0.2236,0.00823],[4.11,0.4397,0.00879],[6.01,0.6487,0.00842],[8.08,0.8701,0.00995],[10.10,1.0775,0.01175]];
const AIR=(()=>{const shapes={},flows={},done={};const keep=(o,n)=>{const k=Object.keys(o);if(k.length>n)delete o[k[0]];};
  /* both layers on NACA 00tt: cd by (23), and the friction part from the sum of the wall shear stress */
  return (t,a,Re,trip)=>{const K=[t,a,Re,trip].join('|');if(done[K])return done[K];keep(done,400);keep(flows,40);
    const S=shapes[t]=shapes[t]||AF.panels(AF.naca(0,0.4,t/100).outline(140)),q=flows[t+'|'+a]=flows[t+'|'+a]||S.at(a/RD),[top,low]=BL.around({pts:q.mid},Re,trip),cd=BL.drag(top,low);
    const part=z=>{let s=0;const o=z.out;for(let i=1;i<o.length;i++)s+=(o[i].cf*o[i].u**2+o[i-1].cf*o[i-1].u**2)/2*Math.abs(o[i].x-o[i-1].x);const e=o[o.length-1];return s+e.cf*e.u**2*(1-e.x);};
    return (done[K]={top,low,cd,fr:cd==null?null:part(top)+part(low),cl:q.cl});};})();
(function(){
  const go=sched(render);
  const S=controls('ad_ctl',[{k:'a',id:'ad_a',label:'Angle of attack, α',unit:'degrees',min:0,max:12,step:0.5,v:4,dec:2,aria:'Angle of attack slider'},{k:'r',id:'ad_r',label:'log₁₀ Re',unit:'',min:5.5,max:7.5,step:0.05,v:6.78,dec:2,aria:'Logarithm of the Reynolds number slider'},
    {k:'x',id:'ad_x',label:'Trip at x/c (1: none)',unit:'both sides',min:0.05,max:1,step:0.05,v:0.05,dec:2,aria:'Trip position slider'},{k:'t',id:'ad_t',label:'Thickness of NACA 00tt',unit:'% of c',min:6,max:18,step:1,v:12,dec:0,aria:'Thickness slider'}],go);
  presets('ad_pre',[['As in the test: trip at 5%',{a:0,r:6.78,x:0.05,t:12}],['No trip',{a:0,r:6.78,x:1,t:12}],['Small Re, no trip',{a:4,r:5.5,x:1,t:12}],['Larger angle, α = 10°',{a:10,r:6.78,x:0.05,t:12}],['Thick: NACA 0018',{a:4,r:6.78,x:0.05,t:18}]],S);renderers.push(go);
  function render(){
    const t=Math.round(S.t),a=S.a/RD,Re=10**S.r,R=AIR(t,S.a,Re,S.x),k='ad',c=560,ox=110,oy=110;
    const put=(x,y)=>[ox+c*(0.25+(x-0.25)*Math.cos(a)+y*Math.sin(a)),oy-c*(y*Math.cos(a)-(x-0.25)*Math.sin(a))];
    const thick=Math.max(...R.top.out.map(q=>q.d99),...R.low.out.map(q=>q.d99)),mag=[10,8,5,4,3,2,1].find(z=>z*thick<=0.11)||1;
    let s=markers(k);const F=AF.naca(0,0.4,t/100);
    [[R.top,1],[R.low,-1]].forEach(([z,up])=>{const o=z.out,out=o.map((q,i)=>{const p=o[Math.max(0,i-1)],n=o[Math.min(o.length-1,i+1)],dx=n.x-p.x,dy=n.y-p.y,l=Math.hypot(dx,dy)||1,h=mag*q.d99;return [put(q.x,q.y),put(q.x-up*dy/l*h,q.y+up*dx/l*h)];});
      let i0=0;for(let i=1;i<=o.length;i++)if(i===o.length||o[i].lam!==o[i0].lam){const g=out.slice(i0,Math.min(o.length,i+(i<o.length?1:0)));if(g.length>1)s+=area([...g.map(q=>q[1]),...g.map(q=>q[0]).reverse()],o[i0].lam?'laminar':'turbulent')+pl(g.map(q=>q[1]),o[i0].lam?'exp':TURB,1.8);i0=i;}
      if(z.turn!=null){const j=o.findIndex(q=>q.x>=z.turn&&!q.lam);if(j>=0)s+=ln(out[j][0],out[j][1],'ink',2);}
      if(z.off!=null)s+=dot(out[out.length-1][0],'comp',6);});
    s+=`<polygon points="${F.outline(120).map(q=>put(...q)).map(p=>fx(p[0])+','+fx(p[1])).join(' ')}" style="fill:var(--soft);stroke:var(--body)" stroke-width="2"/>`;
    s+=arrow([18,oy],[78,oy],'stream',k,2.4)+tx([18,oy-10],'V∞','flab',tint('stream'))+tx([748,18],mag>1?`layers drawn ${mag} times as thick`:'layers to scale','axlab',end);
    /* wall shear stress along the chord */
    const all=[...R.top.out,...R.low.out].filter(q=>q.x>0.02).map(q=>1000*q.cf*q.u**2),hi=Math.min(24,Math.max(4,Math.ceil(Math.max(...all)/2)*2)),st=hi>12?4:hi>6?2:1;
    const A=frame({x0:52,y0:244,w:360,h:264,xmin:0,xmax:1,ymin:0,ymax:hi,xt:[0,0.25,0.5,0.75,1],yt:lin(0,Math.floor(hi/st)*st,Math.floor(hi/st)),fx:v=>f(v,2),fy:v=>f(v,0),xlab:'x/c',ylab:'1000 τ/q∞ at the wall',ylabdx:32});
    s+=`<defs>${region('adc',52,244,360,264)}</defs>`+A.svg+'<g clip-path="url(#adc)">';
    [[R.low,1.6],[R.top,3]].forEach(([z,w])=>{for(const l of [true,false]){const p=z.out.slice(1).filter(q=>q.lam===l).map(q=>[A.X(q.x),A.Y(1000*q.cf*q.u**2)]);if(p.length>1)s+=pl(p,l?'exp':TURB,w);}});s+='</g>';
    /* drag against Reynolds number */
    const B=frame({x0:506,y0:244,w:234,h:264,xmin:5.5,xmax:7.5,log:true,ymin:4e-4,ymax:3e-2,xt:[6,7],yt:[5e-4,1e-3,2e-3,5e-3,1e-2,2e-2],fx:pow10,fy:v=>f(v,4),xlab:'Re (logarithmic)',ylab:'c_d'.replace('_d','<tspan font-size="10" dy="3">d</tspan>'),ylabdx:54}),run=fn=>lin(5.5,7.5,30).map(v=>[B.X(v),B.Y(fn(10**v))]);
    s+=B.svg+pl(run(r=>2*BL.lam.CF(r)),'exp',1.8,'stroke-dasharray="6 5"')+pl(run(r=>2*BL.tur.CF(r)),TURB,1.8,'stroke-dasharray="6 5"');
    let g=[];const flush=()=>{if(g.length>1)s+=pl(g,'ink',2.4);g=[];};lin(5.5,7.5,16).forEach(v=>{const q=AIR(t,S.a,10**v,S.x).cd;if(q==null||q>0.03)flush();else g.push([B.X(v),B.Y(q)]);});flush();
    s+=halo(B.X(7.45),B.Y(2*BL.lam.CF(10**7.45))-9,'plate, laminar','end','exp')+halo(B.X(7.45),B.Y(2*BL.tur.CF(10**7.45))+18,'plate, turbulent','end',TURB);
    const T=TEST.reduce((m,q)=>Math.abs(q[0]-S.a)<Math.abs(m[0]-S.a)?q:m),near=t===12&&Math.abs(T[0]-S.a)<0.6;if(near)s+=dot([B.X(lg(6e6)),B.Y(T[2])],'comp',5.5,true);
    if(R.cd!=null&&R.cd<0.03)s+=dot([B.X(S.r),B.Y(R.cd)],'ink',5);
    $('ad_fig').innerHTML=s;
    const how={trip:'by the trip',natural:'natural',bubble:'after a laminar bubble'},z=R.top;
    tiles('ad_tiles',[['c<sub>d</sub>, (23)',R.cd==null?'—':f(R.cd,5),R.cd==null?'separation: (23) does not apply':near?`test at Re = 6 × 10<sup>6</sup>: ${f(T[2],5)}`:'both sides'],['Friction part',R.cd==null?'—':f(100*R.fr/R.cd,0)+'%',R.cd==null?'':`c<sub>d,f</sub> = ${f(R.fr,5)}`],['Transition, upper side',z.turn==null?'none':`x/c = ${f(z.turn,2)}`,z.turn==null?'laminar':how[z.how]],['Separation, upper side',z.off==null?'none':`x/c = ${f(z.off,2)}`,z.off==null?'up to x/c = 0.975':z.end.lam?'laminar':'turbulent']]);
    $('ad_short').innerHTML=`NACA 00${String(t).padStart(2,'0')}, Re = ${sci(Re,3)}, c<sub>l</sub> = ${f(R.cl,2)} (inviscid)`;
  }
})();
/* calculation and test, trip at 5% of the chord */
$('cmp_tab').innerHTML='<thead><tr><th class="l">α</th><th>c<sub>d</sub>, computed</th><th>c<sub>d</sub>, test</th><th>Difference</th><th>Friction part</th></tr></thead><tbody>'+TEST.map(([a,,cd])=>{const r=AIR(12,a,6e6,0.05);return `<tr><td class="l">${f(a,2)}°</td><td>${f(r.cd,5)}</td><td>${f(cd,5)}</td><td>${r.cd>cd?'+':''}${f(100*(r.cd/cd-1),0)}%</td><td>${f(100*r.fr/r.cd,0)}%</td></tr>`;}).join('')+'</tbody>';

/* =====================================================================
   Worked examples
   ===================================================================== */
watch(['e1_n','e1_d','e1_V'],()=>{const n=num('e1_n'),d=num('e1_d'),V=num('e1_V');if(bad('e1_tab',n>=1&&d>0&&V>0))return;const ds=d/(n+1),th=n*d/((n+1)*(n+2));
  exTable('e1_tab',[['δ*/δ','1 − n/(n + 1) = 1/(n + 1), from (4)',f(1/(n+1),4)],['δ* (mm)','',f(ds,3),null,1],['θ/δ','n/(n + 1) − n/(n + 2), from (5)',f(th/d,4)],['θ (mm)','',f(th,3),null,1],['H','δ*/θ = (n + 2)/n (5)',f(ds/th,3),null,1],['Missing mass flow (kg/(s·m))','ρu<sub>e</sub>δ*',f(RHO*V*ds/1000,4)],['Missing momentum flow (N/m)','ρu<sub>e</sub>²θ',f(RHO*V*V*th/1000,4)]]);});
watch(['e2_L','e2_b','e2_V'],()=>{const L=num('e2_L'),b=num('e2_b'),V=num('e2_V');if(bad('e2_tab',L>0&&b>0&&V>0))return;const Re=V*L/NU,q=0.5*RHO*V*V,c=BL.lam.cf(Re),C=BL.lam.CF(Re);
  exTable('e2_tab',[['Re<sub>L</sub>','ρ<sub>∞</sub>V<sub>∞</sub>L/μ<sub>∞</sub>',sci(Re,4)],['δ at x = L (mm)','5.0L/√Re<sub>L</sub> (10)',f(5000*L/Math.sqrt(Re),2),null,1],['δ* at x = L (mm)','1.72L/√Re<sub>L</sub> (10)',f(1721*L/Math.sqrt(Re),2)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,1)],['c<sub>f</sub> at x = L','0.664/√Re<sub>L</sub> (11)',f(c,6)],['τ<sub>w</sub> at x = L (N/m²)','q<sub>∞</sub>c<sub>f</sub> (2)',f(q*c,4),null,1],['C<sub>f</sub>','1.328/√Re<sub>L</sub> (11)',f(C,6)],['Drag, both sides (N)','2q<sub>∞</sub>LbC<sub>f</sub>',f(2*q*L*b*C,4),null,1]]);
  $('e2_note').innerHTML=Re<=5e5?`Re<sub>L</sub> is below 5 × 10<sup>5</sup>, so laminar flow is a reasonable assumption on a smooth plate. The shear stress at a quarter of the length is twice that at the trailing edge, since τ<sub>w</sub> ∝ 1/√x.`:`Re<sub>L</sub> is above 5 × 10<sup>5</sup>. The rear part of such a plate would normally be turbulent, and the drag higher than this value; see Example 4.`;});
(function(){   // assumed profiles in the momentum integral
  const Q=[['Straight line, s',1,1/2,1/6],['Parabola, 2s − s²',2,1/3,2/15],['Cubic, (3s − s³)/2',1.5,3/8,39/280],['Sine, sin(πs/2)',Math.PI/2,1-2/Math.PI,2/Math.PI-1/2],['Quartic, 2s − 2s³ + s⁴',2,3/10,37/315]],c0=2*FLAT.fw,row=(n,d,ds,t,c,H,h)=>`<tr><td class="l">${n}</td><td>${f(d,2)}</td><td>${f(ds,3)}</td><td>${f(t,3)}</td><td class="${h?'hl':''}">${f(c,3)}</td><td>${f(H,2)}</td><td>${n[0]==='B'?'':(c>c0?'+':'')+f(100*(c/c0-1),1)+'%'}</td></tr>`;
  $('e3_tab').innerHTML='<thead><tr><th class="l">Profile</th><th>δ√Re<sub>x</sub>/x</th><th>δ*√Re<sub>x</sub>/x</th><th>θ√Re<sub>x</sub>/x</th><th>c<sub>f</sub>√Re<sub>x</sub></th><th>H</th><th>Error</th></tr></thead><tbody>'+Q.map(([n,g,d,t],i)=>{const D=Math.sqrt(2*g/t);return row(n,D,d*D,t*D,2*g/D,d/t,i===1);}).join('')+row('Blasius, exact',FLAT.d99,FLAT.ds,FLAT.th,c0,FLAT.H)+'</tbody>';
})();
watch(['e4_c','e4_V','e4_r'],()=>{const c=num('e4_c'),V=num('e4_V'),r=num('e4_r');if(bad('e4_tab',c>0&&V>0&&r>0))return;const Re=V*c/NU,q=0.5*RHO*V*V,D=C=>f(2*q*c*C,2),A=r*(BL.tur.CF(r)-BL.lam.CF(r)),m=BL.mixed(Re,r);
  exTable('e4_tab',[['Re','ρ<sub>∞</sub>V<sub>∞</sub>c/μ<sub>∞</sub>',sci(Re,4)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,2)],{sect:'(a) Laminar'},['C<sub>f</sub>','1.328/√Re (11)',f(BL.lam.CF(Re),6)],['D′ (N/m)','2q<sub>∞</sub>cC<sub>f</sub>',D(BL.lam.CF(Re)),null,1],{sect:'(b) Turbulent'},['C<sub>f</sub>','0.074/Re<sup>1/5</sup> (14)',f(BL.tur.CF(Re),6)],['D′ (N/m)','2q<sub>∞</sub>cC<sub>f</sub>',D(BL.tur.CF(Re)),null,1],
    {sect:'(c) Laminar, then turbulent'},['x<sub>cr</sub> (m)','Re<sub>x,cr</sub>ν/V<sub>∞</sub>',Re>r?f(r*NU/V,3):'none: Re is below the critical value'],['C<sub>f</sub>',Re>r?`0.074/Re<sup>1/5</sup> − ${f(A,0)}/Re (16)`:'1.328/√Re (11)',f(m,6)],['D′ (N/m)','2q<sub>∞</sub>cC<sub>f</sub>',D(m),null,1],['D′ (N/m), θ continuous at x<sub>cr</sub>','momentum integral (13)',D(BL.joined(Re,r))]]);});
watch(['e5_V','e5_x','e5_y'],()=>{const V=num('e5_V'),x=num('e5_x'),y=num('e5_y');if(bad('e5_tab',V>0&&x>0&&y>0))return;const Re=V*x/NU,c=BL.tur.cf(Re),tw=0.5*RHO*V*V*c,ut=Math.sqrt(tw/RHO),l=NU/ut,d=x*BL.tur.delta(Re);
  exTable('e5_tab',[['Re<sub>x</sub>','ρ<sub>∞</sub>V<sub>∞</sub>x/μ<sub>∞</sub>',sci(Re,4)],['c<sub>f</sub>','0.0592/Re<sub>x</sub><sup>1/5</sup> (14)',f(c,5)],['τ<sub>w</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²c<sub>f</sub>',f(tw,3)],['u<sub>τ</sub> (m/s)','√(τ<sub>w</sub>/ρ) (17)',f(ut,3),null,1],['ν/u<sub>τ</sub> (μm)','length in wall units',f(1e6*l,2)],['Viscous sublayer (μm)','y = 5ν/u<sub>τ</sub>',f(5e6*l,1),null,1],[`y at y⁺ = ${y} (μm)`,'y⁺ν/u<sub>τ</sub>',f(1e6*l*y,1),null,1],['δ (mm)','0.37x/Re<sub>x</sub><sup>1/5</sup> (14)',f(1000*d,1)],['δ⁺','u<sub>τ</sub>δ/ν',f(d/l,0)]]);
  $('e5_note').innerHTML=`The sublayer takes up ${f(500*l/d,2)}% of the layer. A surface counts as smooth as long as its roughness stays inside it.`;});
watch(['e6_U','e6_L'],()=>{const U=num('e6_U'),L=num('e6_L');if(bad('e6_tab',U>0&&L>0))return;const n=1.46e-5,s=BL.howarth.sep,t=Math.sqrt(BL.howarth.theta2(s)*n*L/U);
  exTable('e6_tab',[['(1 − x/L)<sup>−6</sup>','1 + 0.09/0.075, from λ = −0.09 (22)',f(2.2,2)],['x<sub>sep</sub>/L','1 − 2.2<sup>−1/6</sup>',f(s,4),null,1],['x<sub>sep</sub> (m)','',f(s*L,3),null,1],['u<sub>e</sub> there (m/s)','U(1 − x/L)',f(U*(1-s),2)],['Loss of speed','x<sub>sep</sub>/L',f(100*s,1)+'%'],['Pressure rise, (p − p<sub>0</sub>)/(½ρU²)','1 − (u<sub>e</sub>/U)², Bernoulli, p<sub>0</sub> at x = 0',f(1-(1-s)**2,3)],['θ there (mm)','√(0.09νL/U)',f(1000*t,3),null,1]]);});
watch(['e7_c','e7_V','e7_l','e7_d'],()=>{const c=num('e7_c'),V=num('e7_V'),l=num('e7_l'),d=num('e7_d');if(bad('e7_tab',c>0&&V>0&&isFinite(l)&&d>0))return;const Re=V*c/NU,q=0.5*RHO*V*V,e=2*BL.tur.CF(Re);
  exTable('e7_tab',[['Re','ρ<sub>∞</sub>V<sub>∞</sub>c/μ<sub>∞</sub>',sci(Re,4)],['c<sub>d,f</sub>, flat plate','2 × 0.074/Re<sup>1/5</sup> (14)',f(e,5),null,1],['D′<sub>f</sub> (N/m)','q<sub>∞</sub>c c<sub>d,f</sub>',f(q*c*e,2),null,1],['D′ (N/m)','q<sub>∞</sub>c c<sub>d</sub>, measured c<sub>d</sub>',f(q*c*d,2),null,1],['Flat plate against measurement','c<sub>d,f</sub>/c<sub>d</sub>',f(100*e/d,0)+'%'],['L′ (N/m)','q<sub>∞</sub>c c<sub>l</sub>',f(q*c*l,1)],['L′/D′','c<sub>l</sub>/c<sub>d</sub>',f(l/d,1),null,1],['Power (W per meter of span)','D′V<sub>∞</sub>',f(q*c*d*V,0),null,1]]);});

/* =====================================================================
   Self-check quiz
   ===================================================================== */
(function(){
  const Q=[
    ['At the surface of a body at rest the velocity of the air is…',['V<sub>∞</sub>','the value given by potential flow','zero','half the edge value'],2,'The no-slip condition. The steep rise from zero to u<sub>e</sub> causes the wall shear stress.'],
    ['Along a laminar flat plate, the thickness at 4 times the distance from the leading edge is…',['the same','2 times as large','4 times as large','16 times as large'],1,'δ = 5.0x/√Re<sub>x</sub> grows as √x.'],
    ['Along the same plate, the wall shear stress at 4 times the distance is…',['half as large','the same','twice as large','a quarter as large'],0,'c<sub>f</sub> = 0.664/√Re<sub>x</sub> falls as 1/√x. A thicker layer has a gentler slope at the wall.'],
    ['What does the displacement thickness δ* measure?',['Where u = 0.99u<sub>e</sub>','How far the outer streamlines are pushed away','The drag of the plate','The height of the viscous sublayer'],1,'The missing mass flow is ρu<sub>e</sub>δ*. For the outer flow the body is thicker by δ*.'],
    ['Across a thin boundary layer, from the wall to its edge, the pressure…',['rises to the stagnation value','falls to zero','is practically constant','follows Bernoulli’s equation'],2,'∂p/∂y = 0 in (7). Bernoulli’s equation does not hold in the layer, since friction acts there.'],
    ['The Blasius equation is integrated from the wall with the guess f″(0) = 0.4. Far away f′ ends…',['at 1','below 1','above 1','at zero'],2,'The correct value is 0.332. The run ends at (0.4/0.332)<sup>2/3</sup> = 1.13.'],
    ['On one side of a flat plate, θ at the trailing edge is 0.5 mm, L = 1 m. The average friction coefficient is…',['0.0005','0.001','0.002','0.05'],1,'C<sub>f</sub> = 2θ(L)/L = 0.001, by (13). This holds for laminar and turbulent flow.'],
    ['Why does a turbulent layer have more friction than a laminar one at the same Re<sub>x</sub>?',['The viscosity of the air is higher','Its profile is steeper at the wall','It is thinner','The pressure is higher'],1,'Eddies bring fast fluid close to the wall. The layer is thicker, not thinner, but the slope at the wall is larger.'],
    ['Transition on a plate moves toward the leading edge when…',['the surface is polished','the stream becomes quieter','the surface is roughened','the pressure falls along the plate'],2,'Roughness adds disturbances. The other three delay transition.'],
    ['At Re = 10<sup>7</sup>, C<sub>f</sub> of a plate that is turbulent from the leading edge is about…',['0.0004','0.003','0.03','0.3'],1,'0.074/(10<sup>7</sup>)<sup>1/5</sup> = 0.00295. The laminar value would be 0.0004.'],
    ['The outer flow slows down in the flow direction. Then at the wall the profile…',['is curved so that it has an inflection point farther out','is a straight line','has its largest slope','does not change'],0,'By (19) the curvature at the wall has the sign of dp/dx, which is positive here. Near the edge it is negative, so it changes sign in between.'],
    ['At the point of separation in steady two-dimensional flow…',['the pressure is zero','the wall shear stress is zero','the outer velocity is zero','transition takes place'],1,'(∂u/∂y)<sub>w</sub> = 0. Downstream the flow at the wall is reversed.'],
    ['The dimples of a golf ball reduce its drag because…',['they reduce the skin friction','they keep the layer laminar','the turbulent layer separates later, and the wake is narrower','they make the ball lighter'],2,'Friction rises a little. The pressure drag, which is most of the drag of a blunt body, falls a lot.'],
    ['Potential flow gives laminar separation on a cylinder at 104.5°, and experiments show about 80°. The main reason is…',['errors in the boundary-layer equations','the wake changes the outer flow','the air is compressible','a rough surface'],1,'The boundary layer was computed for a pressure distribution that the real flow, with its wide wake, does not have.'],
    ['Most of the drag of an NACA 0012 at α = 0 and Re = 6 × 10<sup>6</sup> is…',['skin friction','pressure drag','induced drag','wave drag'],0,'About five sixths. The flow stays attached. A cylinder as thick as this airfoil would have several times the drag, nearly all of it pressure drag.']];
  const box=$('quiz'),ans={};
  box.innerHTML=Q.map((q,i)=>`<div class="qitem" role="group" aria-labelledby="qt${i}"><p class="qt" id="qt${i}"><span class="qn">${i+1}</span>${q[0]}</p><div class="opts">${q[1].map((o,j)=>`<label id="ql${i}_${j}"><input type="radio" name="q${i}" value="${j}"> <span>${o}</span></label>`).join('')}</div><p class="fb" id="qf${i}" hidden></p></div>`).join('');
  const score=()=>{const n=Object.keys(ans).length,c=Object.values(ans).filter(Boolean).length;$('q_score').textContent=n?`Score: ${c} / ${n} answered (${Q.length} total)`:'';};
  Q.forEach((q,i)=>{box.querySelectorAll(`input[name="q${i}"]`).forEach(inp=>inp.addEventListener('change',()=>{
    const j=+inp.value,ok=j===q[2];ans[i]=ok;
    q[1].forEach((_,k)=>{const l=$(`ql${i}_${k}`);l.classList.remove('right','wrong');if(k===q[2])l.classList.add('right');else if(k===j)l.classList.add('wrong');});
    const fb=$('qf'+i);fb.hidden=false;fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${q[3]}`;score();}));});
})();
