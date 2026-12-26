/* Chapter 5 · Incompressible flow over finite wings. Uses wing.js (WG), airfoil.js (AF), atmosphere.js (atm), helpers.js, kit.js and
   flowkit.js. The ratio of specific heats plays no part. */
const hooks={};
const RHO=1.225, PI=Math.PI, TAU=2*PI, RD=180/PI;
const mid='text-anchor="middle"', end='text-anchor="end"', tint=c=>`style="fill:var(--${c})"`, DASH='stroke-dasharray="6 5"';
const halo=(x,y,t,a='start',c='ink')=>`<text x="${fx(x)}" y="${fx(y)}" class="flab" text-anchor="${a}" style="fill:var(--${c});paint-order:stroke;stroke:var(--bg);stroke-width:4px">${t}</text>`;
const shape=(pts,extra='')=>`<polygon points="${pts.map(p=>fx(p[0])+','+fx(p[1])).join(' ')}" style="fill:var(--soft);stroke:var(--body)" stroke-width="2" stroke-linejoin="round" ${extra}/>`;
const lin=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);
const range=(a,b,s)=>{const o=[];for(let v=Math.ceil(a/s-1e-9)*s;v<=b+1e-9;v+=s)o.push(Math.abs(v)<1e-9?0:+v.toFixed(6));return o;};
const step=(span,n)=>{const r=span/n,m=10**Math.floor(Math.log10(r));return [1,2,5,10].map(q=>q*m).find(q=>q>=r*0.999);};
const places=s=>Math.max(0,-Math.floor(Math.log10(s)+1e-9));
const bad=(id,ok)=>{if(!ok)$(id).innerHTML='';return !ok;};
const turn=(p,c,a)=>{const x=p[0]-c[0],y=p[1]-c[1];return [c[0]+x*Math.cos(a)-y*Math.sin(a),c[1]+x*Math.sin(a)+y*Math.cos(a)];};      // clockwise on the screen
const planform=(chord,X,yq,u,n=60)=>{const e=lin(0,PI,n).map(t=>[-Math.cos(t)/2,chord(t)]);return [...e.map(([y,c])=>[X(y),yq-u*c/4]),...e.slice().reverse().map(([y,c])=>[X(y),yq+u*c*3/4])];};
const sub=(a,b)=>`${a}<tspan font-size="10" dy="3">${b}</tspan>`;

/* =====================================================================
   Static figures: flow around the tips, Biot-Savart, elliptical loading
   ===================================================================== */
(function(){
  /* the wing from behind */
  let k='tp',s=markers(k);const yw=112,L=90,R=330;
  [[L,1],[R,-1]].forEach(([x,d])=>{[16,31,46].forEach((r,i)=>{const a=lin(-0.75*PI,0.95*PI,40).map(t=>[x+d*r*Math.sin(t),yw-r*Math.cos(t)]);s+=pl(a,'exp',1.8)+head(a,0.24,'exp')+head(a,0.8,'exp');});});
  s+=shape([[L,yw],[L+30,yw-5],[210,yw-8],[R-30,yw-5],[R,yw],[210,yw+7]]);
  [165,210,255].forEach(x=>{s+=arrow([x,yw+32],[x,yw+64],'exp',k,2.2);});
  s+=tx([210,yw-20],'low pressure','flab',mid)+tx([210,yw+80],'downwash','flab',mid+' '+tint('exp'))+tx([210,yw+24],'high pressure','flab',mid);
  s+=tx([210,24],'The wing seen from behind','axlab',mid)+tx([L,204],'left tip vortex','flab',mid)+tx([R,204],'right tip vortex','flab',mid);
  $('tp_fig').innerHTML=s;
  /* a straight filament */
  k='bs';s=markers(k);const x0=70,x1=350,yf=176,P=[236,60],dl=[132,160];
  s+=ln([x0,yf],[x1,yf],'exp',3)+arrow([300,yf],[330,yf],'exp',k,3)+tx([360,yf+5],'Γ','flab',tint('exp'));
  s+=ln([x0,yf],P,'mach',1.4,DASH)+ln([x1,yf],P,'mach',1.4,DASH)+ln([P[0],yf],P,'ink',1.4)+tx([P[0]+7,122],'h','flab');
  s+=arrow([dl[0],yf],[dl[1]+4,yf],'accent',k,4)+tx([146,yf+22],'dl','flab',mid+' '+tint('accent'))+arrow([146,yf],P,'accent',k,1.8)+tx([172,128],'r','flab',end+' '+tint('accent'));
  const aA=Math.atan2(yf-P[1],P[0]-x0),aB=Math.atan2(yf-P[1],P[0]-x1);
  s+=arc([x0,yf],34,0,aA,'ink',1.4)+tx([x0+40,yf-10],'A','flab')+arc([x1,yf],24,0,aB,'ink',1.4)+tx([x1+22,yf-22],'B','flab');
  s+=dot(P,'ink',5)+tx([P[0]-12,P[1]-6],'P','flab',end)+`<circle cx="${P[0]+18}" cy="${P[1]-12}" r="7" fill="none" style="stroke:var(--comp)" stroke-width="1.8"/>`+dot([P[0]+18,P[1]-12],'comp',2)+tx([P[0]+31,P[1]-8],'V, toward the reader','flab',tint('comp'));
  s+=tx([210,222],'A and B are measured from the direction of Γ','axlab',mid);
  $('bs_fig').innerHTML=s;
  /* elliptical loading, constant downwash, elliptical planform */
  k='el';s=markers(k);const X=y=>210+300*y,g=t=>62*Math.sin(t),T=lin(0,PI,60),yl=88;
  s+=`<polygon points="${T.map(t=>fx(X(-Math.cos(t)/2))+','+fx(yl-g(t))).join(' ')}" style="fill:var(--soft)"/>`+pl(T.map(t=>[X(-Math.cos(t)/2),yl-g(t)]),'accent',2.6)+ln([X(-0.5),yl],[X(0.5),yl],'body',2);
  lin(-0.4,0.4,6).forEach(y=>{s+=arrow([X(y),yl+4],[X(y),yl+34],'exp',k,1.8);});
  s+=ln([X(0),yl],[X(0),yl-62],'mach',1.2,DASH)+tx([X(0)+6,yl-26],'Γ₀','flab')+tx([X(0.5)+6,yl-42],'Γ(y)','flab',tint('accent')+' '+mid)+tx([X(0.5)+4,yl+26],'w','flab',tint('exp'));
  s+=shape(planform(t=>4/(PI*7)*Math.sin(t),X,158,300))+ln([X(-0.5),158],[X(0.5),158],'mach',1.4,DASH)+tx([X(0.5)+6,162],'c/4','flab')+tx([210,226],'c(y), an ellipse with a straight quarter-chord line','axlab',mid);
  $('el_fig').innerHTML=s;
})();

