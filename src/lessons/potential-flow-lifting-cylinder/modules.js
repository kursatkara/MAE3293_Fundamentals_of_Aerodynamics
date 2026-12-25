/* Chapter 3 · Potential flow and the lifting cylinder. Uses potential.js (PF), helpers.js and kit.js. γ plays no part here. */
const hooks={};
const RHO=1.225, PATM=101325, TAU=2*Math.PI, RD=180/Math.PI;
const tiles=(id,list)=>{$(id).innerHTML=list.map(([k,v,d])=>`<div class="tile"><span class="k">${k}</span><span class="v">${v}</span><span class="s">${d}</span></div>`).join('');};
const poly=(pts,X,Y)=>pts.map(p=>[X(p[0]),Y(p[1])]);
const region=(id,x,y,w,h)=>`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`;
/* arrowhead on a polyline (screen points) near the fraction t of its length; dir = -1 when the points run upstream */
function head(pts,t,c,dir=1,size=5){const i=Math.max(1,Math.min(pts.length-2,Math.round(t*(pts.length-1)))),a=pts[i-1],b=pts[i+1];if(!a||!b)return '';
  const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[dir*(b[0]-a[0])/L,dir*(b[1]-a[1])/L],p=pts[i];
  return `<path d="M${fx(p[0]+size*u[0])},${fx(p[1]+size*u[1])} L${fx(p[0]-size*u[0]-size*0.8*u[1])},${fx(p[1]-size*u[1]+size*0.8*u[0])} L${fx(p[0]-size*u[0]+size*0.8*u[1])},${fx(p[1]-size*u[1]-size*0.8*u[0])}Z" style="fill:var(--${c})"/>`;}
/* drag a point in a figure: cb(x, y) in viewBox units; hit(x, y) decides if a press starts a drag */
function dragXY(svgId,hit,cb){const svg=$(svgId);let on=false,off=[0,0];
  const at=e=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const c=svg.getScreenCTM();if(!c)return null;const p=pt.matrixTransform(c.inverse());return [p.x,p.y];};
  svg.addEventListener('pointerdown',e=>{const p=at(e);if(!p)return;const h=hit(p[0],p[1]);if(!h)return;on=true;off=h===true?[0,0]:h;try{svg.setPointerCapture(e.pointerId);}catch(_){}cb(p[0]-off[0],p[1]-off[1]);});
  svg.addEventListener('pointermove',e=>{if(!on)return;const p=at(e);if(p)cb(p[0]-off[0],p[1]-off[1]);});
  ['pointerup','pointercancel'].forEach(ev=>svg.addEventListener(ev,()=>{on=false;}));}

/* =====================================================================
   Static figures: boundary conditions, pressure on the nonlifting cylinder
   ===================================================================== */
(function(){
  let pf='bc',s=markers(pf);
  s+=`<path d="M120,128 C122,88 190,74 250,92 C300,106 340,122 372,136 C330,148 280,158 220,158 C160,158 118,152 120,128Z" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.2"/>`;
  [60,100,140,180].forEach(y=>{s+=arrow([12,y],[62,y],'stream',pf,1.8);});
  s+=tx([12,36],'far away: u = V∞, v = 0','flab','style="fill:var(--stream)"');
  s+=arrow([205,83],[262,93],'accent',pf,2.4)+arrow([205,83],[211,42],'muted',pf,1.6)+dot([205,83],'ink',3.5);
  s+=tx([270,88],'V along the wall','flab','style="fill:var(--accent)"')+tx([218,48],'n','flab')+tx([238,48],'V · n = 0','axlab');
  s+=tx([240,130],'body: ψ = const','flab','text-anchor="middle"');
  s+=tx([210,206],'∇²φ = 0 everywhere in the flow','flab','text-anchor="middle"');
  $('bc_fig').innerHTML=s;
  const A=frame({x0:48,y0:34,w:356,h:244,xmin:0,xmax:360,ymin:-1.2,ymax:3.2,xt:[0,90,180,270,360],yt:[-1,0,1,2,3],fy:v=>f(-v,0),xlab:'θ (degrees), counterclockwise from the rear',ylab:'Cₚ',ylabdx:30});
  s=A.svg+ln([A.X(0),A.Y(0)],[A.X(360),A.Y(0)],'mach',1.3)+path(curve(t=>4*Math.pow(Math.sin(t/RD),2)-1,0,360,A.X,A.Y),'exp',2.6);
  [30,150,210,330].forEach(t=>{s+=dot([A.X(t),A.Y(0)],'accent',4.5)+tx([A.X(t)+(t%180===30?9:-9),A.Y(0)+18],t+'°','tick',`text-anchor="${t%180===30?'start':'end'}"`);});
  [[0,'rear','start'],[90,'top','middle'],[180,'front','middle'],[270,'bottom','middle'],[360,'rear','end']].forEach(([t,l,a])=>{s+=tx([A.X(t),24],l,'axlab',`text-anchor="${a}"`);});
  $('cy_fig').innerHTML=s;
})();

/* =====================================================================
   Interactive 1 · Low-speed wind tunnel and Venturi; static figure of the Pitot-static tube
   ===================================================================== */
