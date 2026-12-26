/* Chapter 4 · Incompressible flow over airfoils. Uses airfoil.js (AF), potential.js (PF), helpers.js, kit.js and flowkit.js. γ is the vortex
   sheet strength here, not the ratio of specific heats, which plays no part. */
const hooks={};
const RHO=1.225, MU=1.789e-5, TAU=2*Math.PI, RD=180/Math.PI;
const halo=(x,y,t,a='start',c='ink',bg='bg')=>`<text x="${fx(x)}" y="${fx(y)}" class="flab" text-anchor="${a}" style="fill:var(--${c});paint-order:stroke;stroke:var(--${bg});stroke-width:4px">${t}</text>`;
const shape=(pts,extra='')=>`<polygon points="${pts.map(p=>fx(p[0])+','+fx(p[1])).join(' ')}" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.2" stroke-linejoin="round" ${extra}/>`;
/* a curve cut off at the limits lo and hi of a plot; the cut ends lie on the limit */
function clipped(l,lo,hi,X,Y,c,w=2.4,extra=''){let part=[],o='';const out=q=>!(q[1]<=hi&&q[1]>=lo),flush=()=>{if(part.length>1)o+=pl(part,c,w,extra);part=[];};
  const edge=(a,b)=>{const y=b[1]>hi?hi:lo,t=isFinite(b[1])?(y-a[1])/(b[1]-a[1]):1;return [X(a[0]+t*(b[0]-a[0])),Y(y)];};
  l.forEach((q,i)=>{const p=l[i-1];if(!out(q)){if(p&&out(p))part.push(edge(q,p));part.push([X(q[0]),Y(q[1])]);}else{if(p&&!out(p))part.push(edge(p,q));flush();}});flush();return o;}
const range=(a,b,s)=>{const o=[];for(let v=Math.ceil(a/s-1e-9)*s;v<=b+1e-9;v+=s)o.push(Math.abs(v)<1e-9?0:+v.toFixed(6));return o;};
const nacaName=(m,p,t)=>`NACA ${m?m:0}${m?p:0}${String(t).padStart(2,'0')}`;

/* =====================================================================
   Static figures: vortex sheet, trailing edge, starting vortex, thin airfoil
   ===================================================================== */
(function(){
  const mid='text-anchor="middle"';
  /* vortex sheet seen from its edge */
  let k='vs',s=markers(k);
  const wave=x=>112-14*Math.sin((x-30)/360*Math.PI);
  const w=[];for(let x=30;x<=390;x+=6)w.push([x,wave(x)]);s+=pl(w,'accent',2);
  for(let x=48;x<=380;x+=30){const y=wave(x);s+=`<circle cx="${x}" cy="${fx(y)}" r="9" fill="none" style="stroke:var(--accent)" stroke-width="1.6"/>`+arrow([x-3,y-9],[x+4,y-9],'accent',k,1.4);}
  s+=arrow([150,58],[262,58],'exp',k,2.4)+tx([206,48],'u₁, just above','flab',mid+' style="fill:var(--exp)"');
  s+=arrow([150,146],[212,146],'comp',k,2.4)+tx([206,168],'u₂, just below','flab',mid+' style="fill:var(--comp)"');
  s+=`<rect x="118" y="68" width="170" height="60" fill="none" style="stroke:var(--ink)" stroke-width="1.4" stroke-dasharray="5 4"/>`;
  s+=tx([22,30],'strength γ(s) per unit length','flab','style="fill:var(--accent)"')+tx([210,206],'γ = u₁ − u₂','flab',mid);
  $('vs_fig').innerHTML=s;
  /* the two kinds of trailing edge */
  k='te';s=markers(k);
  s+=`<path d="M12,58 L150,104 L12,122" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.2"/>`+dot([150,104],'accent',5);
  s+=arrow([84,72],[128,87],'exp',k,2.4)+arrow([84,122],[130,116],'comp',k,2.4)+tx([112,66],'V₁','flab','style="fill:var(--exp)"')+tx([102,142],'V₂','flab','style="fill:var(--comp)"');
  s+=tx([100,30],'Finite angle','flab',mid)+tx([100,184],'V₁ = V₂ = 0','flab',mid);
  s+=`<path d="M222,56 C280,66 330,92 372,112 C325,104 275,102 222,112" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.2"/>`+dot([372,112],'accent',5);
  s+=arrow([362,96],[408,120],'exp',k,2.4)+arrow([350,120],[398,136],'comp',k,2.4)+tx([376,88],'V₁','flab','style="fill:var(--exp)"')+tx([346,142],'V₂','flab','style="fill:var(--comp)"');
  s+=tx([315,30],'Cusp','flab',mid)+tx([315,184],'V₁ = V₂ ≠ 0','flab',mid);
  $('te_fig').innerHTML=s;
  /* starting vortex */
  k='sv';s=markers(k);
  const F=AF.naca(0.03,0.4,0.13),put=([x,y],a=0.16)=>[62+120*(x*Math.cos(a)+y*Math.sin(a)),92-120*(y*Math.cos(a)-x*Math.sin(a))];
  s+=`<rect x="14" y="30" width="392" height="132" rx="20" fill="none" style="stroke:var(--ink)" stroke-width="1.6" stroke-dasharray="6 5"/>`;
  s+=`<ellipse cx="120" cy="100" rx="88" ry="46" fill="none" style="stroke:var(--exp)" stroke-width="1.6" stroke-dasharray="4 4"/><circle cx="332" cy="104" r="42" fill="none" style="stroke:var(--comp)" stroke-width="1.6" stroke-dasharray="4 4"/>`;
  s+=arrow([112,54],[128,54],'exp',k,1.8)+arrow([340,62],[326,62],'comp',k,1.8);
  s+=shape(F.outline(60).map(q=>put(q)));
  const sp=[];for(let i=0;i<=150;i++){const t=i/150*5*Math.PI,r=2+24*i/150;sp.push([332+r*Math.cos(t),104+r*Math.sin(t)]);}s+=pl(sp,'comp',1.8);
  s+=arrow([200,14],[150,14],'muted',k,1.6)+tx([208,18],'the airfoil moves away','axlab');
  s+=tx([120,184],'Γ, clockwise','flab',mid+' style="fill:var(--exp)"')+tx([332,184],'−Γ, starting vortex','flab',mid+' style="fill:var(--comp)"')+tx([210,212],'Around both: Γ − Γ = 0, as before the start','flab',mid);
  $('sv_fig').innerHTML=s;
  /* camber line as a streamline */
  k='tn';s=markers(k);
  const z=x=>4*0.15*x*(1-x),P=x=>[56+300*x,150-300*z(x)],c=[];for(let i=0;i<=40;i++)c.push(P(i/40));
  s+=ln(P(0),P(1),'mach',1.4,'stroke-dasharray="6 5"')+pl(c,'accent',2.6);
  for(let i=1;i<12;i++){const q=[56+300*i/12,150];s+=`<circle cx="${fx(q[0])}" cy="150" r="7" fill="none" style="stroke:var(--exp)" stroke-width="1.4"/>`+arrow([q[0]-2,143],[q[0]+3,143],'exp',k,1.1);}
  s+=arrow([8,176],[50,160],'stream',k,2.2)+tx([8,198],'V∞ at the angle α','flab','style="fill:var(--stream)"');
  const q=P(0.25),d=0.6*(1-0.5),n=[-d/Math.hypot(1,d),-1/Math.hypot(1,d)];
  s+=arrow(q,[q[0]+48*n[0],q[1]+48*n[1]],'ink',k,2)+dot(q,'ink',3.4)+tx([q[0]+4,q[1]-46],'normal velocity: V∞(α − dz/dx) + w = 0','flab');
  s+=tx([214,96],'camber line z(x)','flab',mid+' style="fill:var(--accent)"')+tx([232,184],'vortex sheet γ(x) on the chord','flab',mid+' style="fill:var(--exp)"')+tx([362,154],'x','flab');
  $('tn_fig').innerHTML=s;
})();