/* =====================================================================
   Interactive 1 · The tilted lift
   ===================================================================== */
(function(){
  const go=sched(render),F=AF.naca(0,0.4,0.12).outline(60);
  const S=controls('dw_ctl',[{k:'a',id:'dw_a',label:'Angle of attack, α',unit:'degrees',min:0,max:12,step:0.5,v:8,dec:1,aria:'Angle of attack slider'},{k:'R',id:'dw_R',label:'Aspect ratio, AR',unit:'',min:3,max:30,step:0.5,v:5,dec:1,aria:'Aspect ratio slider'}],go);
  presets('dw_pre',[['Low aspect ratio: 4',{a:8,R:4}],['Light airplane: 7',{a:8,R:7}],['Sailplane: 25',{a:8,R:25}],['No lift',{a:0,R:5}]],S);renderers.push(go);
  function render(){
    const a=S.a/RD,W=WG.slope.elliptic(S.R),CL=W*a,ai=CL/(PI*S.R),ae=a-ai,k='dw',o=[330,208],c=250,A=3*a,I=3*ai;let s=markers(k);
    s+=tx([20,26],'Section of the wing, angles × 3','flab');
    s+=ln([o[0]-250,o[1]],[o[0]+215,o[1]],'mach',1.2,DASH);
    const put=q=>turn([o[0]+c*(q[0]-0.25),o[1]-c*q[1]],o,A);s+=shape(F.map(put))+ln(put([-0.3,0]),put([1.05,0]),'mach',1.2,DASH);
    /* velocity triangle in front of the section: V∞, then w, and their sum pointing at the quarter chord */
    const V=165,q=[o[0]-80,o[1]],from=[q[0]-V,q[1]-V*Math.tan(I)];
    const ghost=[from[0]+V,from[1]];s+=arrow(from,ghost,'stream',k,2.4)+tx([from[0],from[1]-9],'V∞','flab',tint('stream'));
    if(ai>1e-4){if(V*Math.tan(I)>9)s+=arrow(ghost,q,'exp',k,2.2);s+=arrow(from,q,'exp',k,2.4)+tx([from[0],q[1]+24],'local relative wind','flab',tint('exp'));if(V*Math.tan(I)>14)s+=tx([ghost[0]+6,(ghost[1]+q[1])/2+2],'w','flab',tint('exp'));}
    if(CL>0.02){const l=60+95*CL,tip=[o[0]+l*Math.sin(I),o[1]-l*Math.cos(I)];s+=arrow(o,tip,'comp',k,3)+ln(o,[o[0],tip[1]],'mach',1.3,DASH);if(l*Math.sin(I)>7)s+=arrow([o[0],tip[1]],tip,'comp',k,2.4);s+=halo(tip[0]+8,tip[1]+4,'D′ᵢ','start','comp')+halo((o[0]+tip[0])/2+10,(o[1]+tip[1])/2+6,'L′','start','comp');}
    s+=dot(o,'ink',3.5);
    /* the split of the angle */
    const P=frame({x0:592,y0:46,w:150,h:250,xmin:0,xmax:2,ymin:0,ymax:12,xt:[],yt:[0,2,4,6,8,10,12],ylab:'Angle (degrees)',ylabdx:30});s+=P.svg;
    const bar=(x,v0,v1,col)=>`<rect x="${fx(P.X(x))}" y="${fx(P.Y(v1))}" width="42" height="${fx(P.Y(v0)-P.Y(v1))}" style="fill:var(--${col})" fill-opacity=".85"/>`;
    s+=bar(0.22,0,ae*RD,'accent')+bar(0.22,ae*RD,S.a,'exp')+bar(1.22,0,S.a,'accent');
    s+=tx([P.X(0.5),314],'wing','flab',mid)+tx([P.X(1.5),314],'airfoil','flab',mid)+tx([667,336],'α = α_eff + αᵢ'.replace('α_eff','α<tspan font-size="10" dy="3">eff</tspan><tspan dy="-3">')+'</tspan>','flab',mid);
    $('dw_fig').innerHTML=s;
    tiles('dw_tiles',[['α<sub>i</sub>',f(ai*RD,2)+'°',`w = −${f(100*Math.tan(ai),1)}% of V<sub>∞</sub>`],['α<sub>eff</sub>',f(ae*RD,2)+'°','what the section feels'],['C<sub>L</sub>',f(CL,3),`airfoil alone: ${f(TAU*a,3)}`],['C<sub>D,i</sub>',f(CL*CL/(PI*S.R),4),CL>1e-6?`C<sub>L</sub>/C<sub>D,i</sub> = ${f(PI*S.R/CL,0)}`:'no lift, no induced drag']]);
    $('dw_short').innerHTML=CL>1e-6?`The downwash takes away ${f(100*ai/a,0)}% of the angle of attack`:'Without lift there is no downwash';
  }
})();

/* =====================================================================
   Interactive 2 · From one horseshoe to the lifting line
   ===================================================================== */