const RHOM=998, GRAV=9.81, SOUND=340.3;
(function(){
  const go=sched(render);let ven=false;
  const S=controls('wt_ctl',[{k:'h',id:'wt_h',label:'Manometer reading, Δh',unit:'mm of water',min:0,max:300,step:1,v:120,nmax:1500,dec:1,aria:'Manometer reading slider'},{k:'c',id:'wt_c',label:'Area ratio, A₁/A₂',unit:'',min:1.5,max:16,step:0.1,v:8,nmin:1.1,nmax:16,aria:'Area ratio slider'},
    {k:'x',id:'wt_x',label:'Position of the Pitot-static tube',unit:'0 to 1',min:0,max:1,step:0.01,v:0.1,aria:'Position of the Pitot-static tube slider'}],go);
  const mode=v=>{ven=v;$('wt_tun').setAttribute('aria-pressed',String(!v));$('wt_ven').setAttribute('aria-pressed',String(v));};
  $('wt_tun').onclick=()=>{mode(false);S.set({c:8});};$('wt_ven').onclick=()=>{mode(true);S.set({c:2});};
  presets('wt_pre',[['Example 1: Δh = 120 mm',{h:120,c:8,x:0.1,v:0}],['Twice the reading, Δh = 240 mm',{h:240,c:8,x:0.6,v:0}],['Tube in the test section',{h:120,c:8,x:0.6,v:0}],['Venturi, half the area',{h:120,c:2,x:0.1,v:1}]],{set:p=>{mode(!!p.v);const q={...p};delete q.v;S.set(q);}});
  renderers.push(go);
  const x0=54,W=640,cy=154,X=x=>x0+W*x,B=[0.24,0.48,0.74,1],P={x0,y0:462,w:W,h:150},ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  dragX('wt_fig',{x0,w:W,xmin:0,xmax:1,y0:30,y1:P.y0+P.h},x=>S.set({x:Math.round(x*100)/100}));
  function render(){
    const {h,c,x:s}=S,dp=RHOM*GRAV*h/1000,T=PF.duct(dp,c,RHO),end=ven?c:Math.min(c,2.5),r2=ven?Math.min(62,116/Math.sqrt(c)):29;
    const rad=x=>{const a=x<B[1]?Math.sqrt(c):Math.sqrt(end),k=x<B[1]?1-ease((x-B[0])/(B[1]-B[0])):ease((x-B[2])/(B[3]-B[2]));return 1+(a-1)*k;};   // radius over that of station 2
    const area=x=>rad(x)**2,V=x=>T.V2/area(x),q=x=>0.5*RHO*V(x)**2,p=x=>T.q1-q(x),xs=[];for(let i=0;i<=100;i++)xs.push(i/100);   // p relative to p1
    const wall=g=>xs.map(x=>[X(x),cy+g*(r2*rad(x)+2)]),halo='style="paint-order:stroke;stroke:var(--bg);stroke-width:5px"',mid='text-anchor="middle"';
    let o=markers('wt')+`<polygon points="${[...wall(-1),...wall(1).reverse()].map(z=>fx(z[0])+','+fx(z[1])).join(' ')}" style="fill:var(--soft)"/>`;
    [-0.8,-0.48,-0.16,0.16,0.48,0.8].forEach((k,i)=>{const l=xs.map(x=>[X(x),cy+k*r2*rad(x)]);o+=pl(l,'stream',1.5);if(h>0&&i%5===0)o+=head(l,0.17,'stream')+head(l,0.52,'stream')+head(l,0.93,'stream');});
    o+=pl(wall(-1),'body',3.4)+pl(wall(1),'body',3.4);
    const names=ven?[[0.12,'Inlet, station 1'],[0.61,'Throat, station 2'],[0.93,'Outlet']]:[[0.12,'Settling chamber'],[0.36,'Contraction'],[0.61,'Test section'],[0.88,'Diffuser']];
    names.forEach(([x,n])=>{o+=tx([X(x),18],n,'flab',mid);});
    if(!ven){const xf=X(1)+20,R=r2*rad(1);o+=ln([xf,cy-R+3],[xf,cy+R-3],'mach',7)+ln([xf,cy],[xf+20,cy],'mach',11)+tx([xf+6,cy+R+20],'Fan','flab',mid);}
    /* manometer: the water stands higher on the side of the lower pressure */
    const la=X(0.24),lb=X(0.24)+64,top=322,bot=436,my=378,d=Math.min(94,0.31*h),ya=my+d/2,yb=my-d/2,t1=X(0.07),t2=X(0.61);
    o+=pl([[t1,cy+r2*rad(0.07)+3],[t1,302],[la,302],[la,top]],'mach',2.2)+pl([[t2,cy+r2+3],[t2,302],[lb,302],[lb,top]],'mach',2.2);
    o+=pl([[la,ya],[la,bot],[lb,bot],[lb,yb]],'water',13);
    [[la-8,lb+8,bot+8],[la+8,lb-8,bot-8]].forEach(([a,b,y])=>{o+=pl([[a,top],[a,y],[b,y],[b,top]],'body',1.8);});
    o+=tx([la-15,top+8],'p₁','flab','text-anchor="end"')+tx([lb+15,top+8],'p₂','flab');
    if(d>1)o+=ln([la+10,ya],[lb+66,ya],'exp',1.1,'stroke-dasharray="4 3"')+ln([lb+10,yb],[lb+66,yb],'exp',1.1,'stroke-dasharray="4 3"');if(d>16)o+=arrow([lb+58,my],[lb+58,yb+1],'exp','wt',1.6)+arrow([lb+58,my],[lb+58,ya-1],'exp','wt',1.6);
    o+=tx([lb+76,my-4],`Δh = ${f(h,h%1?1:0)} mm of water`,'flab','style="fill:var(--exp)"')+tx([lb+76,my+16],`p₁ − p₂ = ρₘgΔh = ${f(dp,0)} N/m²`,'axlab');
    /* Pitot-static tube */
    const nx=X(s),sx=Math.min(nx+44,X(1)-6),up=cy-r2*rad((sx-x0)/W)-16;
    o+=pl([[nx,cy],[sx,cy],[sx,up]],'body',8)+dot([nx+1,cy],'accent',4.5)+(sx-nx>32?dot([nx+22,cy],'exp',2.4):'');
    /* pressures along the duct */
    const lo=-1.12*Math.max(dp,20),hi=Math.max(1.35*T.q1,0.14*Math.max(dp,20)),st=[5,10,20,50,100,200,500,1000,2000,5000].find(z=>(hi-lo)/z<=6)||1e4,yt=[];for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st)yt.push(v);
    const A=frame({...P,xmin:0,xmax:1,ymin:lo,ymax:hi,xt:[],yt,fy:v=>f(v,0),xlab:'Position along the duct',ylab:'p − p₁ (N/m²)',ylabdx:44});
    o+=A.svg+path(curve(()=>T.q1,0,1,A.X,A.Y,2),'accent',2.4)+path(curve(p,0,1,A.X,A.Y),'exp',2.6)+ln([nx,P.y0],[nx,P.y0+P.h],'ink',1,'stroke-dasharray="3 3"');
    const ga=A.Y(T.q1),gb=A.Y(p(s)),left=s>0.7;o+=dot([nx,ga],'accent',5)+dot([nx,gb],'exp',5);
    if(gb-ga>26)o+=`<text x="${fx(nx+(left?-10:10))}" y="${fx((ga+gb)/2+5)}" class="flab" text-anchor="${left?'end':'start'}" ${halo}>p₀ − p = ½ρV²</text>`;
    $('wt_fig').innerHTML=o;
    const M=T.V2/SOUND,two=ven?'throat':'test section';
    tiles('wt_tiles',[[`V<sub>2</sub>, ${two} (m/s)`,f(T.V2,1),ven?'(A<sub>1</sub>/A<sub>2</sub>)V<sub>1</sub>, (2)':'from (4)'],[`V<sub>1</sub>, ${ven?'inlet':'settling chamber'} (m/s)`,f(T.V1,2),ven?'from (3)':'(A<sub>2</sub>/A<sub>1</sub>)V<sub>2</sub>, (2)'],['½ρV<sub>2</sub>² (N/m²)',f(T.q2,0),dp>0?`${f(T.q2/dp,3)} × (p<sub>1</sub> − p<sub>2</sub>)`:'no flow'],['M<sub>2</sub>',f(M,3),M>0.3?'above 0.3':'below 0.3']]);
    $('wt_out').innerHTML=readout([['At the Pitot-static tube: A/A<sub>2</sub>',f(area(s),2)],['Static pressure, p − p<sub>1</sub>',`${f(p(s),1)} N/m²`],['Pitot-static reading, p<sub>0</sub> − p',`${f(q(s),1)} N/m²`],['Speed from (7)',`${f(V(s),2)} m/s`,'hl']]);
    $('wt_msg').innerHTML=M>0.3?banner('warn','M<sub>2</sub> is above 0.3.','The density of the air changes noticeably. The values below come from the constant-density relations and are only approximate.'):'';
    $('wt_short').innerHTML=`V<sub>2</sub> = ${f(T.V2,1)} m/s at Δh = ${f(h,h%1?1:0)} mm`;
  }
  /* static figure */
  let s=markers('pt');
  [[34,20],[62,46],[118,132],[146,158]].forEach(([a,b],i)=>{const pts=[];for(let k=0;k<=40;k++){const x=8+404*k/40;pts.push([x,a+(b-a)*ease((x-40)/110)]);}s+=pl(pts,'stream',1.5)+head(pts,0.12,'stream');});
  s+=arrow([8,90],[88,90],'stream','pt',1.8)+tx([10,82],'V, p','flab','style="fill:var(--stream)"');
  s+=`<path d="M318,206 V112 H122 C102,112 96,102 96,95 H302 V206Z" style="fill:var(--soft);stroke:var(--body)" stroke-width="2"/><path d="M96,85 C96,78 102,68 122,68 H350 V206 H334 V85Z" style="fill:var(--soft);stroke:var(--body)" stroke-width="2"/>`;
  s+=ln([190,68],[204,68],'bg',4)+ln([190,112],[204,112],'bg',4);
  s+=dot([96,90],'accent',5)+tx([112,40],'stagnation point: p₀','flab','style="fill:var(--accent)"')+ln([116,45],[98,83],'accent',1.1);
  s+=dot([197,112],'exp',3.6)+dot([197,68],'exp',3.6)+tx([197,150],'side holes: static pressure p','flab','text-anchor="middle" style="fill:var(--exp)"');
  s+=tx([326,226],'to the gauge: p₀ − p = ½ρV²','flab','text-anchor="middle"');
  $('pt_fig').innerHTML=s;
})();

/* =====================================================================
   Worked examples 1–2 · wind tunnel, Pitot tube
   ===================================================================== */
