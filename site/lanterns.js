(()=>{
const DAYS=[0,0,0,0,0,0,0,1,1,1,8,1,0,4,3,12,19,14,2,1,2,10,0,2,1,7,0,0,0,0,0,1,0,1,1,1,1,1,1,2,12,2,1,1,2,7,0,0,2,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,3,0,6,3,0,0,0,3,1,2,4,0,1,0,9,3,0,4,2,1,3,1,0,2,3,0,0,0,4,0,1,4,11,15,17,1,0,4,6,1,1,1,0,1,5,6,0,1,0,0,0,1,2,1,1,0,0,1,2,0,2,3,0,1,0,0,2,0,1,0,1,0,1,2,1,0,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,2,1,1,3,1,2,8,0,1,0,4,3,2,5,9,7,13,13,5,4,2,4,5,12,13,1,0,0,0,4,11,7,0,0,0,0,1,6,1,2,2,2,1,5,7,5,2,0,1,0,0,3,1,2,1,0,0,0,15,5,0,0,4,0,0,2,3,0,1,0,0,2,0,6,6,6,13,3,0,3,5,1,1,0,4,1,1,5,0,0,0,0,2,11,17,0,3,1,3,7,55,78,24,2,1,5,18,22,36,4,3,1,3,2,5,5,1,0,2,0,1,3,2,0,0,2,0,0,2,2,0,0,0,0,0,1,1,0,1,0,0,0,0,5,0,3,0,1,1,0,1,0,0,0,0,0,0,1,0,1,1,0,0,0,1,4,0,0,0,0,0,0,0,0,0,2,0];
const START=Date.UTC(2026,11,25);
const level=n=>n===0?0:n<3?1:n<7?2:n<15?3:4;
const NIGHT=[
 {a:'#d9a67c',b:'#9a6650',c:'#47303f',g:.14},
 {a:'#ffcf8a',b:'#d9793f',c:'#7c3020',g:.28},
 {a:'#ffe3a6',b:'#f19348',c:'#a83f1e',g:.5},
 {a:'#fff0c4',b:'#ffa552',c:'#c94c20',g:.75},
 {a:'#fffbe6',b:'#ffc063',c:'#e2571f',g:1}];
const DAY=[
 {a:'#ffffff',b:'#f4f1ea',c:'#cfd3df'},{a:'#fffdf6',b:'#fdeedd',c:'#e2c3ae'},
 {a:'#ffc9ad',b:'#f58a62',c:'#c4502c'},{a:'#f98a5f',b:'#dd4e25',c:'#9c2c0e'},{a:'#f2683b',b:'#c5370f',c:'#7f1f06'}];
function body(x,w,h){x.beginPath();x.moveTo(-w*.28,-h*.5);x.bezierCurveTo(-w*.62,-h*.36,-w*.62,h*.36,-w*.28,h*.5);x.lineTo(w*.28,h*.5);x.bezierCurveTo(w*.62,h*.36,w*.62,-h*.36,w*.28,-h*.5);x.closePath()}
function sprite(l,dark,px){
 const s=document.createElement('canvas');s.width=s.height=px;const x=s.getContext('2d'),w=px*.36,h=px*.46,p=(dark?NIGHT:DAY)[l];x.translate(px/2,px/2);
 if(dark&&p.g){const g=x.createRadialGradient(0,0,w*.2,0,0,px*.5);g.addColorStop(0,`rgba(255,150,70,${.5*p.g})`);g.addColorStop(.5,`rgba(255,110,50,${.17*p.g})`);g.addColorStop(1,'rgba(255,100,40,0)');x.fillStyle=g;x.fillRect(-px/2,-px/2,px,px)}
 x.save();body(x,w,h);x.clip();
 const g=dark?x.createRadialGradient(0,h*.1,0,0,0,h*.62):x.createLinearGradient(-w*.5,0,w*.5,0);
 if(dark){g.addColorStop(0,p.a);g.addColorStop(.5,p.b);g.addColorStop(1,p.c)}else{g.addColorStop(0,p.b);g.addColorStop(.32,p.a);g.addColorStop(.7,p.b);g.addColorStop(1,p.c)}
 x.fillStyle=g;x.fillRect(-w,-h,2*w,2*h);
 x.lineWidth=Math.max(.6,px*.0035);
 for(let i=1;i<13;i++){const y=-h/2+h*i/13,k=.06*h*(i-6.5)/6.5;x.strokeStyle=dark?'rgba(70,18,8,.34)':'rgba(90,40,20,.17)';x.beginPath();x.moveTo(-w*.55,y);x.quadraticCurveTo(0,y+k+h*.018,w*.55,y);x.stroke();x.strokeStyle='rgba(255,255,255,.13)';x.beginPath();x.moveTo(-w*.55,y+x.lineWidth*1.4);x.quadraticCurveTo(0,y+k+h*.018+x.lineWidth*1.4,w*.55,y+x.lineWidth*1.4);x.stroke()}
 if(!dark){const e=x.createLinearGradient(0,-h/2,0,h/2);e.addColorStop(0,'rgba(60,30,40,.25)');e.addColorStop(.2,'rgba(0,0,0,0)');e.addColorStop(.8,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(60,30,40,.18)');x.fillStyle=e;x.fillRect(-w,-h,2*w,2*h)}
 x.restore();
 const cap=(y,d)=>{x.fillStyle=dark?'#11131f':'#1b2136';x.beginPath();x.ellipse(0,y+d*h*.028,w*.3,h*.02,0,0,7);x.fill();x.fillRect(-w*.3,y-(d<0?h*.028:0),w*.6,h*.028);x.beginPath();x.ellipse(0,y,w*.3,h*.02,0,0,7);x.fillStyle=dark?'#2a2433':'#39415c';x.fill()};
 cap(-h*.5,-1);cap(h*.5,1);
 x.strokeStyle=dark?'#c0603a':'#b4320f';x.lineWidth=px*.012;x.lineCap='round';x.beginPath();x.moveTo(0,h*.53);x.lineTo(0,h*.66);x.stroke();
 return s}
window.lamp=(cv,l,a,b)=>document.fonts.ready.then(()=>{const n=cv.clientWidth*Math.min(2,devicePixelRatio||1);cv.width=cv.height=n;const x=cv.getContext('2d');x.strokeStyle=DARK?'rgba(190,175,200,.75)':'rgba(30,35,60,.7)';x.lineWidth=n*.006;x.beginPath();if(b){x.moveTo(n/2,n*.12);x.lineTo(n/2,n*.27);x.stroke()}x.drawImage(sprite(l,DARK,Math.round(n)),0,0);x.textAlign='center';x.textBaseline='middle';x.fillStyle=DARK?(l?'#5a1a08':'#2e1c2c'):(l>1?'#fff6ec':'#7a2a10');if(a){x.font=`900 ${n*.055}px "Zen Kaku Gothic New"`;x.fillText(a,n/2,n*.385)}if(b){x.font=`800 ${n*.17}px "Big Shoulders"`;x.fillText(b,n/2,n*.51)}});
const COL=['#2746c7','#f07ea3','#ffc02e','#1f9e86','#e4552b'];
window.Lanterns=function(cv,o={}){
 const dark=DARK,x=cv.getContext('2d');const big=[0,1,2,3,4].map(l=>sprite(l,dark,360)),small=[0,1,2,3,4].map(l=>sprite(l,dark,96));
 let W,H,dpr;const size=()=>{dpr=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr};size();addEventListener('resize',size);
 const weeks=Math.floor(DAYS.length/7);let cam=0,born=performance.now();
 const still=o.still||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const fire=dark&&o.fire!==false;
 const SKY=[[.115,.45,.3,'255,196,92',0],[.885,.42,.33,'255,120,104',1.1],[.36,.13,.17,'150,196,255',2.3],[.94,.2,.22,'255,214,140',3.2],[.66,.11,.18,'255,150,190',.5],[.05,.2,.22,'126,226,205',4]];
 const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
 function boom(px,py,R,rgb,age,seed){
  if(age<0){const u=1+age/.9;if(u<0)return;const y=H*(o.vy||.6)+(py-H*(o.vy||.6))*(1-(1-u)*(1-u));const g=x.createLinearGradient(px,y,px,y+R*.35);g.addColorStop(0,`rgba(${rgb},.9)`);g.addColorStop(1,`rgba(${rgb},0)`);x.strokeStyle=g;x.lineWidth=Math.max(1.2,R*.01);x.beginPath();x.moveTo(px,y);x.lineTo(px+R*.01,y+R*.35);x.stroke();return}
  const L=3;if(age>L)return;const ease=v=>1-Math.pow(1-Math.min(1,v),3.2),fall=v=>R*.055*v*v,fade=Math.max(0,1-Math.pow(age/L,2.2));
  const gl=x.createRadialGradient(px,py,0,px,py,R*1.25);gl.addColorStop(0,`rgba(${rgb},${.3*Math.exp(-age*1.3)+.05*fade})`);gl.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=gl;x.fillRect(px-R*1.3,py-R*1.3,R*2.6,R*2.6);
  for(let ring=0;ring<3;ring++){const n=[46,30,16][ring],k=[1,.68,.36][ring],c=ring===2?'255,248,230':rgb;
   for(let i=0;i<n;i++){const A=(i+rnd(seed+ring,i)*.55)/n*6.283,v=R*k*(.9+.16*rnd(i,seed+ring*7));
    for(let j=0;j<15;j++){const q=age-j*.05*(1+age*.5);if(q<=0)break;const d=v*ease(q*.62),X=px+Math.cos(A)*d,Y=py+Math.sin(A)*d+fall(q),tw=j===0?1:(.75*(1-j/15)),fl=age>1.5?.55+.45*Math.sin(age*26+i*9+j):1;
     x.fillStyle=`rgba(${j===0&&age<.55?'255,250,235':c},${fade*tw*fl})`;x.beginPath();x.arc(X,Y,Math.max(.7,R*.0105*(1-j*.045)*(j===0?1.25:1)),0,7);x.fill()}}}}
 function sky(t){x.save();x.globalCompositeOperation='lighter';SKY.forEach(([a,b,r,c,d],i)=>{const P=5.4,u=t+3.4-d,n=Math.floor(u/P);boom(W*(a+(rnd(i,n)-.5)*.05),H*b,Math.min(W*.42,H*r*.95),c,u-n*P-.9,i*17+n)});x.restore()}
 function frame(now){const t=(still?+(Q.get('st')||4.5):(now-born)/1000);x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  if(dark){const g=x.createRadialGradient(W/2,H*(o.vy||.6),0,W/2,H*(o.vy||.6),W*.42);g.addColorStop(0,'rgba(255,140,60,.34)');g.addColorStop(.4,'rgba(220,80,50,.12)');g.addColorStop(1,'rgba(200,60,60,0)');x.save();x.translate(0,H*(o.vy||.6)*.5);x.scale(1,.5);x.fillStyle=g;x.fillRect(0,-H,W,H*4);x.restore()}
  if(fire)sky(t)
  const z0=3.6,s0=Math.min(W/6.9,H*.3),f=s0*z0,vy=H*(o.vy||.6),top=-(vy-H*(o.top||.15))/s0,cx=W*(o.cx||.5),gap=1.12;
  for(let k=weeks-1;k>=0;k--){const z=z0+k*gap-cam;if(z<.9)continue;const s=f/z,fade=Math.min(1,(z-.9)/.5),far=Math.max(0,1-k*.0);
   const sway=still?0:Math.sin(t*.55+k*.9)*.05;const P=i=>{const u=(i-3)/3.35;return[cx+(u*3.12+sway)*s,vy+(top+.36*(1-u*u))*s]};
   const haze=Math.min(1,.35+7/z);x.globalAlpha=fade*haze;
   x.strokeStyle=dark?'rgba(150,140,170,.5)':'rgba(30,35,60,.55)';x.lineWidth=Math.max(.4,s*.012);x.beginPath();const a=P(-1),b=P(7);x.moveTo(...a);for(let i=-.5;i<=7;i+=.5)x.lineTo(...P(i));x.stroke();
   if(!dark)for(const q of k%3===0?[.5,5.5]:k%3===1?[2.5]:[4.5]){const[a1,b1]=P(q);ribbon(a1,b1,s*.8,k*5+q*2|0,t)}
   for(let i=0;i<7;i++){const d=k*7+i,n=DAYS[d],l=level(n),[px,py]=P(i);if(px<-s||px>W+s||py<-s*1.5)continue;
    const w=s*1.62,ang=still?0:Math.sin(t*.9+d*1.7)*.045;
        x.save();x.translate(px,py+s*.36);x.rotate(ang);
    const on=Math.min(1,Math.max(0,(t-.15-k*.045-i*.03)*2.4));
    const img=w*dpr>120?big:small;
    if(dark&&on<1){x.drawImage(img[0],-w/2,-w/2,w,w);x.globalAlpha=fade*haze*on}
    x.drawImage(img[l],-w/2,-w/2,w,w);
    const near=Math.min(58,s0*.72);if(s>near){const day=new Date(START+d*864e5);x.globalAlpha=fade*Math.min(1,(s-near)/(near*.5));x.font=`800 ${s*.34}px "Big Shoulders"`;x.textAlign='center';x.textBaseline='middle';x.fillStyle=dark?(l?'#5a1a08':'#2e1c2c'):(l>1?'#fff6ec':'#7a2a10');x.fillText(day.getUTCDate(),0,s*.02);if(day.getUTCDate()===1){x.font=`900 ${s*.13}px "Zen Kaku Gothic New"`;x.fillText((day.getUTCMonth()+1)+'月',0,-s*.23)}}
    x.restore()}
  }x.globalAlpha=1;
  if(!still||now-born<3000)requestAnimationFrame(frame)}
 function ribbon(px,py,s,d,t){const c=COL[d%5];x.save();x.translate(px,py);const r=s*.2;x.fillStyle=c;x.beginPath();x.arc(0,r*1.2,r,0,7);x.fill();x.fillStyle='rgba(255,255,255,.35)';for(let q=0;q<7;q++){const A=q/7*6.283;x.beginPath();x.arc(Math.cos(A)*r*.55,r*1.2+Math.sin(A)*r*.55,r*.2,0,7);x.fill()}
  for(let q=-2;q<=2;q++){const bx=q*r*.42,L=s*(.95+.1*Math.sin(d+q*2));x.strokeStyle=q%2?'#ffffff':c;x.globalAlpha*=1;x.lineWidth=r*.36;x.lineCap='butt';x.beginPath();x.moveTo(bx,r*2);const sw=still?0:Math.sin(t*1.3+d+q*.5)*s*.07;x.bezierCurveTo(bx*1.1,r*2+L*.4,bx*1.25+sw,r*2+L*.6,bx*1.35+sw*1.6,r*2+L);x.stroke()}x.restore()}
 document.fonts.ready.then(()=>requestAnimationFrame(frame));
 return{go:v=>{cam=v*(weeks-9)*1.12},day:v=>new Date(START+v*(weeks-9)*7*864e5)}};
})();