(function(){
  const go=sched(render),S=controls('hs_ctl',[{k:'n',id:'hs_n',label:'Steps of Γ along the span, n',unit:'',min:1,max:30,step:1,v:5,dec:0,aria:'Number of steps slider'}],go);
  presets('hs_pre',[['One horseshoe',{n:1}],['Two nested: 3 steps',{n:3}],['Three nested: 5 steps',{n:5}],['25 steps',{n:25}]],S);renderers.push(go);
  const x0=70,W=660,X=y=>x0+W*(y+0.65)/1.3;
  function render(){
    const n=Math.round(S.n),H=WG.horseshoes(n),k='hs';let s=markers(k);
    /* plan view */
    s+=tx([X(-0.65),22],'Seen from above, flight direction up','flab');
    H.Y.forEach((y,j)=>{const d=H.D[j];if(Math.abs(d)<1e-9)return;const w=0.8+5*Math.sqrt(Math.abs(d));s+=ln([X(y),48],[X(y),158],'exp',w.toFixed(1));if(n<=9){const u=Math.sign(-y)*13;s+=arrow([X(y)-u,128],[X(y)+u,128],'ink',k,1.6);}});
    s+=ln([X(-0.5),48],[X(0.5),48],'accent',4)+tx([X(0.5)+10,52],'lifting line','flab',tint('accent'))+tx([X(0.5)+18,152],'wake','flab',tint('exp'));
    /* circulation */
    const P=frame({x0,y0:192,w:W,h:130,xmin:-0.65,xmax:0.65,ymin:0,ymax:1.15,xt:[-0.5,-0.25,0,0.25,0.5],yt:[0,0.5,1],fx:v=>f(v,2),fy:v=>f(v,1),ylab:'Γ/Γ₀',ylabdx:40});
    const st=[[X(-0.5),P.Y(0)]];H.G.forEach((g,j)=>{st.push([X(H.Y[j]),P.Y(g)],[X(H.Y[j+1]),P.Y(g)]);});st.push([X(0.5),P.Y(0)]);
    s+=P.svg+pl(lin(0,PI,80).map(t=>[X(-Math.cos(t)/2),P.Y(Math.sin(t))]),'mach',1.8,DASH)+pl(st,'accent',2.6);
    /* vertical velocity: between two trailing vortices it runs from one infinity to the next */
    const lo=-1.6,hi=1,Q=frame({x0,y0:356,w:W,h:206,xmin:-0.65,xmax:0.65,ymin:lo,ymax:hi,xt:[-0.5,-0.25,0,0.25,0.5],yt:[-1.5,-1,-0.5,0,0.5,1],fx:v=>f(v,2),fy:v=>f(v,1),xlab:'y/b',ylab:'w in units of Γ₀/b',ylabdx:40});
    s+=`<defs>${region('hsq',x0,356,W,206)}</defs>`+Q.svg+ln([X(-0.65),Q.Y(0)],[X(0.65),Q.Y(0)],'mach',1.2);
    const out=y=>-0.5*(1-Math.abs(2*y)/Math.sqrt(4*y*y-1)),cl=v=>Math.max(lo-1,Math.min(hi+1,v));let g='';
    g+=ln([X(-0.5),Q.Y(-0.5)],[X(0.5),Q.Y(-0.5)],'mach',1.8,DASH);[-1,1].forEach(q=>{g+=pl(lin(0.5005,0.65,60).map(y=>[X(q*y),Q.Y(cl(out(y)))]),'mach',1.8,DASH);});
    const ends=[-0.65,...H.Y.filter((_,j)=>Math.abs(H.D[j])>1e-9),0.65],m=n>12?24:60;
    for(let i=1;i<ends.length;i++){const a=ends[i-1],b=ends[i];g+=pl(lin(0,PI,m).slice(1,-1).map(t=>{const y=a+(b-a)*(1-Math.cos(t))/2;return [X(y),Q.Y(cl(H.w(y)))];}),'accent',n>12?1.2:2);}
    H.mid.forEach(y=>{g+=dot([X(y),Q.Y(H.w(y))],'accent',n>12?3.4:4.6);});
    s+=`<g clip-path="url(#hsq)">${g}</g>`+halo(X(-0.64),Q.Y(0)-8,'upwash','start','muted')+halo(X(-0.64),Q.Y(0)+17,'downwash','start','muted');
    $('hs_fig').innerHTML=s;
    const tv=H.D.filter(d=>Math.abs(d)>1e-9).length,w=H.w(H.mid[0]),lift=H.G.reduce((q,v,j)=>q+v*(H.Y[j+1]-H.Y[j]),0);
    tiles('hs_tiles',[['Horseshoes',f(tv/2,0),`${tv} trailing vortices`],['w at the dots',f(w,4),'times Γ₀/b; continuous: −0.5 (12)'],['∫Γ dy, the lift',f(lift,4),'times Γ₀b; continuous: π/4 = 0.7854'],['Sum of all trailing Γ','0','what goes out must come back']]);
    $('hs_short').innerHTML=n===1?'One horseshoe: infinite downwash at the tips':`${tv/2} nested horseshoes`;
  }
})();

/* =====================================================================
   Interactive 3 · Design a wing
   ===================================================================== */