watch(['t_c','t_A','t_h','t_V'],()=>{const c=num('t_c'),A=num('t_A'),h=num('t_h'),V=num('t_V');if(!(c>1&&A>0&&h>=0&&V>=0)){$('t_tab').innerHTML='';return;}
  const dp=RHOM*GRAV*h/1000,T=PF.duct(dp,c,RHO),d=0.5*RHO*V*V*(1-1/c/c);
  exTable('t_tab',[{sect:'(a) Speeds'},['p<sub>1</sub> − p<sub>2</sub> (N/m²)','ρ<sub>m</sub>gΔh (5)',f(dp,1)],['V<sub>2</sub> (m/s)','√(2(p<sub>1</sub> − p<sub>2</sub>)/(ρ[1 − (A<sub>2</sub>/A<sub>1</sub>)²])) (4)',f(T.V2,2),null,1],['V<sub>1</sub> (m/s)','(A<sub>2</sub>/A<sub>1</sub>)V<sub>2</sub> (2)',f(T.V1,2),null,1],
    {sect:'(b) Mass flow'},['ρA<sub>2</sub>V<sub>2</sub> (kg/s)','',f(RHO*A*T.V2,1),null,1],
    {sect:`(c) Reading for V<sub>2</sub> = ${f(V,V%1?1:0)} m/s`},['p<sub>1</sub> − p<sub>2</sub> (N/m²)','½ρV<sub>2</sub>²[1 − (A<sub>2</sub>/A<sub>1</sub>)²], from (4)',f(d,1)],['Δh (mm)','(p<sub>1</sub> − p<sub>2</sub>)/(ρ<sub>m</sub>g) (5)',f(1000*d/(RHOM*GRAV),1),null,1]]);});
watch(['p_p','p_r','p_0'],()=>{const p=num('p_p'),r=num('p_r'),o=num('p_0');if(!(p>0&&r>0&&o>=p)){$('p_tab').innerHTML='';return;}
  const q=o-p,V=PF.pitot(q,r),e=PF.pitot(q,RHO);
  exTable('p_tab',[['½ρV² (N/m²)','p<sub>0</sub> − p (6)',f(q,0)],['Airspeed V (m/s)','√(2(p<sub>0</sub> − p)/ρ) (7)',f(V,2),null,1],['Speed shown (m/s)','(7) with ρ = 1.225 kg/m³',f(e,2),null,1],['Shown/true','√(ρ/1.225)',f(Math.sqrt(r/RHO),3)]]);});

/* =====================================================================
   Worked example 3 · pressure coefficient
   ===================================================================== */
watch(['a_V','a_p','a_r','a_v'],()=>{const V=num('a_V'),p=num('a_p'),r=num('a_r'),v=num('a_v');if(!(V>0&&p>0&&r>0&&v>=0)){$('a_tab').innerHTML='';return;}
  const q=0.5*r*V*V,c=1-v*v/(V*V);
  exTable('a_tab',[['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>² (8)',f(q,1)],['V/V<sub>∞</sub>','',f(v/V,4)],['C<sub>p</sub>','1 − (V/V<sub>∞</sub>)² (9)',f(c,4),null,1],['p − p<sub>∞</sub> (N/m²)','q<sub>∞</sub>C<sub>p</sub>',f(q*c,1)],['p (N/m²)','p<sub>∞</sub> + q<sub>∞</sub>C<sub>p</sub>',f(p+q*c,0),null,1]]);});

/* =====================================================================
   Interactive 2 · The elementary flows
   ===================================================================== */
(function(){
  const go=sched(render),W=720,H=360,x0=20,y0=16,sc=90,X=x=>x0+W/2+sc*x,Y=y=>y0+H/2-sc*y;
  const K={uniform:{name:'Uniform flow',label:'V∞',unit:'m/s',min:1,max:6,v:3},source:{name:'Source or sink',label:'Λ',unit:'m²/s',min:-24,max:24,v:12},doublet:{name:'Doublet',label:'κ',unit:'m³/s',min:-24,max:24,v:12},vortex:{name:'Vortex',label:'Γ',unit:'m²/s, clockwise',min:-24,max:24,v:12}};
  let kind='source';
  const S=controls('el_ctl',[{k:'s',id:'el_s',label:'<span id="el_name">Strength, Λ</span>',unit:'m²/s',min:-24,max:24,step:1,v:12,dec:0,aria:'Strength slider'},
    {k:'x',id:'el_x',label:'Point P, x',unit:'m',min:-3.8,max:3.8,step:0.05,v:1.5,aria:'x position of P slider'},{k:'y',id:'el_y',label:'Point P, y',unit:'m',min:-1.9,max:1.9,step:0.05,v:1,aria:'y position of P slider'}],go);
  const relabel=()=>{const k=K[kind];$('el_name').textContent=`Strength, ${k.label}`;$('el_s_lab').querySelector('small').textContent=k.unit;$('el_s').min=k.min;$('el_s').max=k.max;S.range('s',k.min,k.max);};
  $('el_kind').addEventListener('change',e=>{kind=e.target.value;relabel();S.set({s:K[kind].v});});
  $('el_phi').addEventListener('change',go);
  dragXY('el_fig',()=>true,(a,b)=>{const lim=(v,m)=>Math.max(-m,Math.min(m,Math.round(v*20)/20));S.set({x:lim((a-X(0))/sc,3.8),y:lim((Y(0)-b)/sc,1.9)});});
  renderers.push(go);
  const FORM={uniform:['V∞ y','V∞ x'],source:['Λθ/(2π)','(Λ/2π) ln r'],doublet:['−(κ/2π) sin θ/r','(κ/2π) cos θ/r'],vortex:['(Γ/2π) ln r','−Γθ/(2π)']};
  function render(){
    const k=S.s,a=Math.abs(k),phi=$('el_phi').checked,PSI='stream',PHI='mach',dash='stroke-dasharray="5 5"';
    let s=`<defs>${region('elc',x0,y0,W,H)}</defs>${markers('el')}<g clip-path="url(#elc)">`;
    const line=(p,q,c,arrowAt)=>{const A=[X(p[0]),Y(p[1])],B=[X(q[0]),Y(q[1])];let o=ln(A,B,c,c===PSI?1.8:1.1,c===PSI?'':dash);if(arrowAt!=null)o+=head([A,[A[0]+(B[0]-A[0])*arrowAt,A[1]+(B[1]-A[1])*arrowAt],B],0.5,PSI);return o;};
    const ring=(cx,cy,r,c)=>`<circle cx="${fx(X(cx))}" cy="${fx(Y(cy))}" r="${fx(r*sc)}" fill="none" style="stroke:var(--${c})" stroke-width="${c===PSI?1.8:1.1}" ${c===PSI?'':dash}/>`;
    const rays=(c,dir)=>{let o='';const n=Math.round(a);for(let i=0;i<n;i++){const t=TAU*(i+0.5)/n,p=[0.1*Math.cos(t),0.1*Math.sin(t)],q=[5*Math.cos(t),5*Math.sin(t)];o+=c===PSI?line(dir>0?p:q,dir>0?q:p,c,dir>0?0.24:0.76):line(p,q,c);}return o;};
    const rings=(c,dir)=>{let o='';for(let i=-40;i<=40;i++){const r=Math.exp(TAU*i/a);if(r<0.16||r>5)continue;o+=ring(0,0,r,c);if(c===PSI)[[1,r],[-1,-r]].forEach(([g,y])=>{const p=[X(0),Y(y)];o+=head([[p[0]-1,p[1]],p,[p[0]+1,p[1]]],0.5,PSI,g*dir);});}return o;};
    if(kind==='uniform'){if(phi)for(let i=-60;i<=60;i++)if(Math.abs(i/k)<4)s+=line([i/k,-3],[i/k,3],PHI);for(let i=-40;i<=40;i++)if(Math.abs(i/k)<2)s+=line([-4,i/k],[4,i/k],PSI,0.3);}
    else if(a>0){
      if(kind==='source')s+=(phi?rings(PHI):'')+rays(PSI,Math.sign(k));
      if(kind==='vortex')s+=(phi?rays(PHI):'')+rings(PSI,Math.sign(k));
      if(kind==='doublet'){const d=[];for(let c=0.5;c<=12;c+=0.5){const r=a/(2*TAU*c);if(r>0.16)d.push(r);}   // steps of 0.5 m²/s
        d.forEach(r=>{if(phi)s+=ring(r,0,r,PHI)+ring(-r,0,r,PHI);});d.forEach(r=>{[1,-1].forEach(g=>{s+=ring(0,g*r,r,PSI);const y=2*g*r;if(Math.abs(y)<2)s+=head([[X(0)-1,Y(y)],[X(0),Y(y)],[X(0)+1,Y(y)]],0.5,PSI,Math.sign(k));});});}
    }
    s+='</g>'+`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" class="axis"/>`;
    if(kind!=='uniform')s+=dot([X(0),Y(0)],'ink',4.5);
    [-3,-2,-1,0,1,2,3].forEach(v=>{s+=tx([X(v),y0+H+17],f(v,0),'tick','text-anchor="middle"');});s+=tx([X(0),y0+H+36],'x (m)','axlab','text-anchor="middle"');
    /* velocity at P */
    const {x,y}=S,r=Math.hypot(x,y),ok=kind==='uniform'||r>0.04,t=(Math.atan2(y,x)+TAU)%TAU,P=[X(x),Y(y)];
    const e=ok?PF.elem[kind](k,x,y):null,vm=e?Math.hypot(e.u,e.v):NaN;
    if(kind!=='uniform'&&ok)s+=ln([X(0),Y(0)],P,'ink',1)+tx([X(x/2)-6*Math.sign(y||1),Y(y/2)-6],'r','flab');
    if(e&&vm>1e-6){const L=Math.min(150,26+34*vm);s+=arrow(P,[P[0]+L*e.u/vm,P[1]-L*e.v/vm],'accent','el',3);}
    s+=dot(P,'accent',6.5)+`<text x="${fx(P[0]+10)}" y="${fx(P[1]+20)}" class="flab" style="paint-order:stroke;stroke:var(--bg);stroke-width:4px">P</text>`;
    $('el_fig').innerHTML=s;
    const vr=e?e.u*Math.cos(t)+e.v*Math.sin(t):NaN,vt=e?-e.u*Math.sin(t)+e.v*Math.cos(t):NaN;
    tiles('el_tiles',[['V at P (m/s)',f(vm,3),`r = ${f(r,3)} m, θ = ${f(t*RD,1)}°`],['V<sub>r</sub> (m/s)',f(vr,3),vr>1e-9?'outward':vr<-1e-9?'inward':'no radial flow'],['V<sub>θ</sub> (m/s)',f(vt,3),vt>1e-9?'counterclockwise':vt<-1e-9?'clockwise':'no circular flow'],['p − p<sub>∞</sub> at P (N/m²)',kind==='uniform'?f(0,1):f(-0.5*RHO*vm*vm,1),kind==='uniform'?'uniform pressure':'−½ρV², air, still far away']]);
    const G=kind==='vortex'?k:0,Q=kind==='source'?k:0;
    $('el_out').innerHTML=readout([['ψ = '+FORM[kind][0].replace('∞','<sub>∞</sub>'),e?f(psiAt(e,t),3)+' m²/s':'—'],['φ = '+FORM[kind][1].replace('∞','<sub>∞</sub>'),e?f(phiAt(e,t),3)+' m²/s':'—'],['Volume flow out of any circle around the origin',f(Q,1)+' m²/s'],['Circulation Γ around any circle around the origin',f(G,1)+' m²/s']]);
    $('el_short').textContent=`${kind==='source'?(k<0?'Sink':k>0?'Source':'No flow'):K[kind].name}, V = ${f(vm,2)} m/s at P`;
    function psiAt(e,t){return kind==='source'?k*t/TAU:e.psi;}
    function phiAt(e,t){return kind==='vortex'?-k*t/TAU:e.phi;}
  }
})();

