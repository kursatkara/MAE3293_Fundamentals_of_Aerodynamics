/* =====================================================================
   Conical-shock calculator: any two of M1, theta_c, beta -> the third, by the
   Taylor-Maccoll equation (conical.js, checked in tools/check-tables.js), with the
   wedge of the same half-angle beside it (core.js).
   ===================================================================== */
(function(){
  const MMAX=50, TMIN=0.1*D, F=['M','th','b'], box={M:$('cn_M'),th:$('cn_th'),b:$('cn_b')};
  const mode=()=>$('cn_mode').value, key=()=>({b:'b',t:'th',M:'M'})[mode()], strong=()=>$('cn_br').value==='strong';
  let st=null;   /* the last solution, or {err} */
  const go=sched(render);
  function lock(){const m=key();F.forEach(k=>{const e=box[k];e.readOnly=k===m;e.classList.toggle('solved',k===m);e.setAttribute('aria-readonly',k===m?'true':'false');});
    $('cn_brbox').hidden=m!=='b';
    $('cn_note').innerHTML={b:'β is solved from M₁ and θ<sub>c</sub>.',th:'θ<sub>c</sub> is solved from M₁ and β.',M:'M₁ is solved from θ<sub>c</sub> and β.'}[m];}
  function solve(){
    const m=mode(),M=parseFloat(box.M.value),th=parseFloat(box.th.value)*D,b=parseFloat(box.b.value)*D;
    const E=(t,d)=>({err:t,d}), full=(M,b)=>Object.assign(coneState(coneFromBeta(M,b,G,true),M,G),{max:coneMax(M,G)});
    if(m!=='M'&&!(M>1&&M<=MMAX))return E('Enter M₁ between 1 and 50.','The upstream flow must be supersonic for a shock.');
    if(m!=='t'&&!(th>=TMIN&&th<Math.PI/2))return E('Enter θ<sub>c</sub> of 0.1° or more.','For θ<sub>c</sub> → 0 the shock becomes a Mach wave, β = μ.');
    if(m==='b'){
      const r=coneShock(M,th,G,strong(),true);
      if(r.type==='detached')return E(`θ<sub>c</sub> = ${dg(th)} exceeds the largest cone angle, ${dg(r.max.cone)}, for M₁ = ${f(M,3)}.`,'No attached conical shock exists: a curved bow shock stands ahead of the vertex.');
      return r;}
    if(m==='t'){
      const mu=Math.asin(1/M);
      if(!(b>mu&&b<=Math.PI/2+1e-12))return E(`Enter β between μ = ${dg(mu)} and 90°.`,'Below the Mach angle there is no wave; 90° is the normal shock.');
      return full(M,Math.min(b,Math.PI/2));}
    /* m === 'M': theta_c and beta given */
    if(!(b>th&&b<Math.PI/2))return E('Enter β with θ<sub>c</sub> < β < 90°.','The shock lies outside the cone.');
    const Mx=inv(m=>coneFromBeta(m,b,G).cone,th,1/Math.sin(b)*(1+1e-12),MMAX);
    if(!isFinite(Mx))return E(`No M₁ ≤ 50 gives θ<sub>c</sub> = ${dg(th)} at β = ${dg(b)}.`,'For this β, the cone angle cannot be reached: lower θ<sub>c</sub> or raise β.');
    return full(Mx,b);}
  function update(){st=solve();
    /* write the solved quantity back into its (read-only) box */
    const m=mode(),e=box[key()];
    if(st.err)e.value='';else e.value=m==='M'?+st.M1.toFixed(4):+((m==='b'?st.beta:st.cone)*R).toFixed(4);
    go();}
  F.forEach(k=>box[k].addEventListener('input',update));
  $('cn_mode').addEventListener('change',()=>{lock();update();});
  $('cn_br').addEventListener('change',update);
  function preset(m,v){$('cn_mode').value=m;lock();box.M.value=v.M??'';box.th.value=v.th??'';box.b.value=v.b??'';$('cn_br').value=v.strong?'strong':'weak';update();}
  [['<i>M</i><sub>1</sub> = 2, θ<sub>c</sub> = 20°','b',{M:2,th:20}],['<i>M</i><sub>1</sub> = 2, θ<sub>c</sub> = 30° (a wedge detaches)','b',{M:2,th:30}],['<i>M</i><sub>1</sub> = 3, θ<sub>c</sub> = 10°','b',{M:3,th:10}],['<i>M</i><sub>1</sub> = 3, θ<sub>c</sub> = 20°, strong','b',{M:3,th:20,strong:1}],
   ['Detached: <i>M</i><sub>1</sub> = 2, θ<sub>c</sub> = 45°','b',{M:2,th:45}],['<i>M</i><sub>1</sub> = 3, β = 30°','t',{M:3,b:30}],['θ<sub>c</sub> = 15°, β = 30°','M',{th:15,b:30}]].forEach(([t,m,v])=>{
    const b=document.createElement('button');b.type='button';b.innerHTML=t;b.onclick=()=>preset(m,v);$('cn_pre').appendChild(b);});
  renderers.push(update);
  lock();update();

  const pAt=(r,M)=>r.shock.p21*Math.pow(T0T(r.shock.M2,G)/T0T(M,G),G/(G-1));   /* p/p1 behind the shock where the Mach number is M */
  /* streamline from (x0, h) above the axis, in units of the figure about the vertex */
  function streamline(r,x0,h,xmax){const pts=[[x0,h]];let x=h/Math.tan(r.beta),y=h;if(x>xmax)return [[x0,h],[xmax,h]];pts.push([x,y]);
    while(x<xmax&&pts.length<400){const t=Math.max(r.cone,Math.atan2(y,x)),[a,b]=coneAt(r,t),u=a*Math.cos(t)-b*Math.sin(t),v=a*Math.sin(t)+b*Math.cos(t),s=5/Math.hypot(u,v);x+=u*s;y+=v*s;pts.push([x,y]);}
    return pts;}
  function schematic(r,ok){
    const pf='cns',C=[250,150];let s=markers(pf)+`<defs><clipPath id="cnclip"><rect x="0" y="0" width="760" height="300"/></clipPath></defs><g clip-path="url(#cnclip)">`;
    if(!ok){$('cn_sch').innerHTML=s+tx([380,150],'Enter two valid values to draw the cone.','axlab','text-anchor="middle"')+'</g>';return;}
    const c=r.cone,b=r.beta,end=ray(C,c,700),low=ray(C,-c,700);
    s+=ln([0,C[1]],[760,C[1]],'mach',1.1,'stroke-dasharray="12 4 3 4"');
    s+=`<path d="M${fx(C[0])},${fx(C[1])} L${fx(end[0])},${fx(end[1])} L${fx(low[0])},${fx(low[1])} Z" style="fill:var(--soft);stroke:var(--body)" stroke-width="2.4"/>`;
    s+=ln(C,[760,C[1]],'mach',1.1,'stroke-dasharray="12 4 3 4"');
    [34,68,102,134].forEach(h=>[1,-1].forEach(q=>{s+=pl(streamline(r,-C[0],h,760-C[0]).map(p=>[C[0]+p[0],C[1]-q*p[1]]),'stream',1.5);}));
    s+=ln(C,ray(C,b,700),'comp',3)+ln(C,ray(C,-b,700),'comp',3);
    s+=arc(C,96,0,c,'muted',1.2)+arc(C,140,-b,0,'muted',1.2);
    const box=(p,t,cls)=>`<text x="${fx(p[0])}" y="${fx(p[1])}" class="${cls}" style="paint-order:stroke;stroke:var(--panel);stroke-width:5px">${t}</text>`;
    s+=box([16,142],`M₁ = ${f(r.M1,3)}`,'flab')+box([C[0]+104,C[1]-8],`θ<tspan dy="3" font-size="11">c</tspan><tspan dy="-3"> = ${f(c*R,1)}°</tspan>`,'axlab');
    const q=ray(C,-b*0.55,150);s+=box([q[0],q[1]+5],`β = ${f(b*R,1)}°`,'axlab');
    $('cn_sch').innerHTML=s+'</g>';}
  function compare(r,ok){
    if(!ok){$('cn_cmp').innerHTML='';$('cn_cmpn').textContent='Enter two valid values above.';return;}
    const w=oblique(r.M1,r.cone,G,r.beta>r.max.beta),a=w.type==='shock',W=(x,d=4)=>a?f(x,d):'—',s=r.shock,g=G,cp=a?2/(g*r.M1*r.M1)*(w.p21-1):NaN;
    const rows=[['Shock angle β',dg(r.beta),a?dg(w.beta):'detached'],['Deflection at the shock',dg(s.theta),a?dg(w.theta):'—'],['M<sub>n,1</sub> = M<sub>1</sub> sin β',f(s.Mn1),W(w.Mn1)],['Mach number just behind the shock',f(s.M2),W(w.M2)],['Mach number on the surface',f(r.Mc),W(w.M2)],
      ['p/p<sub>1</sub> just behind the shock',f(s.p21),W(w.p21)],['p/p<sub>1</sub> on the surface',f(r.pc1),W(w.p21)],['C<sub>p</sub> on the surface',f(r.cp),f(cp)],['p<sub>0,2</sub>/p<sub>0,1</sub>',f(r.p0r),W(w.p0r)],['Largest half-angle, attached',dg(r.max.cone),dg(thetaMax(r.M1,G))]];
    $('cn_cmp').innerHTML=`<thead><tr><th class="l">M<sub>1</sub> = ${f(r.M1,3)}, half-angle ${dg(r.cone)}</th><th>Cone</th><th>Wedge</th></tr></thead><tbody>`+rows.map(x=>`<tr><td class="l">${x[0]}</td><td class="hl">${x[1]}</td><td>${x[2]}</td></tr>`).join('')+'</tbody>';
    $('cn_cmpn').textContent=a?`The pressure rise on the wedge is ${f((w.p21-1)/(r.pc1-1),2)} times that on the cone.`:'The shock on a wedge of this half-angle is detached, while the shock on the cone is attached.';}
  function layer(r,ok){
    if(!ok){$('cn_ray').innerHTML='';$('cn_lay').innerHTML=tx([380,150],'Enter two valid values to draw the profiles.','axlab','text-anchor="middle"');return;}
    const c=r.cone,b=r.beta,at=t=>{const [vr,vt]=coneAt(r,t),M=MofV(Math.hypot(vr,vt),G);return {t,vr,vt,M,p:pAt(r,M),dir:t+Math.atan2(vt,vr)};};
    let h='<thead><tr><th>θ</th><th>V′<sub>r</sub></th><th>V′<sub>θ</sub></th><th>M</th><th>p/p<sub>1</sub></th><th>Flow angle</th></tr></thead><tbody>';
    for(let i=0;i<=6;i++){const q=at(b+(c-b)*i/6);h+=`<tr><td>${dg(q.t)}</td><td>${f(q.vr)}</td><td>${f(q.vt)}</td><td>${f(q.M)}</td><td>${f(q.p)}</td><td>${dg(q.dir)}</td></tr>`;}
    $('cn_ray').innerHTML=h+'</tbody>';
    /* the profiles, side by side */
    const Q=[];for(let i=0;i<=80;i++)Q.push(at(c+(b-c)*i/80));
    const nice=(a,z)=>{const d=Math.max(z-a,1e-3*Math.abs(z)),e=Math.pow(10,Math.floor(Math.log10(d/3))),k=[1,2,5,10].find(k=>d/(k*e)<=4.01)*e,l=Math.floor(a/k)*k,t=[];for(let v=l;v<z+k*0.999;v+=k)t.push(+v.toPrecision(10));return {t,d:Math.max(0,-Math.floor(Math.log10(k)+1e-9))};};
    const tt=nice(c*R,b*R),one=(x0,k,lab,col,id)=>{const v=Q.map(q=>q[k]),n=nice(Math.min(...v),Math.max(...v)),Fr=frame({x0,y0:14,w:300,h:226,xmin:c*R,xmax:b*R,ymin:n.t[0],ymax:n.t[n.t.length-1],xt:tt.t.filter(t=>t>=c*R-1e-9&&t<=b*R+1e-9),yt:n.t,fx:x=>f(x,tt.d),fy:x=>f(x,n.d),xlab:'Ray angle θ (deg)',ylab:lab,ylabdx:50});
      return Fr.svg+path(Q.map((q,i)=>(i?'L':'M')+fx(Fr.X(q.t*R))+','+fx(Fr.Y(q[k]))).join(''),col,2.4)+dot([Fr.X(c*R),Fr.Y(Q[0][k])],'body',5)+dot([Fr.X(b*R),Fr.Y(Q[80][k])],'comp',5);};
    $('cn_lay').innerHTML=one(66,'M','Mach number M','exp')+one(446,'p','Pressure ratio p/p₁','comp')+dot([250,291],'body',5)+tx([262,296],'cone surface','axlab')+dot([400,291],'comp',5)+tx([412,296],'just behind the shock','axlab');}
  function render(){
    const r=st,ok=!r.err,m=mode(),kk=key(),deg=x=>ok?f(x*R,4)+'°':'—',val=q=>ok?f(q(),4):'—';
    $('cn_short').textContent=`γ = ${f(G,3)}`;
    const note=()=>r.cone<1e-5?banner('warn','A normal shock: no cone corresponds to this shock angle.',''):r.beta>r.max.beta?banner('warn','This is the strong solution.','The flow between the shock and the cone is subsonic. On a free cone the weak solution is the one seen.'):r.shock.M2<1?banner('warn',`M = ${f(r.shock.M2,3)} just behind the shock: the flow over the cone is subsonic.`,'The cone angle is close to the largest one. The base of a finite cone can then influence the whole flow, so the solution is an idealization.'):r.Mc<1?banner('warn',`M<sub>c</sub> = ${f(r.Mc,3)}: subsonic on the surface, supersonic just behind the shock.`,'The compression between the shock and the surface passes through M = 1 without a shock.'):banner('info',`Attached shock at β = ${dg(r.beta)}, surface Mach number M<sub>c</sub> = ${f(r.Mc,3)}.`,'');
    $('cn_msg').innerHTML=ok?note():banner('warn',r.err,r.d);
    schematic(r,ok);
    const known=k=>k!==kk,rows=[
      ['M<sub>1</sub>',known('M')?'known':'solved',val(()=>r.M1),'M'],['θ<sub>c</sub>',known('th')?'known':'ray with V<sub>θ</sub> = 0',deg(r.cone),'th'],
      ['β',known('b')?'known':`solved, ${ok&&r.beta>r.max.beta?'strong':'weak'} solution`,deg(r.beta),'b'],
      ['μ = sin<sup>−1</sup>(1/M<sub>1</sub>)','Mach angle',ok?deg(Math.asin(1/r.M1)):'—'],
      'On the surface of the cone',
      ['M<sub>c</sub>','Taylor–Maccoll',val(()=>r.Mc)],['p<sub>c</sub>/p<sub>1</sub>','shock, then isentropic',val(()=>r.pc1)],['ρ<sub>c</sub>/ρ<sub>1</sub>','shock, then isentropic',val(()=>r.rc1)],['T<sub>c</sub>/T<sub>1</sub>','T<sub>0</sub> constant',val(()=>r.Tc1)],['C<sub>p,c</sub>','from p<sub>c</sub>/p<sub>1</sub>',val(()=>r.cp)],
      'Just behind the shock',
      ['M<sub>n,1</sub>','(9.13)',val(()=>r.shock.Mn1)],['M<sub>2</sub>','(9.18)',val(()=>r.shock.M2)],['Flow deflection δ','(9.23)',ok?deg(r.shock.theta):'—'],['p<sub>2</sub>/p<sub>1</sub>','(9.16)',val(()=>r.shock.p21)],['p<sub>0,2</sub>/p<sub>0,1</sub>','normal shock at M<sub>n,1</sub>',val(()=>r.p0r)],
      'Limits for this M<sub>1</sub>',
      ['Largest θ<sub>c</sub>, attached','maximum of θ<sub>c</sub>(β)',ok?deg(r.max.cone):'—'],['β at the largest θ<sub>c</sub>','weak and strong branches meet',ok?deg(r.max.beta):'—']];
    $('cn_tab').innerHTML=`<thead><tr><th class="l">Quantity</th><th class="l">Relation used</th><th>Value</th></tr></thead><tbody>`+rows.map(x=>typeof x==='string'?`<tr><td class="l" colspan="3" style="padding-top:12px;color:var(--ink);font-weight:600">${x}</td></tr>`:`<tr><td class="l">${x[0]}</td><td class="rel">${x[1]}</td><td class="${x[3]&&!known(x[3])?'hl':''}">${x[2]}</td></tr>`).join('')+'</tbody>';
    compare(r,ok);layer(r,ok);
    /* shock angle against half-angle for this M1, cone and wedge */
    let M1=ok?r.M1:NaN;if(!ok&&m!=='M'){const v=parseFloat(box.M.value);if(v>1&&v<=MMAX)M1=v;}
    if(!isFinite(M1)){$('cn_fig').innerHTML=tx([380,165],'Enter M₁ to draw the curves.','axlab','text-anchor="middle"');return;}
    const mx=coneMax(M1,G),tw=thetaMax(M1,G),bw=betaMax(M1,G),mu=Math.asin(1/M1),xmax=Math.max(10,Math.ceil((mx.cone*R+3)/5)*5),xt=[];for(let v=0;v<=xmax;v+=xmax>30?10:5)xt.push(v);
    const P={x0:58,y0:12,w:684,h:262},Fr=frame({...P,xmin:0,xmax,ymin:0,ymax:90,xt,yt:[0,15,30,45,60,75,90],xlab:'Half-angle of the cone or wedge (deg)',ylab:'Shock angle β (deg)',clip:'cnc'});
    const pts=(F,b0,b1,n)=>{let d='';for(let i=0;i<=n;i++){const b=b0+(b1-b0)*i/n;d+=(i?'L':'M')+fx(Fr.X(F(b)*R))+','+fx(Fr.Y(b*R));}return d;},W=b=>thetaOf(M1,b,G),
      /* the cone curve leaves beta = mu with a vertical fourth-power start: points closer together there, and where it turns */
      Kw=(()=>{let d='M'+fx(Fr.X(0))+','+fx(Fr.Y(mu*R));for(let i=1;i<=70;i++){const b=mu+(mx.beta-mu)*Math.pow(1-(1-i/70)**2,4);d+='L'+fx(Fr.X(coneFromBeta(M1,b,G).cone*R))+','+fx(Fr.Y(b*R));}return d;})();
    let g=`<defs>${Fr.clipDef}</defs>`+Fr.svg+`<g clip-path="url(#cnc)">`;
    g+=path(pts(W,mu,bw,120),'muted',1.6)+path(pts(W,bw,Math.PI/2,80),'muted',1.6,'stroke-dasharray="7 5"');
    g+=path(Kw,'comp',2.4)+path(pts(b=>coneFromBeta(M1,b,G).cone,mx.beta,Math.PI/2-1e-6,50),'comp',2.4,'stroke-dasharray="7 5"')+'</g>';
    g+=tx([P.x0+P.w-8,P.y0+P.h-48],`M₁ = ${f(M1,3)}`,'flab','text-anchor="end"')+tx([P.x0+P.w-8,P.y0+P.h-28],`largest half-angle: cone ${dg(mx.cone)}, wedge ${dg(tw)}`,'axlab','text-anchor="end"')+tx([P.x0+P.w-8,P.y0+P.h-10],`μ = ${dg(mu)}`,'axlab','text-anchor="end"');
    if(ok&&r.cone*R<=xmax)g+=dot([Fr.X(r.cone*R),Fr.Y(r.beta*R)],'accent',6);
    $('cn_fig').innerHTML=g;
  }
})();