const peak=w=>{let m=[-9,0];for(let i=0;i<=180;i++){const t=PI/2*(0.06+0.94*i/180),c=w.cl(t);if(c>m[0]+1e-6||i===180&&c>m[0]-1e-3)m=[c,Math.cos(t)];}return {cl:m[0],eta:Math.max(0,m[1])<1e-6?0:m[1]};};
(function(){
  const go=sched(render),S=controls('wg_ctl',[{k:'R',id:'wg_R',label:'Aspect ratio, AR',unit:'',min:4,max:20,step:0.5,v:8,dec:1,aria:'Aspect ratio slider'},{k:'t',id:'wg_t',label:'Taper ratio, tip chord / root chord',unit:'',min:0.05,max:1,step:0.05,v:1,aria:'Taper ratio slider'},
    {k:'w',id:'wg_w',label:'Twist of the tip',unit:'degrees',min:-6,max:3,step:0.5,v:0,dec:1,aria:'Twist slider'},{k:'L',id:'wg_L',label:'Lift coefficient, C<sub>L</sub>',unit:'',min:0.1,max:1.2,step:0.05,v:0.8,aria:'Lift coefficient slider'}],go);
  presets('wg_pre',[['Rectangular wing',{R:8,t:1,w:0,L:0.8}],['The best taper',{R:8,t:0.35,w:0,L:0.8}],['Too much taper',{R:8,t:0.1,w:0,L:0.8}],['Taper 0.2 with washout',{R:8,t:0.2,w:-3,L:0.8}]],S);renderers.push(go);
  hooks.wg=o=>{S.set(o);$('wg').scrollIntoView({block:'start'});};
  dragX('wg_fig',{x0:548,y0:36,y1:226,w:192,xmin:0,xmax:1},v=>S.set({t:Math.max(0.05,Math.round(20*v)/20)}));
  function render(){
    const w=WG.wing({AR:S.R,taper:S.t,twist:S.w/RD}),q=w.lift(S.L),E=WG.wing({AR:S.R,elliptic:true}),k='wg',m=peak(q);let s=markers(k);
    /* planform, to scale */
    const X=y=>240+440*y,yq=96;s+=tx([20,22],'Planform, to scale','flab')+shape(planform(w.chord,X,yq,440))+pl([...planform(E.chord,X,yq,440),planform(E.chord,X,yq,440)[0]],'mach',1.5,DASH);
    [-1,1].forEach(u=>{const c=w.chord(Math.acos(m.eta)),x=X(u*m.eta/2);if(m.eta>0||u>0)s+=ln([x,yq-110*c],[x,yq+330*c],'comp',3);});
    /* δ against taper */
    const ts=lin(0,1,25).map(t=>Math.max(t,0.02)),ds=ts.map(t=>[t,WG.wing({AR:S.R,taper:t,twist:S.w/RD,N:14}).lift(S.L).delta]),top=Math.max(0.05,q.delta*1.1,...ds.filter(d=>d[0]>=0.1).map(d=>d[1]*1.05)),sy=step(top,5),P=frame({x0:548,y0:36,w:192,h:190,xmin:0,xmax:1,ymin:0,ymax:top,xt:[0,0.2,0.4,0.6,0.8,1],yt:range(0,top,sy),fx:v=>f(v,1),fy:v=>f(v,places(sy)),xlab:'Taper ratio',ylab:'δ',ylabdx:40});
    s+=`<defs>${region('wgd',548,36,192,190)}</defs>`+P.svg+`<g clip-path="url(#wgd)">${pl(ds.map(d=>[P.X(d[0]),P.Y(d[1])]),'accent',2.4)}</g>`+dot([P.X(S.t),P.Y(q.delta)],'accent',6.5);
    /* along the span */
    const T=lin(0,PI,90),inner=T.filter(t=>Math.sin(t)>0.1),e=E.lift(S.L),plots=[['Circulation Γ/(bV∞)',t=>q.gamma(t),t=>e.gamma(t),T],['Section lift cₗ',t=>q.cl(t),t=>e.cl(t),inner],['Induced angle αᵢ (degrees)',t=>q.ai(t)*RD,t=>e.ai(t)*RD,inner]];
    plots.forEach(([name,g,h,use],i)=>{const v=use.map(g),z=use.map(h),hi=Math.max(...v,...z)*1.12,lo=Math.min(0,...v)*1.1,st=step(hi-lo,5),A=frame({x0:[58,308,558][i],y0:308,w:182,h:200,xmin:-0.5,xmax:0.5,ymin:lo,ymax:hi,xt:[-0.5,0,0.5],yt:range(lo,hi,st),fx:u=>f(u,1),fy:u=>f(u,places(st)),xlab:'y/b'});
      s+=A.svg+tx([A.X(-0.5),296],name,'flab');if(lo<0)s+=ln([A.X(-0.5),A.Y(0)],[A.X(0.5),A.Y(0)],'mach',1.2);
      s+=pl(use.map((t,j)=>[A.X(-Math.cos(t)/2),A.Y(z[j])]),'mach',1.8,DASH)+pl(use.map((t,j)=>[A.X(-Math.cos(t)/2),A.Y(v[j])]),'accent',2.6);
      if(i===1)[-1,1].forEach(u=>{s+=dot([A.X(u*m.eta/2),A.Y(m.cl)],'comp',5);});});
    $('wg_fig').innerHTML=s;
    tiles('wg_tiles',[['C<sub>D,i</sub>',f(q.CDi,4),`ellipse: ${f(e.CDi,4)}`],['δ',f(q.delta,3),`e = ${f(q.e,3)}, from (19)`],['Lift slope a',f(w.slope/RD,4),`per degree, τ = ${f(w.tau,3)}`],['Largest c<sub>l</sub>',f(m.cl,2),m.eta<0.02?'at the root':`at ${f(100*m.eta,0)}% of the half span`]]);
    $('wg_short').innerHTML=`Root at α − α<sub>L=0</sub> = ${f(q.al*RD,1)}°${S.w?`, tips at ${f(q.al*RD+S.w,1)}°`:''}`;
  }
})();

/* =====================================================================
   Interactive 4 · Lift slope and aspect ratio
   ===================================================================== */