/* =====================================================================
   Interactive 3 · Half-body and Rankine oval
   ===================================================================== */
(function(){
  const go=sched(render);let oval=false;
  const S=controls('bd_ctl',[{k:'V',id:'bd_V',label:'Freestream, V∞',unit:'m/s',min:10,max:40,step:1,v:20,dec:1,aria:'Freestream velocity slider'},{k:'L',id:'bd_L',label:'Source strength, Λ',unit:'m²/s',min:2,max:24,step:0.5,v:16,dec:2,aria:'Source strength slider'},
    {k:'d',id:'bd_d',label:'Distance to the sink, L',unit:'m',min:0.1,max:2.5,step:0.05,v:1.6,aria:'Distance to the sink slider'}],go);
  const mode=o=>{oval=o;$('bd_half').setAttribute('aria-pressed',String(!o));$('bd_oval').setAttribute('aria-pressed',String(o));$('bd_d_box').hidden=!o;};
  $('bd_half').onclick=()=>{mode(false);go();};$('bd_oval').onclick=()=>{mode(true);go();};$('bd_in').addEventListener('change',go);mode(false);
  presets('bd_pre',[['Half-body, Λ = 16 m²/s',{V:20,L:16,o:0}],['Same source, twice the speed',{V:40,L:16,o:0}],['Rankine oval, L = 1.6 m',{V:20,L:16,d:1.6,o:1}],['Close together: nearly a circle',{V:20,L:24,d:0.2,o:1}]],{set:p=>{mode(!!p.o);const q={...p};delete q.o;S.set(q);}});
  renderers.push(go);
  const x0=54,y0=14,W=690,sc=150,xa=-1.3,xb=xa+W/sc,H=330,X=x=>x0+(x-xa)*sc,Y=y=>y0+H/2-y*sc,ym=H/2/sc;
  function render(){
    const {V,L,d}=S,B=PF.body(V,L,oval?d:0),end=Math.min(xb,B.tail),n=160;
    const up=[];for(let i=0;i<=n;i++){const u=i/n,x=B.oval?B.nose+(B.tail-B.nose)*(1-Math.cos(Math.PI*u))/2:B.nose+(xb-B.nose)*u*u;up.push([x,i===0||(B.oval&&i===n)?0:B.top(x)]);}
    const lo=up.slice().reverse().map(p=>[p[0],-p[1]]);
    let s=`<defs>${region('bdc',x0,y0,W,H)}</defs>${markers('bd')}<g clip-path="url(#bdc)">`;
    s+=`<polygon points="${poly([...up,...lo],X,Y).map(p=>fx(p[0])+','+fx(p[1])).join(' ')}" style="fill:var(--soft)"/>`;
    if($('bd_in').checked)for(let i=0;i<12;i++){const t=TAU*(i+0.5)/12,p=PF.trace(B.vel,[0.03*Math.cos(t),0.03*Math.sin(t)],0.012,q=>q[0]>xb||(B.oval&&Math.hypot(q[0]-d,q[1])<0.03),1500);s+=pl(poly(p,X,Y),'mach',1.1,'stroke-dasharray="4 4"');}
    for(let i=0;i<9;i++){const c=V*(0.06+0.16*i),p=[];for(let j=0;j<=110;j++){const x=xa+(xb-xa)*j/110;p.push([x,B.line(x,c)]);}[1,-1].forEach(g=>{const q=poly(p.map(z=>[z[0],g*z[1]]),X,Y);s+=pl(q,'stream',1.6);if(i%2===1)s+=head(q,0.12,'stream')+head(q,0.8,'stream');});}
    s+=ln([X(xa),Y(0)],[X(B.nose),Y(0)],'accent',2.4)+pl(poly(up,X,Y),'accent',2.6)+pl(poly(lo,X,Y),'accent',2.6);if(B.oval)s+=ln([X(B.tail),Y(0)],[X(xb),Y(0)],'accent',2.4);
    s+='</g>'+`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" class="axis"/>`;
    s+=dot([X(B.nose),Y(0)],'accent',5.5)+(B.oval?dot([X(B.tail),Y(0)],'accent',5.5):'');
    const tag=(x,y,t,a='middle')=>`<text x="${fx(x)}" y="${fx(y)}" class="flab" text-anchor="${a}" style="paint-order:stroke;stroke:var(--soft);stroke-width:4px">${t}</text>`;
    const near=B.oval&&d*sc<90;
    s+=dot([X(0),Y(0)],'ink',4.5)+(B.oval?dot([X(d),Y(0)],'ink',4.5,true):'')+(near?'':tag(X(0)+10,Y(0)+5,'source','start')+(B.oval?tag(X(d)-10,Y(0)+5,'sink','end'):''));
    /* dimension of the width */
    const xd=B.oval?d/2:xb-0.35,hh=B.oval?B.half:B.top(xd);if(hh*sc>34)s+=arrow([X(xd),Y(0)-8],[X(xd),Y(hh)+2],'muted','bd',1.4)+arrow([X(xd),Y(0)+8],[X(xd),Y(-hh)-2],'muted','bd',1.4)+tag(X(xd),Y(0)+5,`${f(2*hh,2)} m`);
    /* Cp on the body */
    const yM=Math.max(1.25,Math.ceil((-Math.min(...up.map(p=>p[1]>0?B.cp(p[0],p[1]):1))+0.3)*2)/2),A=frame({x0,y0:y0+H+26,w:W,h:160,xmin:xa,xmax:xb,ymin:-1.1,ymax:yM,xt:[-1,0,1,2,3],yt:[-1,0,1,2,3].filter(v=>v<=yM),fx:v=>f(v,0),fy:v=>f(-v,0),xlab:'x (m), from the source',ylab:'Cₚ on the body',ylabdx:34});
    const cp=up.map(p=>[p[0],p[1]>0?-B.cp(p[0],p[1]):-1]);
    let best=[0,-9];cp.forEach(p=>{if(p[1]>best[1])best=p;});
    s+=A.svg+ln([A.X(xa),A.Y(0)],[A.X(xb),A.Y(0)],'mach',1.2)+pl(poly(cp,A.X,A.Y),'exp',2.6)+dot([A.X(B.nose),A.Y(-1)],'accent',5)+(B.oval?dot([A.X(B.tail),A.Y(-1)],'accent',5):'');
    s+=dot([A.X(best[0]),A.Y(best[1])],'exp',5)+tx([A.X(best[0])+10,A.Y(best[1])-6],`lowest Cₚ = ${f(-best[1],2)}`,'flab','style="fill:var(--exp)"');
    $('bd_fig').innerHTML=s;
    tiles('bd_tiles',[['Nose ahead of the source (m)',f(-B.nose,3),B.oval?'from (20)':'Λ/(2πV<sub>∞</sub>), (17)'],B.oval?['Length of the oval (m)',f(B.tail-B.nose,3),'from (20)']:['Final width (m)',f(L/V,3),'Λ/V<sub>∞</sub>'],B.oval?['Height of the oval (m)',f(2*B.half,3),`length/height = ${f((B.tail-B.nose)/(2*B.half),2)}`]:['Width at the source (m)',f(2*B.top(0),3),'Λ/(2V<sub>∞</sub>), half the final width'],['Lowest C<sub>p</sub>',f(-best[1],3),B.oval?'−3 for a circle':'the same for every half-body']]);
    $('bd_short').textContent=B.oval?`${f(B.tail-B.nose,2)} m long, ${f(2*B.half,2)} m high`:`${f(L/V,2)} m wide far downstream`;
  }
})();

