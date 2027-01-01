import fs from 'fs';import vm from 'vm';const w={};vm.runInNewContext(fs.readFileSync(new URL('../scenes.js',import.meta.url),'utf8'),{window:w,Math});
const {baan,rit,pad}=w.KERN;
for(const D of w.SCENES){const b=baan(D),r=rit(D,b.LEN),at=(s,n)=>{s=Math.min(b.LEN-1.01,Math.max(0,s));const i=s|0,f=s-i,m=(a)=>a[i]+(a[i+1]-a[i])*f,h=m(b.H);return{x:m(b.X)-Math.sin(h)*n,z:m(b.Z)-Math.cos(h)*n,h}};
 const ks=Object.keys(D.autos);let mis={},wide={};const W=D.autos.V.breed?2.02:1.9;
 for(let t=0;t<=D.duur;t+=.04){const p=ks.map(k=>{const s=r.defs[k].s(t),n=r.defs[k].n(s),q=at(s,n);q.h+=Math.atan((r.defs[k].n(s+1)-r.defs[k].n(s-1))/2);q.s=s;q.n=n;if(Math.abs(n)+W/2>(D.hw||7)+.3)wide[k]=[s|0,n.toFixed(1)];return q});
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const A=p[i],B=p[j];if(Math.hypot(A.x-B.x,A.z-B.z)>7)continue;
   let sep=-9;for(const h of[A.h,B.h])for(const e of[0,Math.PI/2]){const ux=Math.cos(h+e),uz=-Math.sin(h+e),ext=q=>{const c=Math.cos(q.h),s=-Math.sin(q.h);return 2.72*Math.abs(c*ux+s*uz)+W/2*Math.abs(-s*ux+c*uz)};sep=Math.max(sep,Math.abs((B.x-A.x)*ux+(B.z-A.z)*uz)-ext(A)-ext(B))}
   if(sep<.12){const k=ks[i]+ks[j];(mis[k]??=[]).push([t.toFixed(1),A.s|0,sep.toFixed(2),'n'+A.n.toFixed(1)+'/'+B.n.toFixed(1),'g'+(A.s-B.s).toFixed(1)])}}}
 const e=D.duur;console.log(D.id,'len',b.LEN,'m',b.m.map(x=>x|0).join(','),'pass',r.passT.toFixed(1),'eind s',r.sRef(e)|0,'t0',r.sRef(0)|0,'pad',pad(D).length,'buiten',JSON.stringify(wide));
 for(const k in mis){const a=mis[k];console.log('   BOTST',k,a.length,a[0].join(' '),'|',a[a.length>>1].join(' '),'|',a[a.length-1].join(' '))}}