(function(){
  const ARS=[0.5,1,1.5,2,3,4,5,6,8,10,12,14,16,18,20],VL=ARS.map(R=>[R,WG.lattice({AR:R})]),LL=lin(0.3,20,70).map(R=>[R,WG.wing({AR:R,N:14}).slope]),HB=lin(0,20,100).map(R=>[R,R?WG.slope.helmbold(R):0]);
  const go=sched(render),S=controls('ar_ctl',[{k:'R',id:'ar_R',label:'Aspect ratio, AR',unit:'',min:0.5,max:20,step:0.5,v:6,dec:1,aria:'Aspect ratio slider'},{k:'a',id:'ar_a',label:'Angle of attack, α',unit:'degrees',min:0,max:12,step:0.5,v:6,dec:1,aria:'Angle of attack slider'}],go);
  presets('ar_pre',[['AR = 20',{R:20}],['AR = 6',{R:6}],['AR = 2',{R:2}],['AR = 1: outside the theory',{R:1}]],S);renderers.push(go);
  dragX('ar_fig',{x0:440,y0:20,y1:370,w:300,xmin:0,xmax:20},v=>S.set({R:Math.max(0.5,Math.round(2*v)/2)}));
  function render(){
    const a=S.a/RD,l=WG.wing({AR:S.R}).slope,v=WG.lattice({AR:S.R}),h=WG.slope.helmbold(S.R),k='ar';let s=markers(k);
    const A=frame({x0:56,y0:20,w:310,h:350,xmin:0,xmax:12,ymin:0,ymax:1.4,xt:[0,2,4,6,8,10,12],yt:range(0,1.4,0.2),fy:u=>f(u,1),xlab:'α − zero-lift angle (degrees)',ylab:'C_L'.replace('_L','<tspan font-size="10" dy="3">L</tspan>'),ylabdx:36});
    const line=(m,c,w,x='')=>ln([A.X(0),A.Y(0)],[A.X(12),A.Y(m*12/RD)],c,w,x);
    s+=A.svg+line(TAU,'mach',1.8,DASH)+line(l,'accent',2.6)+line(v,'ink',2)+dot([A.X(S.a),A.Y(TAU*a)],'mach',4.5,true)+dot([A.X(S.a),A.Y(l*a)],'accent',6)+dot([A.X(S.a),A.Y(v*a)],'ink',5);
    s+=halo(A.X(8.6),A.Y(TAU*8.6/RD)-12,'airfoil','end','muted')+tx([A.X(0)+12,40],`AR = ${f(S.R,1)}`,'flab');
    const P=frame({x0:440,y0:20,w:300,h:350,xmin:0,xmax:20,ymin:0,ymax:7,xt:[0,5,10,15,20],yt:range(0,7,1),xlab:'Aspect ratio, AR',ylab:'Lift slope a (per radian)',ylabdx:30});
    s+=P.svg+ln([P.X(0),P.Y(TAU)],[P.X(20),P.Y(TAU)],'mach',1.8,DASH)+halo(P.X(19.6),P.Y(TAU)-7,'2π','end','muted')+pl(LL.map(q=>[P.X(q[0]),P.Y(q[1])]),'accent',2.6)+pl(HB.map(q=>[P.X(q[0]),P.Y(q[1])]),'exp',2);
    VL.forEach(q=>{s+=dot([P.X(q[0]),P.Y(q[1])],'ink',3.6);});
    s+=ln([P.X(S.R),P.Y(0)],[P.X(S.R),P.Y(7)],'mach',1.2,'stroke-dasharray="3 4"')+dot([P.X(S.R),P.Y(l)],'accent',6.5)+dot([P.X(S.R),P.Y(v)],'ink',5.5);
    $('ar_fig').innerHTML=s;
    const pc=x=>`${x>=0?'+':'−'}${f(Math.abs(100*x),0)}% against the lattice`;
    tiles('ar_tiles',[['a, lifting line',f(l,2),pc(l/v-1)],['a, vortex lattice',f(v,2),'per radian, 72 panels per half'],['a, Helmbold',f(h,2),pc(h/v-1)],[`C<sub>L</sub> at ${f(S.a,1)}°`,f(v*a,3),`airfoil: ${f(TAU*a,3)}`]]);
    $('ar_short').innerHTML=S.R<4?'The lifting line is not valid here':`The wing has ${f(100*v/TAU,0)}% of the lift slope of its airfoil`;
  }
})();

/* =====================================================================
   Interactive 5 · Drag of an airplane in level flight
   ===================================================================== */
const PLANE={W:11000,S:16,cd:0.027,e:0.8,max:1.5};
/* level flight at the speed V: lift coefficient, the two parts of the drag, and the speed of least drag */
const level=({W,S,cd,e},b,rho,V)=>{const q=0.5*rho*V*V,K=1/(PI*e*b*b/S),CL=W/(q*S),qm=W/S*Math.sqrt(K/cd);return {q,AR:b*b/S,CL,D0:q*S*cd,Di:q*S*K*CL*CL,Vm:Math.sqrt(2*qm/rho),Dm:2*qm*S*cd,CLm:Math.sqrt(cd/K)};};
(function(){
  const go=sched(render),S=controls('lf_ctl',[{k:'V',id:'lf_V',label:'Speed, V<sub>∞</sub>',unit:'m/s',min:20,max:90,step:1,v:55,dec:0,aria:'Speed slider'},{k:'b',id:'lf_b',label:'Span, b',unit:'m',min:8,max:18,step:0.5,v:11,dec:1,aria:'Span slider'},{k:'z',id:'lf_z',label:'Altitude',unit:'km',min:0,max:6,step:0.5,v:0,dec:1,aria:'Altitude slider'}],go);
  presets('lf_pre',[['Cruise, 55 m/s (Example 7)',{V:55,b:11,z:0}],['Approach, 30 m/s',{V:30,b:11,z:0}],['Longer wing, 16 m',{V:30,b:16,z:0}],['At 5 km',{V:55,b:11,z:5}]],S);renderers.push(go);
  dragX('lf_fig',{x0:62,y0:20,y1:370,w:380,xmin:20,xmax:90},v=>S.set({V:Math.round(v)}));
  function render(){
    const rho=atm(1000*S.z).rho,at=V=>level(PLANE,S.b,rho,V),Vs=Math.sqrt(2*PLANE.W/(rho*PLANE.S*PLANE.max)),V=Math.max(S.V,Vs),q=at(V),k='lf';let s=markers(k);
    const top=2500,A=frame({x0:62,y0:20,w:380,h:350,xmin:20,xmax:90,ymin:0,ymax:top,xt:range(20,90,10),yt:range(0,top,500),xlab:'Speed (m/s)',ylab:'Drag (N)',ylabdx:46}),vs=lin(Vs,90,120);
    s+=`<defs>${region('lfa',62,20,380,350)}</defs>`+A.svg;
    const C=(g,c,w,x='')=>pl(vs.map(v=>[A.X(v),A.Y(Math.min(2*top,g(at(v))))]),c,w,x);
    s+=`<g clip-path="url(#lfa)">${C(d=>d.D0,'mach',2,DASH)+C(d=>d.Di,'exp',2.4)+C(d=>d.D0+d.Di,'accent',2.8)}</g>`;
    s+=ln([A.X(Vs),A.Y(0)],[A.X(Vs),A.Y(top)],'comp',1.3,'stroke-dasharray="3 4"')+halo(A.X(Vs)+5,A.Y(top)+16,`stall, ${f(Vs,1)} m/s`,'start','comp');
    if(q.Vm>=Vs&&q.Vm<=90)s+=dot([A.X(q.Vm),A.Y(q.Dm)],'accent',5.5,true);
    [[q.D0,'mach'],[q.Di,'exp'],[q.D0+q.Di,'accent']].forEach(([d,c])=>{if(d<=top)s+=dot([A.X(V),A.Y(d)],c,c==='accent'?6.5:4.5);});
    /* drag polar */
    const P=frame({x0:520,y0:20,w:220,h:350,xmin:0,xmax:0.16,ymin:0,ymax:1.6,xt:[0,0.05,0.1,0.15],yt:range(0,1.6,0.2),fx:v=>f(v,2),fy:v=>f(v,1),xlab:sub('C','D'),ylab:sub('C','L'),ylabdx:36}),cd=l=>PLANE.cd+l*l/(PI*PLANE.e*q.AR);
    s+=`<defs>${region('lfp',520,20,220,350)}</defs>`+P.svg+`<g clip-path="url(#lfp)">${ln([P.X(0),P.Y(0)],[P.X(3*cd(q.CLm)),P.Y(3*q.CLm)],'mach',1.4,DASH)+ln([P.X(PLANE.cd),P.Y(0)],[P.X(PLANE.cd),P.Y(1.6)],'mach',1.2,'stroke-dasharray="3 4"')+pl(lin(0,PLANE.max,60).map(l=>[P.X(cd(l)),P.Y(l)]),'accent',2.6)}</g>`;
    s+=dot([P.X(cd(q.CLm)),P.Y(q.CLm)],'accent',5.5,true)+dot([P.X(cd(q.CL)),P.Y(q.CL)],'accent',6.5)+halo(P.X(0.155),P.Y(0.1),'dashed tangent: largest L/D','end','muted');
    $('lf_fig').innerHTML=s;
    const D=q.D0+q.Di;
    tiles('lf_tiles',[['Total drag',f(D,0)+' N',`L/D = ${f(PLANE.W/D,1)}`],['Induced part',f(q.Di,0)+' N',`${f(100*q.Di/D,0)}% of the total`],['C<sub>L</sub>',f(q.CL,3),`AR = ${f(q.AR,2)}`],['Least drag',f(q.Dm,0)+' N',`at ${f(q.Vm,1)} m/s, L/D = ${f(PLANE.W/q.Dm,1)}`]]);
    $('lf_short').innerHTML=S.V<Vs-1e-9?'Below the stall speed: shown at the stall':V<q.Vm?'Slower than the speed of least drag':'Faster than the speed of least drag';
  }
})();

