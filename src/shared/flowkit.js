/* ---------- drawing helpers for the low-speed lessons: tiles, clipping, flow arrows, dragging in two directions (needs helpers.js) ---------- */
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