/* =====================================================================
   Worked examples 4–5 · half-body, Rankine oval
   ===================================================================== */
(function(){
  tabset('exB');
  watch(['b2_L','b2_V'],()=>{const L=num('b2_L'),V=num('b2_V');if(!(L>0&&V>0)){$('b2_tab').innerHTML='';return;}
    const r=L/(4*V),vr=L/(TAU*r),v=Math.hypot(V,vr);
    exTable('b2_tab',[{sect:'(a) Stagnation point and width'},['Distance upstream of the source (m)','Λ/(2πV<sub>∞</sub>) (17)',f(L/(TAU*V),4),null,1],['Final width (m)','Λ/V<sub>∞</sub>',f(L/V,3),null,1],
      {sect:'(b) On the surface at θ = π/2'},['r (m)','Λ(π − θ)/(2πV<sub>∞</sub> sin θ) = Λ/(4V<sub>∞</sub>) (18)',f(r,4)],['V<sub>r</sub> (m/s)','V<sub>∞</sub> cos θ + Λ/(2πr) (16)',f(vr,3)],['V<sub>θ</sub> (m/s)','−V<sub>∞</sub> sin θ (16)',f(-V,3)],['V (m/s)','√(V<sub>r</sub>² + V<sub>θ</sub>²)',f(v,3),null,1],['C<sub>p</sub>','1 − (V/V<sub>∞</sub>)² (9)',f(1-v*v/V/V,4),null,1]]);});
  watch(['b3_L','b3_s','b3_V'],()=>{const L=num('b3_L'),d=num('b3_s'),V=num('b3_V');if(!(L>0&&V>0&&d>0)){$('b3_tab').innerHTML='';return;}
    const B=PF.body(V,L,d),h=B.half,u=V+L/Math.PI*(d/2)/(d*d/4+h*h),h1=L/(Math.PI*V)*Math.atan(d/(2*(L/(2*V))));
    exTable('b3_tab',[['Length ℓ (m)','2√((L/2)² + ΛL/(2πV<sub>∞</sub>)) (20)',f(B.tail-B.nose,4),null,1],['First value of h (m)','Λ/(2V<sub>∞</sub>)',f(L/(2*V),4)],['Second value of h (m)','(Λ/πV<sub>∞</sub>) tan<sup>−1</sup>(L/2h)',f(h1,4)],['h, converged (m)','the same, repeated',f(h,4)],['Height 2h (m)','',f(2*h,4),null,1],
      ['u at the middle of the side (m/s)','V<sub>∞</sub> + (Λ/π)(L/2)/((L/2)² + h²)',f(u,3)],['C<sub>p</sub>','1 − (u/V<sub>∞</sub>)² (9); v = 0 by symmetry',f(1-u*u/V/V,4),null,1]]);});
})();

/* =====================================================================
   Worked example 6 · cylinder without circulation
   ===================================================================== */