/* =====================================================================
   Worked examples
   ===================================================================== */
watch(['e1_V','e1_c','e1_a','e1_w','e1_z'],()=>{const V=num('e1_V'),c=num('e1_c'),a=num('e1_a')/RD,w=num('e1_w'),z=num('e1_z')/RD;if(bad('e1_tab',V>0&&c>0&&w>=0&&isFinite(a)&&isFinite(z)))return;
  const q=0.5*RHO*V*V,ai=Math.atan(w/V),l=TAU*(a-ai-z),L=q*c*l;
  exTable('e1_tab',[['α<sub>i</sub>','arctan(1.2/50) (2)'.replace('1.2/50',`${w}/${V}`),f(ai*RD,3)+'°'],['α<sub>eff</sub>','α − α<sub>i</sub> (2)',f((a-ai)*RD,3)+'°',null,1],['c<sub>l</sub>','2π(α<sub>eff</sub> − α<sub>L=0</sub>)',f(l,4),null,1],['c<sub>l</sub>, airfoil alone','2π(α − α<sub>L=0</sub>)',f(TAU*(a-z),4)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,1)],['L′ (N/m)','q<sub>∞</sub>c c<sub>l</sub>',f(L,0),null,1],['D′<sub>i</sub> (N/m)','L′ sin α<sub>i</sub> (3)',f(L*Math.sin(ai),1),null,1]]);});
watch(['e2_W','e2_b','e2_V'],()=>{const W=1000*num('e2_W'),b=num('e2_b'),V=num('e2_V');if(bad('e2_tab',W>0&&b>0&&V>0))return;
  const d=PI*b/4,G0=W/(RHO*V*d),w=G0/(TAU*d);
  exTable('e2_tab',[['b₀ (m)','πb/4',f(d,2)],['Γ (m²/s)','W/(ρ<sub>∞</sub>V<sub>∞</sub>b₀)',f(G0,1),null,1],['Sinking speed (m/s)','Γ/(2πb₀), each due to the other (6)',f(w,2),null,1],['Downwash halfway (m/s)','2Γ/(2πb₀/2), both together (6)',f(4*w,2),null,1],['Its angle at this speed','arctan(downwash/V<sub>∞</sub>)',f(Math.atan(4*w/V)*RD,1)+'°']]);});
watch(['e3_b','e3_S','e3_W','e3_V'],()=>{const b=num('e3_b'),A=num('e3_S'),W=1000*num('e3_W'),V=num('e3_V'),rho=0.909;if(bad('e3_tab',b>0&&A>0&&W>0&&V>0))return;
  const R=b*b/A,q=0.5*rho*V*V,l=W/(q*A),G0=2*V*A*l/(PI*b),ai=l/(PI*R),cd=l*ai;
  exTable('e3_tab',[['AR','b²/S (1)',f(R,3)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q,0)],['C<sub>L</sub>','W/(q<sub>∞</sub>S)',f(l,4)],['Γ<sub>0</sub> (m²/s)','2V<sub>∞</sub>SC<sub>L</sub>/(πb)',f(G0,2),null,1],['Downwash (m/s)','Γ<sub>0</sub>/(2b) (12)',f(G0/(2*b),3),null,1],['α<sub>i</sub>','C<sub>L</sub>/(πAR) (13), in degrees',f(ai*RD,3)+'°'],['C<sub>D,i</sub>','C<sub>L</sub>²/(πAR) (14)',f(cd,5)],['D<sub>i</sub> (N)','q<sub>∞</sub>SC<sub>D,i</sub>',f(q*A*cd,0),null,1],['α<sub>eff</sub> − α<sub>L=0</sub>','c<sub>l</sub>/(2π), with c<sub>l</sub> = C<sub>L</sub>',f(l/TAU*RD,3)+'°'],['α − α<sub>L=0</sub>','sum with α<sub>i</sub>',f((l/TAU+ai)*RD,3)+'°',null,1]]);});