/* =====================================================================
   Interactive 1 · NACA four-digit airfoils
   ===================================================================== */
(function(){
  const go=sched(render);
  const S=controls('na_ctl',[{k:'m',id:'na_m',label:'Largest camber m, first digit',unit:'% of c',min:0,max:9,step:1,v:2,dec:0,aria:'Largest camber slider'},{k:'p',id:'na_p',label:'Its position p, second digit',unit:'tenths of c',min:2,max:7,step:1,v:4,dec:0,aria:'Position of the largest camber slider'},
    {k:'t',id:'na_t',label:'Thickness t, last two digits',unit:'% of c',min:4,max:24,step:1,v:12,dec:0,aria:'Thickness slider'}],go);
  presets('na_pre',[['NACA 0012',{m:0,p:4,t:12}],['NACA 2412',{m:2,p:4,t:12}],['NACA 4415',{m:4,p:4,t:15}],['NACA 6409',{m:6,p:4,t:9}]],S);renderers.push(go);
  const x0=70,W=620,y0=165,X=x=>x0+W*x,Y=y=>y0-W*y;
  function render(){
    const m=Math.round(S.m),p=Math.round(S.p),t=Math.round(S.t),F=AF.naca(m/100,p/10,t/100),k='na',mid='text-anchor="middle"',pp=m?p/10:0.3;
    let s=markers(k)+shape(F.outline(160).map(q=>[X(q[0]),Y(q[1])]));
    s+=ln([X(0),Y(0)],[X(1),Y(0)],'mach',1.5,'stroke-dasharray="7 5"');
    const c=[];for(let i=0;i<=60;i++)c.push([X(i/60),Y(F.zc(i/60))]);s+=pl(c,'accent',2.6);
    const a=Math.atan(F.slope(0));   // the nose circle is centered on the tangent of the camber line, as the series defines it
    s+=`<circle cx="${fx(X(F.nose*Math.cos(a)))}" cy="${fx(Y(F.nose*Math.sin(a)))}" r="${fx(W*F.nose)}" fill="none" style="stroke:var(--exp)" stroke-width="1.5"/>`;
    s+=dot([X(0),Y(0)],'ink',4)+dot([X(1),Y(0)],'ink',4)+tx([X(0)-8,Y(0)+30],'leading edge','flab',mid)+tx([X(1),Y(0)+26],'trailing edge','flab',mid);
    const up=F.side(0.3,1),lo=F.side(0.3,-1);s+=arrow([X(0.3),Y(F.zc(0.3))],[X(up[0]),Y(up[1])],'exp',k,1.6)+arrow([X(0.3),Y(F.zc(0.3))],[X(lo[0]),Y(lo[1])],'exp',k,1.6);
    s+=tx([X(0.3),Y(lo[1])+20],`thickness t = ${t}% at x = 0.3c`,'flab',mid+' style="fill:var(--exp)"');
    if(m){const h=Y(F.side(pp,1)[1])-16;s+=ln([X(pp),Y(0)],[X(pp),h],'accent',1.2,'stroke-dasharray="3 3"')+dot([X(pp),Y(F.zc(pp))],'accent',4.5)+tx([X(pp)+(pp<0.75?6:0),h-4],`largest camber m = ${m}% at x = ${f(pp,1)}c`,'flab','style="fill:var(--accent)"');}
    s+=arrow([X(0.5),296],[X(0),296],'muted',k,1.4)+arrow([X(0.5),296],[X(1),296],'muted',k,1.4)+halo(X(0.5),301,'chord c','middle');
    $('na_fig').innerHTML=s;
    const T=AF.thin(0,m/100,p/10);
    tiles('na_tiles',[['Name',nacaName(m,p,t).slice(5),m?'cambered':'symmetric'],['Largest camber',`${m}%`,m?`at x = ${f(pp,1)}c`:'none'],['Thickness',`${t}%`,'at x = 0.3c'],['α<sub>L=0</sub>',m?f(T.a0*RD,2)+'°':'0°','thin airfoil theory, Section 4.8']]);
    $('na_short').textContent=nacaName(m,p,t);
  }
})();

/* =====================================================================
   Interactive 2 · The Kutta condition (Joukowski airfoil: exact)
   ===================================================================== */