watch(['c_V','c_t'],()=>{const V=num('c_V'),t=num('c_t');if(!(V>0&&isFinite(t))){$('c_tab').innerHTML='';return;}
  const q=0.5*RHO*V*V,s=Math.sin(t/RD),c=1-4*s*s;
  exTable('c_tab',[{sect:'(a) Where p = p<sub>∞</sub>'},['sin θ','C<sub>p</sub> = 1 − 4 sin²θ = 0 (23)','±½'],['θ','','30°, 150°, 210°, 330°',null,1],
    {sect:'(b) Highest and lowest pressure'},['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,1)],['p at the front and rear (N/m²)','p<sub>∞</sub> + q<sub>∞</sub>, C<sub>p</sub> = 1',f(PATM+q,0),null,1],['p at the top and bottom (N/m²)','p<sub>∞</sub> − 3q<sub>∞</sub>, C<sub>p</sub> = −3',f(PATM-3*q,0),null,1],
    {sect:`(c) At θ = ${f(t,1)}°`},['V<sub>θ</sub> (m/s)','−2V<sub>∞</sub> sin θ (23)',f(-2*V*s,2)],['C<sub>p</sub>','1 − 4 sin²θ',f(c,4)],['p (N/m²)','p<sub>∞</sub> + q<sub>∞</sub>C<sub>p</sub>',f(PATM+q*c,0),null,1]]);});

/* streamlines over the cylinder in units of R and V∞ (V = R = 1, Γ = 4πg), shared by Interactives 4 and 5 */
function cylSVG(g,xm,yt,yb,X,Y,o={}){
  const C=PF.cylinder(1,1,2*TAU*g),far=7,h=0.04,inn=(x,y)=>Math.hypot(x,y)<0.999,out=q=>q[0]>xm||Math.abs(q[1])>far||inn(...q);let s='';
  const D=o.step||0.5,lo=C.psi(-xm,-far),hi=C.psi(-xm,far);
  for(let m=Math.ceil(lo/D-0.5);(m+0.5)*D<hi;m++){const c=(m+0.5)*D;let a=-far,b=far;for(let i=0;i<45;i++){const y=(a+b)/2;if(C.psi(-xm,y)<c)a=y;else b=y;}
    const p=PF.trace(C.vel,[-xm,(a+b)/2],h,out);if(!p.some(q=>q[1]<yt&&q[1]>-yb))continue;const q=poly(p.filter((_,i)=>i%2===0||i===p.length-1),X,Y);s+=pl(q,'stream',1.5);if(m%2===0)s+=head(q,0.12,'stream')+head(q,0.86,'stream');}
  const col=o.divide||'accent',w=o.width||2.4,T=(p,k,stop=out)=>pl(poly(PF.trace(C.vel,p,k*h,q=>stop(q)||q[0]<-xm),X,Y),col,w);
  if(g>1+1e-6){const r=-C.stag[0][1],d=0.03;
    for(let i=1;i<3;i++){let turn=0,last=[0,-(1+(r-1)*i/3)];s+=pl(poly(PF.trace(C.vel,last,h,q=>{turn+=Math.abs(Math.atan2(last[0]*q[1]-last[1]*q[0],last[0]*q[0]+last[1]*q[1]));last=q;return turn>TAU;}),X,Y),'stream',1.5);}
    s+=T([-d,-r-d],-1)+T([d,-r-d],1);let gone=false;s+=T([-d,-r+d],1,q=>{const z=Math.hypot(q[0],q[1]+r);if(z>0.3)gone=true;return gone&&z<0.06;});}
  else if(g>1-1e-6)s+=T([-0.02,-1-0.0346],-1)+T([0.02,-1-0.0346],1);
  else{const [a,b]=C.stag;s+=T([1.02*a[0],1.02*a[1]],-1)+T([1.02*b[0],1.02*b[1]],1);}
  s+=`<circle cx="${fx(X(0))}" cy="${fx(Y(0))}" r="${fx(X(1)-X(0))}" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.4"/>`;
  return {C,svg:s};}

/* =====================================================================
   Interactive 4 · The lifting cylinder
   ===================================================================== */
(function(){
  const go=sched(render),GM=1.5;
  const S=controls('lc_ctl',[{k:'G',id:'lc_G',label:'Circulation, Γ',unit:'m²/s, clockwise',min:0,max:120,step:0.5,v:40,nmax:500,aria:'Circulation slider'},{k:'V',id:'lc_V',label:'Freestream, V∞',unit:'m/s',min:10,max:60,step:1,v:30,nmin:1,nmax:100,aria:'Freestream velocity slider'},
    {k:'R',id:'lc_R',label:'Radius, R',unit:'m',min:0.1,max:0.5,step:0.01,v:0.2,nmin:0.01,nmax:5,dec:3,aria:'Radius slider'},{k:'t',id:'lc_t',label:'Point on the surface, θ',unit:'degrees',min:0,max:360,step:1,v:60,dec:1,aria:'Angle on the surface slider'}],go);
  presets('lc_pre',[['No circulation',{G:0,V:30,R:0.2}],['Example 7: Γ = 40 m²/s',{G:40,V:30,R:0.2}],['Stagnation points meet',{G:75.4,V:30,R:0.2}],['One point in the flow',{G:95,V:30,R:0.2}]],S);
  hooks.lc=o=>{S.set(o);$('lc').scrollIntoView({behavior:reduceMotion?'auto':'smooth'});};
  $('lc_arr').addEventListener('change',go);renderers.push(go);
  const x0=54,y0=14,W=690,H=376,sc=82,cy=y0+176,X=x=>x0+W/2+sc*x,Y=y=>cy-sc*y,xm=W/2/sc,yt=(cy-y0)/sc,yb=(H-(cy-y0))/sc,P={x0,y0:y0+H+34,w:W,h:168};
  dragX('lc_fig',{x0:P.x0,w:P.w,xmin:0,xmax:360,y0:P.y0,y1:P.y0+P.h},t=>S.set({t:Math.round(t)}));
  function render(){
    const {G:Gam,V,R,t}=S,C=PF.cylinder(V,R,Gam),g=C.g,snap=Math.abs(g-1)<2e-3?1:g,big=g>GM;
    let s=`<defs>${region('lcc',x0,y0,W,H)}</defs>${markers('lc')}<g clip-path="url(#lcc)">`;
    if(!big){const U=cylSVG(snap,xm,yt,yb,X,Y);s+=U.svg;
      if($('lc_arr').checked){const peak=Math.max(4,Math.abs(C.cp(Math.PI/2))),long=86/peak;for(let i=0;i<24;i++){const a=TAU*(i+0.5)/24,c=C.cp(a),l=Math.abs(c)*long,at=r=>[X(Math.cos(a))+r*Math.cos(a),Y(Math.sin(a))-r*Math.sin(a)];if(l<4)continue;s+=c<0?arrow(at(3),at(3+Math.max(l,9)),'exp','lc',1.9):arrow(at(3+Math.max(l,12)),at(3),'comp','lc',1.9);}}
      U.C.stag.forEach(q=>{s+=dot([X(q[0]),Y(q[1])],'accent',6);});
      if(C.cl>0.05)s+=arrow([X(0),Y(0)],[X(0),Y(0)-Math.min(165,13*C.cl)],'accent','lc',4)+tx([X(0)-9,Y(0)-14],'L′','flab','text-anchor="end" style="fill:var(--accent)"');
      if(Gam>0)s+=arc([X(0),Y(0)],50,150/RD,215/RD,'ink',1.8)+head([ray([X(0),Y(0)],152/RD,50),ray([X(0),Y(0)],150/RD,50),ray([X(0),Y(0)],148/RD,50)],0.5,'ink')+tx([X(0)-42,Y(0)+5],'Γ','flab');
      const a=t/RD,p=[X(Math.cos(a)),Y(Math.sin(a))];s+=ln([X(0),Y(0)],p,'ink',1,'stroke-dasharray="3 3"')+dot(p,'ink',5);
    }else s+=tx([X(0),Y(0)],`Γ/(4πV∞R) = ${f(g,2)}. The flow is drawn up to ${GM}.`,'flab','text-anchor="middle"');
    s+='</g>'+`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" class="axis"/>`+arrow([x0+12,y0+20],[x0+58,y0+20],'stream','lc',2.4)+`<text x="${x0+66}" y="${y0+25}" class="flab" style="fill:var(--stream);paint-order:stroke;stroke:var(--bg);stroke-width:5px">V∞ = ${f(V,1)} m/s</text>`;
    /* Cp around the surface */
    const top=-C.cp(Math.PI/2),low=-1,step=[1,2,5,10,20,50,100,200,500,1000,2000,5000].find(z=>(top+1)/z<=5)||1e4,yt2=[];for(let v=-step;v<=top*1.1;v+=step)if(v>=-1)yt2.push(v);if(!yt2.includes(-1)&&step<4)yt2.push(-1);
    const A=frame({...P,xmin:0,xmax:360,ymin:low-0.05*(top+1),ymax:top+0.1*(top+1),xt:[0,45,90,135,180,225,270,315,360],yt:yt2,fy:v=>f(-v,0),xlab:'θ (degrees): 0 rear, 90 top, 180 front, 270 bottom',ylab:'Cₚ on the surface',ylabdx:38});
    const cp=x=>-C.cp(x/RD);
    s+=A.svg+ln([A.X(0),A.Y(0)],[A.X(360),A.Y(0)],'mach',1.2)+path(curve(x=>4*Math.pow(Math.sin(x/RD),2)-1,0,360,A.X,A.Y),'mach',1.5,'stroke-dasharray="6 5"')+path(curve(cp,0,180,A.X,A.Y),'exp',2.6)+path(curve(cp,180,360,A.X,A.Y),'comp',2.6);
    if(snap<=1)[Math.PI+Math.asin(snap),TAU-Math.asin(snap)].forEach(a=>{s+=dot([A.X(a*RD),A.Y(-1)],'accent',5);});
    s+=ln([A.X(t),P.y0],[A.X(t),P.y0+P.h],'ink',1,'stroke-dasharray="3 3"')+dot([A.X(t),A.Y(cp(t))],'ink',5);
    $('lc_fig').innerHTML=s;
    const ph=Math.asin(Math.min(1,snap))*RD,L=RHO*V*Gam;
    tiles('lc_tiles',[['Γ/(4πV<sub>∞</sub>R)',f(g,3),snap<1?'two points on the surface':snap===1?'they meet at the bottom':'one point in the flow'],snap<=1?['Stagnation points',f(ph,1)+'°',`below the horizontal: θ = ${f(180+ph,1)}°${snap<1?`, ${f(360-ph,1)}°`:''}`]:['Stagnation point, r/R',f(-C.stag[0][1]/R,3),'θ = 270°, from (28)'],['c<sub>l</sub>',f(C.cl,3),'Γ/(RV<sub>∞</sub>), (32)'],['L′ (N/m)',f(L,1),'ρ<sub>∞</sub>V<sub>∞</sub>Γ, (33); drag is zero']]);
    $('lc_out').innerHTML=readout([['Speed at the top, V/V<sub>∞</sub>, and C<sub>p</sub>',`${f(Math.abs(C.vt(Math.PI/2))/V,3)}, ${f(C.cp(Math.PI/2),3)}`],['Speed at the bottom, V/V<sub>∞</sub>, and C<sub>p</sub>',`${f(Math.abs(C.vt(1.5*Math.PI))/V,3)}, ${f(C.cp(1.5*Math.PI),3)}`],[`At θ = ${f(t,1)}°: V<sub>θ</sub>, C<sub>p</sub>, p − p<sub>∞</sub>`,`${f(C.vt(t/RD),2)} m/s, ${f(C.cp(t/RD),3)}, ${f(0.5*RHO*V*V*C.cp(t/RD),1)} N/m²`,'hl']]);
    $('lc_msg').innerHTML=big?banner('warn','Very strong circulation.',`The stagnation point is ${f(-C.stag[0][1]/R,1)} radii below the center, outside the figure. The values below remain exact for this model.`):'';
    $('lc_short').innerHTML=`c<sub>l</sub> = ${f(C.cl,2)}, L′ = ${f(L,0)} N/m`;
  }
})();

/* =====================================================================
   Interactive 5 · Circulation around a curve
   ===================================================================== */
(function(){
  const go=sched(render);
  const S=controls('cc_ctl',[{k:'g',id:'cc_g',label:'Γ/(4πV∞R) of the cylinder',unit:'',min:0,max:0.95,step:0.05,v:0.5,aria:'Circulation of the cylinder slider'},{k:'x',id:'cc_x',label:'Center of the curve, x/R',unit:'',min:-3,max:3,step:0.05,v:0.3,aria:'x position of the curve slider'},
    {k:'y',id:'cc_y',label:'Center of the curve, y/R',unit:'',min:-1,max:1,step:0.05,v:0,aria:'y position of the curve slider'},{k:'s',id:'cc_s',label:'Radius of the curve, s/R',unit:'',min:0.3,max:2,step:0.05,v:1.6,aria:'Radius of the curve slider'}],go);
  presets('cc_pre',[['Close around the cylinder',{x:0,y:0,s:1.1}],['Large and off center',{x:0.6,y:0.1,s:1.9}],['Beside the cylinder',{x:2.6,y:0,s:1}],['Around it, no circulation',{g:0,x:0.3,y:0,s:1.6}]],{set:p=>S.set({g:0.5,...p})});
  renderers.push(go);
  const x0=54,y0=14,W=690,sc=78,H=330,X=x=>x0+W/2+sc*x,Y=y=>y0+H/2-sc*y,xm=W/2/sc,ym=H/2/sc,P={x0,y0:y0+H+30,w:W,h:170};
  const q5=v=>Math.round(v*20)/20;
  dragXY('cc_fig',(a,b)=>b<y0+H&&Math.hypot(a-X(S.x),b-Y(S.y))<S.s*sc+16?[a-X(S.x),b-Y(S.y)]:false,(a,b)=>S.set({x:Math.max(-3,Math.min(3,q5((a-X(0))/sc))),y:Math.max(-1,Math.min(1,q5((Y(0)-b)/sc)))}));
  function render(){
    const {g,x,y,s:r}=S,U=cylSVG(g,xm,ym,ym,X,Y,{divide:'stream',width:1.5}),C=U.C,D=Math.hypot(x,y),encl=r-D>=1-1e-9,apart=D-r>=1-1e-9,ok=encl||apart;
    const vt=a=>{const [u,v]=C.vel(x+r*Math.cos(a),y+r*Math.sin(a));return -(-u*Math.sin(a)+v*Math.cos(a));};   // clockwise component
    let s=`<defs>${region('ccc',x0,y0,W,H)}</defs>${markers('cc')}<g clip-path="url(#ccc)">`+U.svg;
    s+=`<circle cx="${fx(X(x))}" cy="${fx(Y(y))}" r="${fx(r*sc)}" fill="none" style="stroke:var(--ink)" stroke-width="2.4" ${ok?'':'stroke-dasharray="6 5"'}/>`;
    if(ok)for(let i=0;i<32;i++){const a=TAU*(i+0.5)/32,p=[x+r*Math.cos(a),y+r*Math.sin(a)],v=vt(a),l=16*v;if(Math.abs(l)<2.5)continue;const A=[X(p[0]),Y(p[1])];s+=arrow(A,[A[0]+l*Math.sin(a),A[1]+l*Math.cos(a)],v>0?'exp':'comp','cc',2);}
    s+='</g>'+`<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="none" class="axis"/>`;
    let hi=1,lo=0;if(ok)for(let i=0;i<=180;i++){const v=vt(TAU*i/180);hi=Math.max(hi,v);lo=Math.min(lo,v);}
    hi=Math.ceil(hi*2)/2;lo=Math.min(-0.5,Math.floor(lo*2)/2);const yt=[];for(let v=Math.ceil(lo);v<=hi;v++)yt.push(v);
    const A=frame({...P,xmin:0,xmax:360,ymin:lo,ymax:hi,xt:[0,90,180,270,360],yt,fy:v=>f(v,0),xlab:'Position along the curve (degrees, from its rear point)',ylab:'Clockwise V/V∞',ylabdx:34});
    s+=A.svg;if(ok){const fill=(sg,c)=>`<path d="M${fx(A.X(0))},${fx(A.Y(0))} ${curve(d=>{const v=vt(d/RD);return v*sg>0?v:0;},0,360,A.X,A.Y).replace('M','L')} L${fx(A.X(360))},${fx(A.Y(0))}Z" style="fill:var(--${c})" opacity="0.28"/>`;s+=fill(1,'exp')+fill(-1,'comp')+path(curve(d=>vt(d/RD),0,360,A.X,A.Y),'ink',2);}
    s+=ln([A.X(0),A.Y(0)],[A.X(360),A.Y(0)],'mach',1.2);$('cc_fig').innerHTML=s;
    const c=ok?PF.circulation(C.vel,x,y,r):NaN,N=1440;let plus=0,minus=0;if(ok)for(let i=0;i<N;i++){const v=vt(TAU*(i+0.5)/N)*r*TAU/N;if(v>0)plus+=v;else minus+=v;}
    tiles('cc_tiles',[['Clockwise part',f(plus*(ok?1:NaN),3),'in units of V<sub>∞</sub>R'],['Counterclockwise part',f(minus*(ok?1:NaN),3),'in units of V<sub>∞</sub>R'],['Γ around the curve',f(c,3),encl?'encloses the cylinder':apart?'does not enclose it':'the curve crosses the cylinder'],['Γ of the cylinder',f(2*TAU*g,3),'4πV<sub>∞</sub>R × '+f(g,2)]]);
    $('cc_msg').innerHTML=ok?'':banner('warn','The curve crosses the cylinder.','Move it or change its radius so that it lies entirely in the flow.');
    $('cc_short').textContent=ok?(encl?'Encloses the cylinder: Γ of the cylinder':'Does not enclose the cylinder: Γ = 0'):'Curve crosses the cylinder';
  }
})();

/* =====================================================================
   Worked examples 7–8 · lifting cylinder
   ===================================================================== */
(function(){
  tabset('exD');
  watch(['d5_V','d5_R','d5_G'],()=>{const V=num('d5_V'),R=num('d5_R'),Gam=num('d5_G');if(!(V>0&&R>0&&Gam>=0)){$('d5_tab').innerHTML='';return;}
    const C=PF.cylinder(V,R,Gam),ph=Math.asin(Math.min(1,C.g))*RD,m=C.vt(Math.PI/2);
    exTable('d5_tab',[{sect:'(a) Stagnation points'},['4πV<sub>∞</sub>R (m²/s)','limit for points on the surface',f(4*Math.PI*V*R,2)],...(C.g<=1?[['sin θ','−Γ/(4πV<sub>∞</sub>R) (27)',f(-C.g,4)],['θ','third and fourth quadrants',`${f(180+ph,1)}°, ${f(360-ph,1)}°`,null,1]]:[['Γ/(4πV<sub>∞</sub>R)','&gt; 1: off the surface',f(C.g,4)],['r (m), at θ = 270°','(28)',f(-C.stag[0][1],4),null,1]]),
      {sect:'(b) Lowest pressure coefficient, at the top'},['V<sub>θ</sub> at θ = 90° (m/s)','−2V<sub>∞</sub> − Γ/(2πR) (29)',f(m,2)],['C<sub>p</sub>','1 − (V<sub>θ</sub>/V<sub>∞</sub>)² (9)',f(C.cp(Math.PI/2),3),null,1],
      {sect:'(c) Lift'},['c<sub>l</sub>','Γ/(RV<sub>∞</sub>) (32)',f(C.cl,3),null,1],['L′ (N/m)','ρ<sub>∞</sub>V<sub>∞</sub>Γ (33)',f(RHO*V*Gam,1),null,1],['Check: c<sub>l</sub>q<sub>∞</sub>(2R) (N/m)','',f(C.cl*0.5*RHO*V*V*2*R,1)]]);});
  watch(['d6_R','d6_L','d6_V'],()=>{const R=num('d6_R'),L=num('d6_L'),V=num('d6_V');if(!(R>0&&L>=0&&V>0)){$('d6_tab').innerHTML='';return;}
    const Gam=L/(RHO*V),us=Gam/(TAU*R),w=us/R;
    exTable('d6_tab',[['Γ (m²/s)','L′/(ρ<sub>∞</sub>V<sub>∞</sub>) (33)',f(Gam,3),null,1],['c<sub>l</sub>','Γ/(RV<sub>∞</sub>) (32)',f(Gam/(R*V),3)],['Γ/(4πV<sub>∞</sub>R)','stagnation points on the surface if ≤ 1',f(Gam/(4*Math.PI*V*R),4)],{sect:'Estimate of the spin'},['Surface speed ωR (m/s)','Γ/(2πR)',f(us,2)],['ω (rad/s)','(ωR)/R',f(w,1)],['Rotation (rev/min)','60ω/(2π)',f(w*60/TAU,0),null,1]]);});
  $('d5_go').onclick=()=>hooks.lc({G:num('d5_G'),V:num('d5_V'),R:num('d5_R')});
})();

/* =====================================================================
   Self-check quiz
   ===================================================================== */
(function(){
  const Q=[
    ['At a point on a body in low-speed flow, V = 1.5 V<sub>∞</sub>. The pressure coefficient there is…',['−0.5','−1.25','1.5','2.25'],1,'C<sub>p</sub> = 1 − (V/V<sub>∞</sub>)² = 1 − 2.25 = −1.25.'],
    ['When does Bernoulli’s equation hold between any two points of a steady, inviscid, incompressible flow, and not only along a streamline?',['Always','When the flow is irrotational','When the flow is two-dimensional','Never'],1,'If ∇ × V = 0, the constant p + ½ρV² is the same on every streamline.'],
    ['The water manometer of a wind tunnel reads 50 mm at 30 m/s. At 60 m/s it reads…',['50 mm','100 mm','150 mm','200 mm'],3,'p<sub>1</sub> − p<sub>2</sub> is proportional to V<sub>2</sub>², (4). Twice the speed needs four times the pressure difference.'],
    ['The throat of a Venturi has half the area of its inlet. The pressure falls from the inlet to the throat by…',['½ρV<sub>1</sub>²','2 × ½ρV<sub>1</sub>²','3 × ½ρV<sub>1</sub>²','4 × ½ρV<sub>1</sub>²'],2,'V<sub>2</sub> = 2V<sub>1</sub>, so p<sub>1</sub> − p<sub>2</sub> = ½ρ(4V<sub>1</sub>² − V<sub>1</sub>²) = 3 × ½ρV<sub>1</sub>².'],
    ['A Pitot tube is moved from the settling chamber into the test section, with no losses in between. The total pressure p<sub>0</sub> at its mouth…',['rises','stays the same','falls','becomes zero'],1,'p + ½ρV² is the same at both stations. The static pressure falls by as much as ½ρV² rises.'],
    ['Why can elementary flows be added?',['Bernoulli’s equation is linear','Laplace’s equation is linear','The flows do not touch','The pressure is the same in each'],1,'A sum of solutions of ∇²φ = 0 is again a solution. The velocities add; the pressures do not, since Bernoulli’s equation is quadratic in V.'],
    ['On the surface of a body in potential flow, the velocity is…',['zero','normal to the surface','tangent to the surface','equal to V<sub>∞</sub>'],2,'The wall condition is V · n = 0. The surface is a streamline. There is no no-slip condition without viscosity.'],
    ['A source has V<sub>r</sub> = 4 m/s at r = 0.5 m. At r = 2 m it is…',['4 m/s','2 m/s','1 m/s','0.25 m/s'],2,'V<sub>r</sub> = Λ/(2πr) falls as 1/r: four times the distance, one quarter of the speed.'],
    ['Vortex flow is…',['rotational everywhere','irrotational except at its center','irrotational only at its center','not a solution of Laplace’s equation'],1,'V<sub>θ</sub> = −Γ/(2πr) has zero vorticity at every r > 0. All of the vorticity is at r = 0.'],
    ['A half-body is made by a source Λ in a stream V<sub>∞</sub>. Both Λ and V<sub>∞</sub> double. The final width…',['doubles','stays the same','falls by half','grows four times'],1,'The width is Λ/V<sub>∞</sub>. The distance from the nose to the source, Λ/(2πV<sub>∞</sub>), stays the same too.'],
    ['What must be true of the sources and sinks inside a closed body?',['They are all sources','Their strengths add up to zero','They are equally spaced','There are only two'],1,'Otherwise fluid would have to cross the surface, and the body would stay open, like the half-body.'],
    ['On a cylinder without circulation, where is p = p<sub>∞</sub>?',['At the top and bottom','30° from the front and rear stagnation points','45° from them','Nowhere'],1,'1 − 4 sin²θ = 0 gives sin θ = ±½: θ = 30°, 150°, 210° and 330°.'],
    ['A clockwise circulation is added to a cylinder in a stream from left to right. The stagnation points move…',['up, and the lift is up','down, and the lift is up','down, and the lift is down','upstream, and there is drag'],1,'sin θ = −Γ/(4πV<sub>∞</sub>R) &lt; 0: both move to the lower half. The flow over the top is faster and its pressure lower, so the lift is up.'],
    ['Γ = 6πV<sub>∞</sub>R on a cylinder. The stagnation points are…',['two, on the surface','at the bottom of the cylinder','one below the cylinder, in the flow','at the front and rear'],2,'Γ/(4πV<sub>∞</sub>R) = 1.5 > 1. By (28), r/R = 1.5 + √1.25 = 2.62, straight below the center.'],
    ['V<sub>∞</sub> and Γ stay the same and the radius of the cylinder doubles. The lift per unit span…',['stays the same','doubles','falls by half','grows four times'],0,'L′ = ρ<sub>∞</sub>V<sub>∞</sub>Γ contains no length. The lift coefficient Γ/(RV<sub>∞</sub>) falls by half, because it is referred to the diameter.'],
    ['Why does a real circular cylinder have a large drag, while potential flow predicts none?',['The air is compressible','The boundary layer separates and leaves a low-pressure wake','A real cylinder has no circulation','Bernoulli’s equation fails outside the wake'],1,'Friction slows the flow near the wall, and the pressure rise over the rear half makes it separate. The pressure on the rear then stays low.']];
  const box=$('quiz'),ans={};
  box.innerHTML=Q.map((q,i)=>`<div class="qitem" role="group" aria-labelledby="qt${i}"><p class="qt" id="qt${i}"><span class="qn">${i+1}</span>${q[0]}</p><div class="opts">${q[1].map((o,j)=>`<label id="ql${i}_${j}"><input type="radio" name="q${i}" value="${j}"> <span>${o}</span></label>`).join('')}</div><p class="fb" id="qf${i}" hidden></p></div>`).join('');
  const score=()=>{const n=Object.keys(ans).length,c=Object.values(ans).filter(Boolean).length;$('q_score').textContent=n?`Score: ${c} / ${n} answered (${Q.length} total)`:'';};
  Q.forEach((q,i)=>{box.querySelectorAll(`input[name="q${i}"]`).forEach(inp=>inp.addEventListener('change',()=>{
    const j=+inp.value,ok=j===q[2];ans[i]=ok;
    q[1].forEach((_,k)=>{const l=$(`ql${i}_${k}`);l.classList.remove('right','wrong');if(k===q[2])l.classList.add('right');else if(k===j)l.classList.add('wrong');});
    const fb=$('qf'+i);fb.hidden=false;fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${q[3]}`;score();}));});
})();