(function(){tabset('exW');
  watch(['e4_R','e4_a'],()=>{const R=num('e4_R'),a=num('e4_a')/RD;if(bad('e4_tab',R>=0.5&&isFinite(a)&&a!==0))return;
    const k=2*R/PI,r=Math.SQRT1_2,m=[[k+1,-(k+3)],[k*r+1,k*r+3]],D=m[0][0]*m[1][1]-m[0][1]*m[1][0],A1=a*(m[1][1]-m[0][1])/D,A3=a*(m[0][0]-m[1][0])/D,l=PI*R*A1,d=3*(A3/A1)**2,F=WG.wing({AR:R}).at(a);
    exTable('e4_tab',[['k','2AR/π',f(k,4)],['α (rad)','απ/180',f(a,5)],['A<sub>1</sub>','from the two equations',f(A1,5),null,1],['A<sub>3</sub>','from the two equations',f(A3,5),null,1],['C<sub>L</sub>','πAR A<sub>1</sub> (17)',f(l,4),null,1],['δ','3(A<sub>3</sub>/A<sub>1</sub>)² (19)',f(d,4),null,1],['C<sub>D,i</sub>','C<sub>L</sub>²(1 + δ)/(πAR) (18)',f(l*l*(1+d)/(PI*R),5),null,1],{sect:'Compare: 24 terms'},['C<sub>L</sub>','(16), (17)',f(F.CL,4)],['δ','(19)',f(F.delta,4)],['C<sub>D,i</sub>','(18)',f(F.CDi,5)]]);});
  watch(['e5_R','e5_t','e5_z','e5_a'],()=>{const R=num('e5_R'),t=num('e5_t'),z=num('e5_z')/RD,a=num('e5_a')/RD;if(bad('e5_tab',R>=1&&R<=40&&t>=0.02&&t<=1&&isFinite(z)&&isFinite(a)))return;
    const w=WG.wing({AR:R,taper:t}),q=w.at(1),l=w.slope*(a-z);
    exTable('e5_tab',[['τ','solution of (16)',f(w.tau,4)],['δ','solution of (16), (19)',f(q.delta,4)],['a (per rad)','2π/[1 + 2(1 + τ)/AR] (21)',f(w.slope,3),null,1],['a (per degree)','aπ/180',f(w.slope/RD,4)],['C<sub>L</sub>','a(α − α<sub>L=0</sub>)',f(l,4),null,1],['c<sub>l</sub> of the airfoil','2π(α − α<sub>L=0</sub>)',f(TAU*(a-z),4)],['C<sub>D,i</sub>','C<sub>L</sub>²(1 + δ)/(πAR) (18)',f(l*l*(1+q.delta)/(PI*R),5),null,1]]);});
  $('e5_go').onclick=()=>{const R=num('e5_R'),t=num('e5_t'),l=WG.wing({AR:Math.max(1,R||8),taper:Math.min(1,Math.max(0.05,t||0.4))}).slope*(num('e5_a')-num('e5_z'))/RD;hooks.wg({R:Math.min(20,Math.max(4,R||8)),t:Math.min(1,Math.max(0.05,t||0.4)),w:0,L:Math.min(1.2,Math.max(0.1,l||0.5))});};
})();
watch(['e6_1','e6_a','e6_l','e6_d','e6_2'],()=>{const R1=num('e6_1'),R2=num('e6_2'),a=num('e6_a'),l=num('e6_l'),d=num('e6_d');if(bad('e6_tab',R1>0&&R2>0&&isFinite(a)&&isFinite(l)&&d>0))return;
  const i1=l/(PI*R1),i2=l/(PI*R2),c=d-l*i1,d2=c+l*i2;
  exTable('e6_tab',[['α<sub>i</sub>, first wing','C<sub>L</sub>/(πAR<sub>1</sub>) (13)',f(i1*RD,3)+'°'],['α<sub>eff</sub>, both wings','α − α<sub>i</sub> (2)',f(a-i1*RD,3)+'°'],['α<sub>i</sub>, second wing','C<sub>L</sub>/(πAR<sub>2</sub>) (13)',f(i2*RD,3)+'°'],['α, second wing','α<sub>eff</sub> + α<sub>i</sub>',f(a-i1*RD+i2*RD,3)+'°',null,1],['c<sub>d</sub>, both wings','C<sub>D</sub> − C<sub>L</sub>²/(πAR<sub>1</sub>)',f(c,5)],['C<sub>D</sub>, second wing','c<sub>d</sub> + C<sub>L</sub>²/(πAR<sub>2</sub>), or (20)',f(d2,5),null,1],['L/D','C<sub>L</sub>/C<sub>D</sub>, first and second wing',`${f(l/d,1)}, ${f(l/d2,1)}`]]);});
watch(['e7_W','e7_S','e7_b','e7_V'],()=>{const W=1000*num('e7_W'),A=num('e7_S'),b=num('e7_b'),V=num('e7_V');if(bad('e7_tab',W>0&&A>0&&b>0&&V>0))return;
  const q=level({...PLANE,W,S:A},b,RHO,V);
  exTable('e7_tab',[{sect:`(a) At ${V} m/s`},['AR','b²/S (1)',f(q.AR,3)],['q<sub>∞</sub> (N/m²)','½ρ<sub>∞</sub>V<sub>∞</sub>²',f(q.q,1)],['C<sub>L</sub>','W/(q<sub>∞</sub>S)',f(q.CL,4)],['D<sub>i</sub> (N)','W²/(πe q<sub>∞</sub>b²) (23)',f(q.Di,0),null,1],['D (N)','q<sub>∞</sub>SC<sub>D,0</sub> + D<sub>i</sub>',f(q.D0+q.Di,0),null,1],
    {sect:'(b) Least drag'},['C<sub>L</sub>','√(πeAR C<sub>D,0</sub>)',f(q.CLm,4)],['V<sub>∞</sub> (m/s)','√(2W/(ρ<sub>∞</sub>SC<sub>L</sub>))',f(q.Vm,1),null,1],['(L/D)<sub>max</sub>','½√(πeAR/C<sub>D,0</sub>)',f(W/q.Dm,2)],['D (N)','W/(L/D)<sub>max</sub>',f(q.Dm,0),null,1]]);});