(function(){
  const go=sched(render),ZOOM=0.02;
  const S=controls('ku_ctl',[{k:'k',id:'ku_k',label:'Circulation, % of the Kutta value',unit:'%',min:0,max:160,step:2,v:40,dec:0,aria:'Circulation slider'},{k:'a',id:'ku_a',label:'Angle of attack, α',unit:'degrees',min:0,max:12,step:0.5,v:8,dec:1,aria:'Angle of attack slider'},
    {k:'h',id:'ku_h',label:'Camber (circle center h/b)',unit:'',min:0,max:0.15,step:0.01,v:0.05,aria:'Camber slider'}],go);
  presets('ku_pre',[['No circulation',{k:0}],['Too little: 40%',{k:40}],['The Kutta condition: 100%',{k:100}],['Too much: 150%',{k:150}]],S);renderers.push(go);
  const A={x:20,y:32,w:480,h:300,u:250,ox:195,oy:180},B={x:520,y:32,w:220,h:300},E=0.1;
  function render(){
    const kk=S.k/100,J=AF.joukowski(E,S.h,S.a/RD,kk,PF.cylinder),C=J.C,a=J.a,k='ku',XE=6.5;
    const te=J.place(a*Math.cos(J.te),a*Math.sin(J.te)),PA=([x,y])=>[A.ox+A.u*x,A.oy-A.u*y],PB=([x,y])=>[B.x+B.w*0.5+B.w/2/ZOOM*(x-te[0]),B.y+B.h/2-B.w/2/ZOOM*(y-te[1])];
    const far=c=>{let lo=-9,hi=9;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(C.psi(-XE,m)<c)lo=m;else hi=m;}return [-XE,(lo+hi)/2];};
    const inA=q=>q[0]>A.x-30&&q[0]<A.x+A.w+30&&q[1]>A.y-30&&q[1]<A.y+A.h+30,inB=q=>q[0]>B.x-60&&q[0]<B.x+B.w+60&&q[1]>B.y-60&&q[1]<B.y+B.h+60;
    const show=(l,P,ok,c,w)=>{let o='',part=[];const flush=()=>{if(part.length>1)o+=pl(part,c,w);part=[];};l.forEach(q=>{const z=P(J.place(...q));if(ok(z))part.push(z);else flush();});flush();return o;};
    const follow=(p,h)=>PF.trace(C.vel,p,h,q=>Math.abs(q[0])>XE||Math.hypot(...q)<a*0.999,1400);
    let s=`<defs>${region('kua',A.x,A.y,A.w,A.h)}${region('kub',B.x,B.y,B.w,B.h)}</defs>${markers(k)}`,sa='',sb='';
    for(let i=-8;i<8;i++){const l=follow(far((i+0.5)*0.36),0.05);sa+=show(l,PA,inA,'stream',1.6);if(i%3===0){const v=l.map(q=>PA(J.place(...q)));sa+=head(v,0.24,'stream')+head(v,0.8,'stream');}}
    for(let i=-12;i<12;i++){const l=follow(far((i+0.5)*0.035),0.02);sb+=show(l,PB,inB,'stream',1.6);if(i%2===0){const v=l.map(q=>PB(J.place(...q))).filter(inB);if(v.length>12)sb+=head(v,0.72,'stream');}}
    J.stag.forEach((t,i)=>{const r=a*1.004,l=[[a*Math.cos(t),a*Math.sin(t)],...follow([r*Math.cos(t),r*Math.sin(t)],i?0.02:-0.02)];sa+=show(l,PA,inA,'accent',2.4);if(i)sb+=show(l,PB,inB,'accent',2.4);});
    const N=720,ring=[];for(let i=0;i<=N;i++){const t=J.te+TAU*i/N;ring.push(J.place(a*Math.cos(t),a*Math.sin(t)));}
    const fine=[];for(let i=-300;i<=300;i++){const t=J.te+0.7*i/300;fine.push(PB(J.place(a*Math.cos(t),a*Math.sin(t))));}
    sa+=shape(ring.map(PA));sb+=shape(fine);
    const st=J.stag.map(t=>J.place(a*Math.cos(t),a*Math.sin(t)));st.forEach(q=>{sa+=dot(PA(q),'accent',5.5);});sb+=dot(PB(st[1]),'accent',6);
    s+=`<g clip-path="url(#kua)">${sa}</g><g clip-path="url(#kub)">${sb}</g>`;
    [A,B].forEach(R=>{s+=`<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" fill="none" class="axis"/>`;});
    const z=PA(te);s+=`<rect x="${fx(z[0]-ZOOM*A.u)}" y="${fx(z[1]-ZOOM*A.u*B.h/B.w)}" width="${fx(2*ZOOM*A.u)}" height="${fx(2*ZOOM*A.u*B.h/B.w)}" fill="none" style="stroke:var(--ink)" stroke-width="1.4"/>`;
    s+=tx([A.x,20],'Streamlines','flab')+tx([B.x,20],'Trailing edge, enlarged 22 times','flab');
    const fast=!isFinite(J.edge);s+=halo(B.x+B.w-8,B.y+B.h-12,fast?'at the edge: V → ∞':`at the edge: V = ${f(J.edge,2)} V∞`,'end',fast?'comp':'ink');
    /* pressure coefficient along the chord */
    const M=360,cp=[];let nose=0;for(let i=0;i<=M;i++){const t=J.te+TAU*(i+(i===0?1e-6:i===M?-1e-6:0))/M,[x]=J.foil(a*Math.cos(t),a*Math.sin(t)),v=i===0||i===M?J.edge:J.speed(t);cp.push([x,v*v-1]);if(x<cp[nose][0])nose=i;}
    const hi=Math.max(2,Math.min(8,Math.ceil(Math.max(...cp.slice(20,-20).map(q=>q[1]))+0.3))),D=frame({x0:60,y0:376,w:680,h:180,xmin:0,xmax:1,ymin:-1.15,ymax:hi,xt:[0,0.25,0.5,0.75,1],yt:range(-1,hi,hi>4?2:1).concat(hi>4?[-1]:[]).filter((v,i,l)=>l.indexOf(v)===i),fy:v=>f(-v,0),xlab:'x/c',ylab:'Cₚ',ylabdx:34});
    s+=D.svg+ln([D.X(0),D.Y(0)],[D.X(1),D.Y(0)],'mach',1.2)+clipped(cp.slice(nose),-1.15,hi,D.X,D.Y,'comp')+clipped(cp.slice(0,nose+1),-1.15,hi,D.X,D.Y,'exp');
    if(fast)s+=halo(D.X(1)-12,D.Y(hi)+18,'suction peak at the sharp edge','end',kk>1?'exp':'comp');
    $('ku_fig').innerHTML=s;
    const Q=J.foil(a*Math.cos(J.stag[1]),a*Math.sin(J.stag[1])),onU=J.stag[1]>J.te+1e-6,kutta=Math.abs(kk-1)<1e-9;
    tiles('ku_tiles',[['Γ/(V<sub>∞</sub>c)',f(J.circ,3),`${f(S.k,0)}% of the Kutta value`],['c<sub>l</sub> = 2Γ/(V<sub>∞</sub>c)',f(J.cl,3),'any value is a solution'],['Rear stagnation point',kutta?'at the edge':`x/c = ${f(Q[0],3)}`,kutta?'the Kutta condition':onU?'on the upper side':'on the lower side'],['V/V<sub>∞</sub> at the edge',fast?'∞':f(J.edge,2),fast?'not possible in a real flow':'the same on both sides']]);
    $('ku_short').innerHTML=kutta?'The flow leaves the trailing edge smoothly':kk<1?'Too little circulation: the air turns around the edge from below':'Too much circulation: the air turns around the edge from above';
  }
})();

/* =====================================================================
   Interactive 3 · Thin airfoil theory
   ===================================================================== */
(function(){
  const go=sched(render);
  const S=controls('ta_ctl',[{k:'a',id:'ta_a',label:'Angle of attack, α',unit:'degrees',min:-6,max:12,step:0.5,v:4,dec:1,aria:'Angle of attack slider'},{k:'m',id:'ta_m',label:'Largest camber, m',unit:'% of c',min:0,max:8,step:0.1,v:2,dec:1,aria:'Largest camber slider'},
    {k:'p',id:'ta_p',label:'Its position, p',unit:'x/c',min:0.2,max:0.8,step:0.01,v:0.4,aria:'Position of the largest camber slider'}],go);
  presets('ta_pre',[['Flat plate or symmetric, α = 4°',{a:4,m:0,p:0.4}],['NACA 24XX, α = 4° (Example 5)',{a:4,m:2,p:0.4}],['Camber alone: 4%, α = 0°',{a:0,m:4,p:0.5}],['Zero lift: 4%, α = −4.15°',{a:-4.15,m:4,p:0.4}]],S);renderers.push(go);
  hooks.ta=o=>{S.set(o);$('ta').scrollIntoView({block:'start'});};
  const ox=130,c=500,oy=112,put=(x,z,a)=>[ox+c*(0.25+(x-0.25)*Math.cos(a)+z*Math.sin(a)),oy-c*(z*Math.cos(a)-(x-0.25)*Math.sin(a))];
  dragXY('ta_fig',(X,Y)=>{const q=put(S.p,S.m/100,S.a/RD);return Math.hypot(X-q[0],Y-q[1])<30?[X-q[0],Y-q[1]]:false;},(X,Y)=>{const a=S.a/RD,u=(X-ox)/c-0.25,v=(oy-Y)/c,x=0.25+u*Math.cos(a)-v*Math.sin(a),z=u*Math.sin(a)+v*Math.cos(a);
    S.set({m:Math.max(0,Math.min(8,Math.round(1000*z)/10)),p:Math.max(0.2,Math.min(0.8,Math.round(100*x)/100))});});
  function render(){
    const a=S.a/RD,m=S.m/100,T=AF.thin(a,m,S.p),F=AF.naca(m,S.p,0.1),k='ta',mid='text-anchor="middle"';
    let s=markers(k);
    const l=[];for(let i=0;i<=60;i++)l.push(put(i/60,F.zc(i/60),a));
    s+=ln(put(0,0,a),put(1,0,a),'mach',1.4,'stroke-dasharray="6 5"')+pl(l,'accent',3.4);
    for(let i=0;i<18;i++){const t=Math.PI*(i+0.5)/18,x=(1-Math.cos(t))/2,g=T.gamma(t)*Math.sin(t)/2*Math.PI/18,r=Math.min(20,38*Math.sqrt(Math.abs(g)));if(r>1.6){const q=put(x,F.zc(x),a);s+=`<circle cx="${fx(q[0])}" cy="${fx(q[1])}" r="${fx(r)}" fill="none" style="stroke:var(--${g>0?'exp':'comp'})" stroke-width="1.7"/>`;}}
    s+=arrow([20,oy],[84,oy],'stream',k,2.4)+tx([20,oy-10],'V∞','flab','style="fill:var(--stream)"');
    if(m>0)s+=dot(put(S.p,m,a),'accent',6.5);
    const ok=Math.abs(T.cl)>0.02,cp=ok&&T.xcp>-0.15&&T.xcp<1.15;
    if(cp){const q=put(T.xcp,0,a),L=Math.sign(T.cl)*Math.min(78,18+60*Math.abs(T.cl));s+=arrow([q[0],q[1]],[q[0],q[1]-L],'ink',k,3)+halo(q[0]+8,q[1]-L+(L>0?8:0),"L′ at the center of pressure");}
    else s+=tx([ox+c/2,18],ok?'The center of pressure is off the airfoil':'No lift: only a couple is left',"flab",mid);
    /* load along the chord */
    const lo=-2,hi=6,P=frame({x0:54,y0:236,w:410,h:270,xmin:0,xmax:1,ymin:lo,ymax:hi,xt:[0,0.25,0.5,0.75,1],yt:range(lo,hi,1),fy:v=>f(v,0),xlab:'x/c',ylab:'Load, Cₚ,lower − Cₚ,upper = 2γ/V∞',ylabdx:30});
    const pts=fn=>{const o=[];for(let i=0;i<=240;i++){const t=Math.PI*(0.004+0.996*i/240);o.push([(1-Math.cos(t))/2,2*fn(Math.min(t,Math.PI-1e-7))]);}return o;};
    s+=P.svg+ln([P.X(0),P.Y(0)],[P.X(1),P.Y(0)],'mach',1.2)+clipped(pts(T.first),lo,hi,P.X,P.Y,'mach',2,'stroke-dasharray="6 5"')+clipped(pts(T.rest),lo,hi,P.X,P.Y,'exp',2)+clipped(pts(T.gamma),lo,hi,P.X,P.Y,'accent',2.8);
    /* lift curve */
    const Q=frame({x0:540,y0:236,w:200,h:270,xmin:-8,xmax:12,ymin:-1,ymax:2.5,xt:[-5,0,5,10],yt:range(-1,2.5,0.5),fx:v=>f(v,0),fy:v=>f(v,1),xlab:'α (degrees)',ylab:'cₗ',ylabdx:36});
    const line=z=>range(-8,12,0.25).map(d=>[d,TAU*(d/RD-z)]);
    s+=Q.svg+ln([Q.X(-8),Q.Y(0)],[Q.X(12),Q.Y(0)],'mach',1.2)+ln([Q.X(0),Q.Y(-1)],[Q.X(0),Q.Y(2.5)],'mach',1.2)+clipped(line(0),-1,2.5,Q.X,Q.Y,'mach',1.6,'stroke-dasharray="6 5"')+clipped(line(T.a0),-1,2.5,Q.X,Q.Y,'accent',2.6);
    if(T.a0*RD>-8)s+=dot([Q.X(T.a0*RD),Q.Y(0)],'accent',4.5,true);s+=dot([Q.X(S.a),Q.Y(T.cl)],'accent',6);
    $('ta_fig').innerHTML=s;
    tiles('ta_tiles',[['c<sub>l</sub>',f(T.cl,3),'π(2A<sub>0</sub> + A<sub>1</sub>), (15)'],['α<sub>L=0</sub>',f(T.a0*RD,2)+'°','from (16)'],['c<sub>m,c/4</sub>',f(T.cm,4),'the same at every α, (17)'],['x<sub>cp</sub>/c',ok?f(T.xcp,3):'—',ok?'from (18)':'no lift']]);
    $('ta_out').innerHTML=readout([['A<sub>0</sub>, the only one that contains α',f(T.A[0],5)],['A<sub>1</sub>',f(T.A[1],5)],['A<sub>2</sub>',f(T.A[2],5)],['Moment about the leading edge, c<sub>m,le</sub>',f(T.cmle,4)]]);
    $('ta_short').innerHTML=`c<sub>l</sub> = ${f(T.cl,3)}, c<sub>m,c/4</sub> = ${f(T.cm,3)}`;
  }
})();