/* =====================================================================
   Self-check quiz
   ===================================================================== */
(function(){
  const Q=[
    ['A wing has a span of 12 m and an area of 18 m². Its aspect ratio is…',['0.67','1.5','8','216'],2,'AR = b²/S = 144/18 = 8.'],
    ['Between the two tip vortices the air behind a lifting wing moves…',['up','down','toward the tips','not at all'],1,'Air flows from the high pressure below around the tips to the top. The two vortices it forms push the air between them down.'],
    ['A section is at α = 7° and the downwash gives α<sub>i</sub> = 2°. The section works like its airfoil at…',['2°','5°','7°','9°'],1,'α<sub>eff</sub> = α − α<sub>i</sub> = 5°, by (2).'],
    ['Why does an inviscid flow over a finite wing have drag?',['The Kutta condition fails at the tips','The lift is tilted backward by the downwash','The boundary layer separates','It has none, by d’Alembert’s paradox'],1,'The lift is perpendicular to the local relative wind, which points downward by α<sub>i</sub>. The work goes into the trailing vortices.'],
    ['A semi-infinite straight vortex starts next to P at the distance h. Its velocity at P, compared with that of an infinite one, is…',['the same','half','double','zero'],1,'V = Γ/(4πh) against Γ/(2πh), by (6). Two semi-infinite halves make one infinite filament.'],
    ['Which of these can a vortex filament in an inviscid fluid not do?',['Form a closed ring','Extend to infinity','End at a point in the fluid','Bend'],2,'This is Helmholtz’s second theorem. It is the reason why the bound vortex of a wing continues in trailing vortices.'],
    ['Where on the span does the strongest trailing vorticity leave a wing with an elliptical lift distribution?',['At midspan','Near the tips','Evenly along the span','At a quarter of the span'],1,'Its strength per unit span is |dΓ/dy|, which is zero at midspan and grows toward the tips.'],
    ['An elliptical wing with AR = 8 has C<sub>L</sub> = 0.5. Its induced drag coefficient is about…',['0.0050','0.0099','0.020','0.031'],1,'C<sub>D,i</sub> = C<sub>L</sub>²/(πAR) = 0.25/25.13 = 0.0099.'],
    ['C<sub>L</sub> of the same wing doubles. C<sub>D,i</sub>…',['stays the same','doubles','grows four times','grows eight times'],2,'C<sub>D,i</sub> ∝ C<sub>L</sub>². The lift doubles, and so does the angle by which it is tilted.'],
    ['The Fourier series of a wing has A<sub>3</sub>/A<sub>1</sub> = 0.1 and no other terms. Then δ is…',['0.01','0.03','0.1','0.3'],1,'δ = 3(0.1)² = 0.03, by (19), and e = 1/1.03 = 0.97.'],
    ['An untwisted wing with a taper ratio of 0.1 reaches its largest c<sub>l</sub>…',['at the root','far outboard','at the same value everywhere','exactly at the tip'],1,'The chord shrinks faster toward the tip than the load does. Stall starts there, near the ailerons, unless the wing has washout.'],
    ['Compared with its airfoil, a finite wing without twist has…',['a smaller lift slope and the same zero-lift angle','the same lift slope and a larger zero-lift angle','a larger lift slope','the same lift curve'],0,'At zero lift there is no downwash, so α<sub>L=0</sub> stays the same. The slope falls to a<sub>0</sub>/[1 + a<sub>0</sub>(1 + τ)/(πAR)].'],
    ['In level flight at constant weight an airplane slows down from 80 to 40 m/s. The induced drag force…',['falls to a quarter','halves','doubles','grows four times'],3,'D<sub>i</sub> = W²/(πe q<sub>∞</sub>b²), and q<sub>∞</sub> has fallen to a quarter.'],
    ['For which wing is the lifting-line theory a poor choice?',['Straight wing, AR = 9','Tapered wing, AR = 7','Delta wing, AR = 2','Twisted wing, AR = 12'],2,'The theory shrinks the chord to a line and has no sweep. A lifting-surface method such as the vortex lattice is needed.']];
  const box=$('quiz'),ans={};
  box.innerHTML=Q.map((q,i)=>`<div class="qitem" role="group" aria-labelledby="qt${i}"><p class="qt" id="qt${i}"><span class="qn">${i+1}</span>${q[0]}</p><div class="opts">${q[1].map((o,j)=>`<label id="ql${i}_${j}"><input type="radio" name="q${i}" value="${j}"> <span>${o}</span></label>`).join('')}</div><p class="fb" id="qf${i}" hidden></p></div>`).join('');
  const score=()=>{const n=Object.keys(ans).length,c=Object.values(ans).filter(Boolean).length;$('q_score').textContent=n?`Score: ${c} / ${n} answered (${Q.length} total)`:'';};
  Q.forEach((q,i)=>{box.querySelectorAll(`input[name="q${i}"]`).forEach(inp=>inp.addEventListener('change',()=>{
    const j=+inp.value,ok=j===q[2];ans[i]=ok;
    q[1].forEach((_,k)=>{const l=$(`ql${i}_${k}`);l.classList.remove('right','wrong');if(k===q[2])l.classList.add('right');else if(k===j)l.classList.add('wrong');});
    const fb=$('qf'+i);fb.hidden=false;fb.className='fb '+(ok?'ok':'no');fb.innerHTML=`<b>${ok?'Correct.':'Not quite.'}</b> ${q[3]}`;score();}));});
})();