/* =====================================================================
   Interactive 4 · Vortex panel method
   ===================================================================== */
(function(){
  const go=sched(render),NS=[6,8,10,14,20,30,40,60,80,120,200],cache={};
  const S=controls('pm_ctl',[{k:'N',id:'pm_N',label:'Number of panels, n',unit:'even',min:6,max:120,step:2,v:20,dec:0,aria:'Number of panels slider'},{k:'a',id:'pm_a',label:'Angle of attack, α',unit:'degrees',min:-4,max:12,step:0.5,v:4,dec:1,aria:'Angle of attack slider'},
    {k:'m',id:'pm_m',label:'Largest camber, m',unit:'% of c',min:0,max:6,step:1,v:2,dec:0,aria:'Largest camber slider'},{k:'t',id:'pm_t',label:'Thickness, t',unit:'% of c',min:4,max:24,step:1,v:12,dec:0,aria:'Thickness slider'}],go);
  presets('pm_pre',[['NACA 2412, 20 panels',{N:20,a:4,m:2,t:12}],['Only 8 panels',{N:8,a:4,m:2,t:12}],['100 panels',{N:100,a:4,m:2,t:12}],['Thin: NACA 2404',{N:60,a:4,m:2,t:4}]],S);renderers.push(go);
  const solve=(m,t,N)=>{const key=[m,t,N].join('|');if(!cache[key]){const old=Object.keys(cache);if(old.length>60)delete cache[old[0]];cache[key]=AF.panels(AF.naca(m/100,0.4,t/100).outline(N));}return cache[key];};
  function render(){
    const N=2*Math.round(S.N/2),m=Math.round(S.m),t=Math.round(S.t),a=S.a/RD,F=AF.naca(m/100,0.4,t/100),B=solve(m,t,N),R=B.at(a),E=solve(m,t,200).at(a),T=AF.thin(a,m/100,0.4),k='pm';
    const X=x=>110+590*x,Y=y=>112-590*y;let s=markers(k);
    s+=`<polygon points="${F.outline(160).map(q=>fx(X(q[0]))+','+fx(Y(q[1]))).join(' ')}" style="fill:var(--soft);stroke:var(--mach)" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    s+=pl([...B.P.map(q=>[X(q.x0),Y(q.y0)]),[X(1),Y(0)]],'body',2);
    B.P.forEach(q=>{s+=dot([X(q.x0),Y(q.y0)],'body',N>60?1.8:3);});if(N<=60)B.P.forEach((q,i)=>{const p=[X(q.x),Y(q.y)];s+=dot(p,'accent',3.2);if(N<=30)s+=arrow(p,[p[0]-20*q.n,p[1]-20*q.c],'accent',k,1.3);});
    s+=arrow([16,112+34*Math.sin(a)],[16+66*Math.cos(a),112+34*Math.sin(a)-66*Math.sin(a)],'stream',k,2.4)+tx([16,86],'V∞','flab','style="fill:var(--stream)"');
    /* pressure coefficient */
    const best=Math.max(...E.mid.map(q=>-q.cp),...R.mid.map(q=>-q.cp)),hi=Math.max(1.5,Math.ceil(2*best+0.3)/2),P=frame({x0:54,y0:236,w:420,h:260,xmin:0,xmax:1,ymin:-1.15,ymax:hi,xt:[0,0.25,0.5,0.75,1],yt:range(-1,hi,hi>7?2:hi>3?1:0.5).concat(hi>7?[-1]:[]).filter((v,i,l)=>l.indexOf(v)===i),fy:v=>f(-v,hi>3?0:1),xlab:'x/c',ylab:'Cₚ',ylabdx:36});
    s+=P.svg+ln([P.X(0),P.Y(0)],[P.X(1),P.Y(0)],'mach',1.2);[[false,'comp'],[true,'exp']].forEach(([u,c])=>{s+=pl(E.mid.filter(q=>q.up===u).map(q=>[P.X(q.x),P.Y(-q.cp)]),c,1.8);R.mid.filter(q=>q.up===u).forEach(q=>{s+=dot([P.X(q.x),P.Y(-q.cp)],c,N>60?2.4:3.8);});});
    /* convergence */
    const cs=NS.map(n=>[n,solve(m,t,n).at(a).cl]),all=[...cs.map(q=>q[1]),T.cl,R.cl],l0=Math.min(...all),l1=Math.max(...all),pad=Math.max(0.02,0.15*(l1-l0)),lg=Math.log10,st=[0.01,0.02,0.05,0.1,0.2].find(z=>(l1-l0+2*pad)/z<=6)||0.5;
    const Q=frame({x0:548,y0:236,w:192,h:260,xmin:lg(5),xmax:lg(240),ymin:l0-pad,ymax:l1+pad,xt:[10,20,50,100,200].map(lg),yt:range(l0-pad,l1+pad,st),fx:v=>f(10**v,0),fy:v=>f(v,2),xlab:'Number of panels',ylab:'cₗ',ylabdx:42});
    s+=Q.svg+ln([Q.X(lg(5)),Q.Y(T.cl)],[Q.X(lg(240)),Q.Y(T.cl)],'mach',1.6,'stroke-dasharray="6 5"')+halo(Q.X(lg(240))-6,Q.Y(T.cl)+(T.cl<(l0+l1)/2?-7:16),'thin airfoil theory','end','muted')+pl(cs.map(q=>[Q.X(lg(q[0])),Q.Y(q[1])]),'accent',2.2)+dot([Q.X(lg(N)),Q.Y(R.cl)],'accent',6);
    $('pm_fig').innerHTML=s;
    tiles('pm_tiles',[['c<sub>l</sub>, '+N+' panels',f(R.cl,3),'from the circulation, (22)'],['c<sub>l</sub>, 200 panels',f(E.cl,3),Math.abs(E.cl)>0.02?`error now ${f(100*(R.cl/E.cl-1),1)}%`:''],['c<sub>l</sub>, thin airfoil',f(T.cl,3),'no thickness'],['c<sub>d</sub> from the pressures',f(R.cd,4),'exact value: 0']]);
    $('pm_short').innerHTML=`${nacaName(m,4,t)}: ${N+1} equations, ${N+1} unknowns`;
  }
})();

/* =====================================================================
   Interactive 5 · Theory and measurement, NACA 0012
   ===================================================================== */
(function(){
  /* C. L. Ladson, NASA TM 4074 (1988), Re = 6 million, M = 0.15, transition fixed with 120 grit: [α in degrees, cl, cd] */
  const FORCE=[[-4.01,-0.4466,0.00843],[-2.12,-0.2425,0.00789],[-0.01,-0.0120,0.00811],[2.15,0.2236,0.00823],[4.11,0.4397,0.00879],[6.01,0.6487,0.00842],[8.08,0.8701,0.00995],[10.10,1.0775,0.01175],[11.23,1.1849,0.01248],[12.13,1.2720,0.01282],[13.26,1.3699,0.01408],[14.30,1.4571,0.01628],[15.27,1.5280,0.01790],[16.16,1.5838,0.02093],[17.24,1.6347,0.02519],[18.18,1.1886,0.25194],[19.25,1.1888,0.28015]];
  /* N. Gregory and C. L. O'Reilly, R&M 3726 (1970), Re = 2.88 million, upper surface, digitized by NASA: [x/c, Cp] */
  const CP={0:[[0,1],[0.00235,0.848],[0.00496,0.456],[0.0142,-0.044],[0.0209,-0.175],[0.0474,-0.373],[0.0779,-0.396],[0.0976,-0.419],[0.128,-0.419],[0.15,-0.411],[0.178,-0.403],[0.29,-0.367],[0.322,-0.347],[0.388,-0.308],[0.449,-0.268],[0.514,-0.229],[0.58,-0.19],[0.639,-0.159],[0.704,-0.115],[0.768,-0.065],[0.835,-0.026],[0.896,0.035],[0.96,0.098],[1,0.174]],
    10:[[0,-3.664],[0.00218,-5.044],[0.00873,-5.241],[0.0131,-4.671],[0.0175,-4.321],[0.048,-2.743],[0.0742,-2.261],[0.0983,-1.954],[0.124,-1.735],[0.146,-1.559],[0.177,-1.361],[0.288,-1.008],[0.321,-0.942],[0.384,-0.787],[0.448,-0.654],[0.515,-0.543],[0.576,-0.433],[0.638,-0.344],[0.701,-0.255],[0.766,-0.166],[0.832,-0.099],[0.893,-0.01],[0.959,0.079],[1,0.124]],
    15:[[0,-8.651],[0.00243,-10.179],[0.0045,-9.72],[0.00871,-9.043],[0.013,-8.672],[0.0168,-6.161],[0.0467,-3.998],[0.077,-3.167],[0.0965,-2.686],[0.146,-2.05],[0.175,-1.831],[0.287,-1.236],[0.318,-1.126],[0.381,-0.927],[0.444,-0.727],[0.509,-0.593],[0.576,-0.46],[0.635,-0.348],[0.698,-0.236],[0.761,-0.168],[0.829,-0.099],[0.894,-0.053],[0.955,-0.05],[1,-0.004]]};
  const PICK={0:2,10:7,15:12},B=AF.panels(AF.naca(0,0.4,0.12).outline(200)),go=sched(render);let al=10;
  [0,10,15].forEach(v=>{$('rl_'+v).onclick=()=>{al=v;[0,10,15].forEach(u=>$('rl_'+u).setAttribute('aria-pressed',String(u===v)));go();};});renderers.push(go);
  function render(){
    let s=markers('rl');const A=frame({x0:54,y0:20,w:320,h:360,xmin:-6,xmax:20,ymin:-0.8,ymax:2.4,xt:[-5,0,5,10,15,20],yt:range(-0.5,2,0.5),fx:v=>f(v,0),fy:v=>f(v,1),xlab:'α (degrees)',ylab:'cₗ',ylabdx:36});
    const th=range(-6,20,0.5),D=FORCE[PICK[al]];
    s+=A.svg+ln([A.X(-6),A.Y(0)],[A.X(20),A.Y(0)],'mach',1.2)+clipped(th.map(d=>[d,TAU*d/RD]),-0.8,2.4,A.X,A.Y,'accent',2.4)+clipped(th.map(d=>[d,B.at(d/RD).cl]),-0.8,2.4,A.X,A.Y,'exp',2.4);
    FORCE.forEach(q=>{s+=dot([A.X(q[0]),A.Y(q[1])],'ink',4,true);});s+=dot([A.X(D[0]),A.Y(D[1])],'ink',5.5)+halo(A.X(17.6),A.Y(1.02),'stall','middle');
    const E=B.at(al/RD),hi={0:1,10:7,15:14}[al],P=frame({x0:440,y0:20,w:300,h:360,xmin:0,xmax:1,ymin:-1.15,ymax:hi,xt:[0,0.25,0.5,0.75,1],yt:al===0?range(-1,1,0.5):range(-1,hi,al===10?1:3).filter(v=>v!==-1||al===10).concat(al===15?[-1]:[]),fy:v=>f(-v,al===0?1:0),xlab:'x/c',ylab:`Cₚ at α = ${al}°`,ylabdx:36});
    s+=P.svg+ln([P.X(0),P.Y(0)],[P.X(1),P.Y(0)],'mach',1.2);[[false,'comp'],[true,'exp']].forEach(([u,c])=>{s+=pl(E.mid.filter(q=>q.up===u).map(q=>[P.X(q.x),P.Y(-q.cp)]),c,u?2.4:1.6,al===0&&!u?'stroke-dasharray="6 5"':'');});
    CP[al].forEach(q=>{s+=dot([P.X(q[0]),P.Y(-q[1])],'ink',3.6,true);});
    $('rl_fig').innerHTML=s;
    const a=D[0]/RD,t=TAU*a,p=B.at(a).cl;
    tiles('rl_tiles',[[`c<sub>l</sub> measured, α = ${f(D[0],2)}°`,f(D[1],4),'Ladson'],['c<sub>l</sub>, 2πα',f(t,4),al?`${f(100*(t/D[1]-1),0)}% above the test`:'symmetric airfoil'],['c<sub>l</sub>, panel method',f(p,4),al?`${f(100*(p/D[1]-1),0)}% above the test`:'symmetric airfoil'],['c<sub>d</sub> measured',f(D[2],4),'both theories: 0']]);
    $('rl_short').innerHTML=`α = ${al}°`;
  }
})();

/* =====================================================================
   Worked examples
   ===================================================================== */
const bad=(id,ok)=>{if(!ok)$(id).innerHTML='';return !ok;};
const thinXcp=T=>Math.abs(T.cl)>1e-6?f(T.xcp,4):'—';
watch(['e1_c','e1_V','e1_l','e1_m'],()=>{const c=num('e1_c'),V=num('e1_V'),l=num('e1_l'),m=num('e1_m');if(bad('e1_tab',c>0&&V>0&&isFinite(l)&&l!==0&&isFinite(m)))return;
  const q=0.5*RHO*V*V,L=q*c*l;
  exTable('e1_tab',[['Re','ρ<sub>∞</sub>V<sub>∞</sub>c/μ<sub>∞</sub>',sci(RHO*V*c/MU,3)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,1)],['L′ (N/m)','q<sub>∞</sub>c c<sub>l</sub> (1)',f(L,1),null,1],['M′<sub>c/4</sub> (N·m/m)','q<sub>∞</sub>c² c<sub>m,c/4</sub> (1)',f(q*c*c*m,1),null,1],['Γ (m²/s)','L′/(ρ<sub>∞</sub>V<sub>∞</sub>), Kutta–Joukowski',f(L/(RHO*V),2),null,1],['x<sub>cp</sub>/c','¼ − c<sub>m,c/4</sub>/c<sub>l</sub> (2)',f(0.25-m/l,4)],['x<sub>cp</sub> (m)','from the leading edge',f(c*(0.25-m/l),3),null,1]]);});
watch(['e2_G','e2_V','e2_d'],()=>{const G0=num('e2_G'),V=num('e2_V'),d=num('e2_d');if(bad('e2_tab',isFinite(G0)&&V>0&&d>0))return;
  const w=G0/(TAU*d);exTable('e2_tab',[['Starting vortex (m²/s)','−Γ, from (7)',f(-G0,2),null,1],['Downwash at the airfoil (m/s)','Γ/(2πd), vortex flow',f(w,3)],['Change of the flow angle','(downwash)/V<sub>∞</sub>, in degrees',f(w/V*RD,3)+'°',null,1]]);});
watch(['e3_a','e3_c','e3_V','e3_x'],()=>{const a=num('e3_a')/RD,c=num('e3_c'),V=num('e3_V'),x=num('e3_x');if(bad('e3_tab',isFinite(a)&&c>0&&V>0&&x>0&&x<=1))return;
  const q=0.5*RHO*V*V,l=TAU*a,t=Math.acos(1-2*x),g=2*a*V*(1+Math.cos(t))/Math.sin(t)||0;
  exTable('e3_tab',[{sect:'(a) Lift and moment'},['α (rad)','απ/180',f(a,5)],['c<sub>l</sub>','2πα (11)',f(l,4),null,1],['L′ (N/m)','q<sub>∞</sub>c c<sub>l</sub> (1)',f(q*c*l,1),null,1],['c<sub>m,le</sub>','−c<sub>l</sub>/4 (12)',f(-l/4,4)],['M′<sub>LE</sub> (N·m/m)','q<sub>∞</sub>c² c<sub>m,le</sub> (1)',f(-q*c*c*l/4,1),null,1],
    {sect:`(b) At x/c = ${x}`},['θ','cos θ = 1 − 2x/c (9)',f(t*RD,2)+'°'],['γ (m/s)','2αV<sub>∞</sub>(1 + cos θ)/sin θ (10)',f(g,3)],['p<sub>l</sub> − p<sub>u</sub> (N/m²)','ρ<sub>∞</sub>V<sub>∞</sub>γ (5)',f(RHO*V*g,1),null,1]]);});
(function(){tabset('exC');
  watch(['e4_h','e4_a'],()=>{const h=num('e4_h')/100,a=num('e4_a')/RD;if(bad('e4_tab',h>=0&&isFinite(a)))return;const A1=4*h,l=Math.PI*(2*a+A1),m=-Math.PI*h;
    exTable('e4_tab',[['A<sub>0</sub>','α, since ∫cos θ dθ = 0 (14)',f(a,5)],['A<sub>1</sub>','4h/c (14)',f(A1,4)],['A<sub>2</sub>','0 (14)',f(0,4)],['α<sub>L=0</sub>','−2h/c rad (16)',f(-2*h*RD,3)+'°',null,1],['c<sub>l</sub>','π(2A<sub>0</sub> + A<sub>1</sub>) (15)',f(l,4),null,1],['c<sub>m,c/4</sub>','−πh/c (17)',f(m,4),null,1],['x<sub>cp</sub>/c','¼ − c<sub>m,c/4</sub>/c<sub>l</sub> (18)',Math.abs(l)>1e-6?f(0.25-m/l,4):'—',null,1]]);});
  watch(['e5_m','e5_p','e5_a'],()=>{const m=num('e5_m')/100,p=num('e5_p')/10,a=num('e5_a')/RD;if(bad('e5_tab',m>=0&&m<0.1&&p>0.05&&p<0.95&&isFinite(a)))return;const T=AF.thin(a,m,p);
    exTable('e5_tab',[['θ<sub>p</sub>, where the arcs meet (rad)','cos θ<sub>p</sub> = 1 − 2p (9)',f(Math.acos(1-2*p),4)],['A<sub>0</sub>','(14)',f(T.A[0],5)],['A<sub>1</sub>','(14)',f(T.A[1],5)],['A<sub>2</sub>','(14)',f(T.A[2],5)],['α<sub>L=0</sub>','(16)',f(T.a0*RD,3)+'°',null,1],['c<sub>l</sub>','2π(α − α<sub>L=0</sub>) (15)',f(T.cl,4),null,1],['c<sub>m,c/4</sub>','(π/4)(A<sub>2</sub> − A<sub>1</sub>) (17)',f(T.cm,4),null,1],['x<sub>cp</sub>/c','(18)',thinXcp(T),null,1]]);});
  $('e5_go').onclick=()=>hooks.ta({m:num('e5_m'),p:num('e5_p')/10,a:num('e5_a')});
})();
watch(['e6_a1','e6_l1','e6_m1','e6_a2','e6_l2','e6_m2'],()=>{const [a1,l1,m1,a2,l2,m2]=['e6_a1','e6_l1','e6_m1','e6_a2','e6_l2','e6_m2'].map(num);if(bad('e6_tab',[a1,l1,m1,a2,l2,m2].every(isFinite)&&a1!==a2&&l1!==l2))return;
  const a0=(l2-l1)/(a2-a1),m0=(m2-m1)/(a2-a1),x=0.25-m0/a0;
  exTable('e6_tab',[['a<sub>0</sub> = dc<sub>l</sub>/dα (per degree)','slope between the two points',f(a0,4)],['m<sub>0</sub> = dc<sub>m,c/4</sub>/dα (per degree)','slope between the two points',f(m0,5)],['x<sub>ac</sub>/c','¼ − m<sub>0</sub>/a<sub>0</sub> (19)',f(x,4),null,1],['c<sub>m,ac</sub>','c<sub>m,c/4</sub> + c<sub>l</sub>(x<sub>ac</sub>/c − ¼), first point',f(m1+l1*(x-0.25),4)],['c<sub>m,ac</sub>','the same, second point',f(m2+l2*(x-0.25),4)]]);});
watch(['e7_a','e7_c','e7_V'],()=>{const a=num('e7_a')/RD,c=num('e7_c'),V=num('e7_V');if(bad('e7_tab',isFinite(a)&&c>0&&V>0))return;
  const K=TAU*c*V*Math.sin(a),g1=3*K/8,g2=K/8;
  exTable('e7_tab',[['2πcV<sub>∞</sub> sin α (m²/s)','right side of both equations',f(K,3)],['Γ<sub>1</sub> (m²/s)','⅜ of it',f(g1,3),null,1],['Γ<sub>2</sub> (m²/s)','⅛ of it',f(g2,3),null,1],['Γ (m²/s)','Γ<sub>1</sub> + Γ<sub>2</sub>',f(g1+g2,3)],['c<sub>l</sub>','2Γ/(V<sub>∞</sub>c)',f(2*(g1+g2)/(V*c),4),null,1],['Compare: 2πα','thin airfoil theory (11)',f(TAU*a,4)],['x<sub>cp</sub>/c','(Γ<sub>1</sub>/8 + 5Γ<sub>2</sub>/8)/Γ',Math.abs(K)>1e-9?f((g1/8+5*g2/8)/(g1+g2),4):'—']]);});

/* =====================================================================
   Self-check quiz
   ===================================================================== */
(function(){
  const Q=[
    ['What does the name NACA 4415 say?',['4% thick, 41.5% camber','4% camber at 0.4c, 15% thick','4.4% camber, 15% thick','4% camber at 0.15c, 4% thick'],1,'First digit: largest camber in percent of c. Second: its position in tenths of c. Last two: thickness in percent of c.'],
    ['Just above a vortex sheet the tangential velocity is 62 m/s, just below it 55 m/s. The strength γ of the sheet there is…',['117 m/s','58.5 m/s','7 m/s','zero'],2,'γ = u<sub>1</sub> − u<sub>2</sub> = 7 m/s, by (4). It has the unit of a velocity: circulation per unit length.'],
    ['An airfoil has a trailing edge with a finite angle. With the Kutta condition, the velocity at the edge is…',['zero','V<sub>∞</sub>','infinite','higher on the upper side'],0,'Two different directions along the two sides are possible at one point only if both velocities are zero: a stagnation point.'],
    ['Potential flow over an airfoil at a given α has…',['one solution','one solution for each value of Γ','no solution','a solution only at α = 0'],1,'Every Γ satisfies Laplace’s equation and both boundary conditions. The Kutta condition selects the one that nature selects.'],
    ['An airfoil accelerates from rest and reaches the circulation Γ. The vortex that it leaves behind has the circulation…',['Γ','zero','−Γ','2Γ'],2,'By Kelvin’s theorem, the circulation around a curve that encloses both stays zero, its value before the start.'],
    ['The angle of attack of a symmetric thin airfoil rises from 3° to 6°. Its lift coefficient…',['stays the same','rises from 0.33 to 0.66','rises from 0.33 to 1.32','rises from 3 to 6'],1,'c<sub>l</sub> = 2πα with α in radians: 2π(0.0524) = 0.329 and 2π(0.1047) = 0.658.'],
    ['Where does the lift of a symmetric thin airfoil act?',['At the leading edge','At the quarter chord','At midchord','It depends on α'],1,'c<sub>m,c/4</sub> = 0 at every α, so the quarter chord is the center of pressure, and also the aerodynamic center.'],
    ['Camber is added to a thin airfoil. In the theory, the lift curve…',['becomes steeper','becomes flatter','moves to the left at the same slope','does not change'],2,'The slope is 2π per radian for every thin airfoil. Camber makes α<sub>L=0</sub> negative.'],
    ['Which coefficient depends on the angle of attack?',['A<sub>0</sub> only','A<sub>1</sub> only','A<sub>0</sub> and A<sub>1</sub>','all of them'],0,'A<sub>0</sub> = α − (1/π)∫(dz/dx)dθ. The others follow from the camber line alone.'],
    ['A thin airfoil has α<sub>L=0</sub> = −3°. At α = 2° its lift coefficient is about…',['0.22','0.33','0.55','1.10'],2,'c<sub>l</sub> = 2π(α − α<sub>L=0</sub>) = 2π(5° × π/180) = 0.548.'],
    ['A camber line has A<sub>1</sub> = 0.08 and A<sub>2</sub> = 0.02. The moment coefficient about the quarter chord is…',['+0.047','−0.047','−0.079','zero'],1,'c<sub>m,c/4</sub> = (π/4)(A<sub>2</sub> − A<sub>1</sub>) = (π/4)(−0.06) = −0.047: nose-down.'],
    ['A cambered airfoil flies at its zero-lift angle. The pressure on it gives…',['no force and no moment','a nose-down moment without lift','lift without a moment','a nose-up moment and lift'],1,'c<sub>m,c/4</sub> does not depend on α. Without lift a pure couple is left, and the center of pressure is at infinity.'],
    ['An airfoil is divided into n vortex panels, each of constant strength. With the Kutta condition added there are…',['n − 1 equations for n unknowns','n equations for n unknowns','n + 1 equations for n unknowns','2n equations for n unknowns'],2,'n control points and one Kutta condition. One control point is left out. With strengths that vary linearly there are n + 1 unknowns, and the numbers match.'],
    ['At α = 10° the panel method gives the NACA 0012 about 13% more lift than the wind tunnel. Why?',['Too few panels','The Kutta condition is wrong','It has no boundary layer','The air is compressible'],2,'The boundary layer is thicker on the upper side and changes the effective shape. More panels only bring the result closer to inviscid flow.'],
    ['Why can neither theory predict the largest lift coefficient?',['Stall is separation of the boundary layer','They need a higher Reynolds number','They assume a thick airfoil','The Kutta condition holds only at α = 0'],0,'In inviscid flow the lift keeps rising with α. The real flow separates from the upper surface, and the lift drops.']];
  const box=$('quiz'),ans={};
  box.innerHTML=Q.map((q,i)=>`<div class="qitem" role="group" aria-labelledby="qt${i}"><p class="qt" id="qt${i}"><span class="qn">${i+1}</span>${q[0]}</p><div class="opts">${q[1].map((o,j)=>`<label id="ql${i}_${j}"><input type="radio" name="q${i}" value="${j}"> <span>${o}</span></label>`).join('')}</div><p class="fb" id="qf${i}" hidden></p></div>`).join('');
  const score=()=>{const n=Object.keys(ans).length,c=Object.values(ans).filter(Boolean).length;$('q_score').textContent=n?`Score: ${c} / ${n} answered (${Q.length} total)`:'';};
  Q.forEach((q,i)=>{box.querySelectorAll(`input[name="q${i}"]`).forEach(inp=>inp.addEventListener('change',()=>{
    const j=+inp.value,ok=j===q[2];ans[i]=ok;
    q[1].forEach((_,k)=>{const l=$(`ql${i}_${k}`);l.classList.remove('right','wrong');if(k===q[2])l.classList.add('right');else if(k===j)l.classList.add('wrong');});
    const fb=$('qf'+i);fb.hidden=false;fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${q[3]}`;score();}));});
})();
