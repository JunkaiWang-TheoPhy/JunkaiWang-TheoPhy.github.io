const c=document.querySelector('canvas'),g=c.getContext('2d'),box=c.parentElement,kind=Number(document.body.dataset.kind),accent=getComputedStyle(document.body).getPropertyValue('--accent').trim();let W=0,H=0,D=1,T=0,prev=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,amount=.62,mouse={x:-999,y:-999},lastMouse={x:-999,y:-999},trail=[];const pause=document.querySelector('#pause'),range=document.querySelector('#intensity');pause.textContent=paused?'Play':'Pause';pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Play':'Pause'};range.oninput=()=>amount=+range.value/100;
function resize(){
 const rect=c.getBoundingClientRect();
 W=box.clientWidth;H=box.clientHeight;
 if(!W||!H)return;
 // Render in design units and sample the actual displayed canvas at screen density.
 D=Math.min(2,devicePixelRatio*rect.width/W);
 c.width=Math.round(W*D);c.height=Math.round(H*D);
 g.setTransform(c.width/W,0,0,c.height/H,0,0);
}
new ResizeObserver(resize).observe(box);
addEventListener('resize',resize);
resize();
c.onpointermove=e=>{
 const r=c.getBoundingClientRect();
 mouse={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
};
c.onpointerleave=()=>mouse={x:-999,y:-999};let seed=kind*91+19;function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}const P=Array.from({length:6500},()=>[rnd(),rnd(),rnd(),rnd(),rnd()]);const tau=2*Math.PI;function dot(x,y,r,a,col=accent){let dx=x-mouse.x,dy=y-mouse.y,d=Math.hypot(dx,dy);if(!paused&&d<100){let f=(1-d/100)**2*35*amount;x+=(dx*.35-dy*.7)/(d+1)*f;y+=(dy*.35+dx*.7)/(d+1)*f;a=Math.min(1,a+.3)}g.globalAlpha=a;g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill();g.globalAlpha=1}function line(x,y,X,Y,a=.2,col=accent){g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.globalAlpha=1}function label(x,y,s){g.font='10px monospace';g.fillStyle=accent;g.globalAlpha=.7;g.fillText(s,x,y);g.globalAlpha=1}
// Lorenz RK4 trajectory, nondimensional standard parameters. Used for artistic study of dynamics, not as a model of RSI.
let L=[],v=[.1,0,0];const F=([x,y,z])=>[10*(y-x),x*(28-z)-y,x*y-8*z/3],plus=(a,b,h)=>a.map((x,i)=>x+b[i]*h);for(let i=0;i<16000;i++){let a=F(v),b=F(plus(v,a,.003)),d=F(plus(v,b,.003)),e=F(plus(v,d,.006));v=v.map((x,j)=>x+.001*(a[j]+2*b[j]+2*d[j]+e[j]));if(i>800)L.push(v.slice())}
const clusters=Array.from({length:12},(_,i)=>[.72*Math.cos(i*2.4),.72*Math.sin(i*2.4)]);
function draw(now){let dt=Math.min((now-prev)/1000||0,.04);prev=now;if(!paused)T+=dt;g.clearRect(0,0,W,H);let cx=W*.5,cy=H*.49,S=Math.min(W,H)*.43,q=T*.23;let n=W<500?2700:5800;
if(kind===0){for(let i=0;i<L.length;i+=3){let [x,y,z]=L[(i+Math.floor(T*25))%L.length],a=q*.35,X=x*Math.cos(a)+y*Math.sin(a),Y=(z-25)*.9;dot(cx+X*S/25,cy-Y*S/25,.55+(i%9===0?.3:0),.17+i/L.length*.36)}label(14,24,'LORENZ FLOW / DYNAMICAL METAPHOR');}
if(kind===1){for(let i=0;i<n;i++){let [u,v,w,b]=P[i],k=Math.floor(b*11),a=k*tau/11+.8*Math.sin(u*6+q+k),r=u**.75,off=(v-.5)*(.22+.12*Math.sin(u*20+k));let x=r*Math.cos(a)+off*Math.sin(a),y=r*Math.sin(a)-off*Math.cos(a);dot(cx+x*S,cy+y*S,.4+w*.9,.12+w*.48)}label(14,24,'BRANCHING FIELD / GENERATIVE STUDY');}
if(kind===2){let k=(Math.sin(q)+1)/2;for(let i=0;i<2200;i++){let [u,v,w,b]=P[i],j=i%55,r=Math.floor(i/55),X=(j/54-.5)*1.85,Y=(r/39-.5)*1.62,cl=clusters[i%12];X=X*(1-k*.65)+(cl[0]+(u-.5)*.35)*k*.65;Y=Y*(1-k*.65)+(cl[1]+(v-.5)*.35)*k*.65;dot(cx+X*S,cy+Y*S,.7+w*.8,.35+w*.4,i%7===0?'#e16f36':accent)}for(let i=0;i<5;i++)label(12,40+i*(H-70)/4,'0'+(4-i));label(W-102,24,'SYNTHETIC DATA');}
if(kind===3){let a=q*.7;for(let i=0;i<n;i++){let [u,v,w]=P[i],z=2*u-1,r=Math.sqrt(1-z*z),x=r*Math.cos(v*tau+a),y=r*Math.sin(v*tau+a);let b=.55;dot(cx+x*S,cy+(z*Math.cos(b)+y*Math.sin(b))*S,.5+w*.75,.10+(y+1)*.18)}g.strokeStyle=accent;g.globalAlpha=.28;g.beginPath();g.arc(cx,cy,S,0,tau);g.stroke();g.globalAlpha=1;let th=.65+amount*1.5,ph=q*2;let x=Math.sin(th)*Math.cos(ph),y=Math.sin(th)*Math.sin(ph),z=Math.cos(th);line(cx,cy,cx+x*S,cy+(z*Math.cos(.55)+y*Math.sin(.55))*S,1);dot(cx+x*S,cy+(z*Math.cos(.55)+y*Math.sin(.55))*S,5,.95);label(14,24,'BLOCH SPHERE / PURE STATE');}
if(kind===4){for(let i=0;i<n;i++){let [u,v,w,b]=P[i],r=.23+.8*u**1.8,a=v*tau+q/(r+.12),x=r*Math.cos(a),y=.28*r*Math.sin(a);if(b>.66)y+=Math.sign(Math.sin(a))*.39*Math.exp(-(((r-.49)/.25)**2));dot(cx+x*S,cy+y*S,.5+w*1.1,.12+w*.58,b>.8?'#40362c':accent)}g.fillStyle='#29251f';g.beginPath();g.arc(cx,cy,S*.20,0,tau);g.fill();label(14,24,'LENSING-INSPIRED ART / NOT RAY TRACING');}
if(kind===5){let rows=[1,2,4,7,10],coords=[];rows.forEach((m,r)=>{let a=[];for(let i=0;i<m;i++)a.push([cx+(i-(m-1)/2)*Math.min(39,W/12),H*.14+r*H*.17]);coords.push(a)});for(let r=1;r<rows.length;r++)coords[r].forEach((p,i)=>{let j=Math.floor(i*rows[r-1]/rows[r]);let v=coords[r-1][j];line(...v,...p,.35+(Math.sin(q*4-r+i*.5)+1)*.18)});coords.forEach((row,r)=>row.forEach((p,i)=>{dot(...p,4.5, .8);label(p[0]-7,p[1]+18,r===0?'⊢':'h'+(i+1))}));label(14,24,'SCHEMATIC PROOF DEPENDENCY GRAPH');}
if(kind===6){
// ART DIRECTION: cosmic eye; generative artistic study, not observational data.
let B=Math.min(W*.285,H*.43), gx=mouse.x>=0?Math.max(-1,Math.min(1,(mouse.x-cx)/(B*1.5))):0,gy=mouse.y>=0?Math.max(-1,Math.min(1,(mouse.y-cy)/B)):0;
let ix=cx+gx*B*.13,iy=cy+gy*B*.075, blink=1-.045*(1+Math.sin(T*.8));
g.strokeStyle=accent;g.globalAlpha=.14;g.lineWidth=.65;for(let j=0;j<3;j++){g.beginPath();g.ellipse(cx,cy,B*(1.55+j*.22),B*(.76+j*.20),0,0,tau);g.stroke()}g.globalAlpha=1;
for(let i=0;i<n;i++){let [u,v,w,b,k]=P[i],x,y,a,col=i%23===0?'#b88d50':accent;
if(i<n*.34){let s=u*2-1,curve=Math.pow(Math.max(0,1-s*s),.78),side=b<.5?-1:1; x=cx+s*B*1.55;y=cy+side*B*(.56+(side<0?.10:0))*curve*blink+(v-.5)*B*.12*curve+Math.sin(s*8+T*.6)*B*.015;a=.25+w*.43;}
else if(i<n*.81){let r=.19+.41*v, ang=Math.floor(u*100)*tau/100+r*2.9+.08*Math.sin(r*27+u*60+T*.65)+T*.065; x=ix+B*r*Math.cos(ang);y=iy+B*r*Math.sin(ang);let s=(x-cx)/(B*1.55),lim=Math.pow(Math.max(0,1-s*s),.78)*B*blink;if(y<cy-.66*lim||y>cy+.56*lim)continue;a=.18+w*.49;}
else if(i<n*.94){let r=Math.sqrt(v)*B*(.17+.015*Math.sin(T*1.3)),ang=u*tau;x=ix+r*Math.cos(ang);y=iy+r*Math.sin(ang);a=.46+w*.4;col='#315367';}
else{let s=u*2-1,side=b<.5?-1:1;x=cx+s*B*1.8;y=cy+side*B*(.72*Math.pow(Math.max(0,1-s*s),.7)+.14*v)+B*.06*Math.sin(s*8+T*.4);a=.08+w*.19;}
dot(x,y,.35+w*.64,a,col);}
dot(ix+B*.16,iy-B*.17,3,.75,'#b88d50');
label(14,24,'COSMIC EYE / GENERATIVE ART');}
if(kind===7){for(let i=0;i<n;i++){let [u,v,w,b]=P[i],a=u*tau,r=v**.7,ang=a+2.3*r+q*.2,x=r*Math.cos(ang),y=r*Math.sin(ang)*.64+.16*Math.sin(4*ang+q);dot(cx+x*S,cy+y*S,.35+w*.8,.06+w*.32)}g.strokeStyle=accent;g.globalAlpha=.3;g.strokeRect(cx-S*.63,cy-S*.63,S*1.26,S*1.26);g.beginPath();g.arc(cx,cy,S*.83,0,tau);g.stroke();g.globalAlpha=1;g.font='italic '+Math.round(S*.35)+'px Georgia';g.textAlign='center';g.fillStyle=accent;g.fillText('Natura',cx,cy);g.textAlign='start';label(14,24,'STUDY IN INK / GEOMETRY & NATURE');}
if(kind===8){for(let i=0;i<3800;i++){let [u,v,w,b]=P[i],k=Math.floor(b*6),a=k*tau/6+q*.3,r=.36+.32*amount,ang=u*tau;let x=Math.cos(a)*r+Math.cos(ang)*v*.23,y=Math.sin(a)*r+Math.sin(ang)*v*.23;dot(cx+x*S,cy+y*S,.5+w*.8,.18+w*.45)}for(let k=0;k<6;k++){let a=k*tau/6+q*.3;line(cx,cy,cx+Math.cos(a)*S*.62,cy+Math.sin(a)*S*.62,.3);label(cx+Math.cos(a)*S*.79-18,cy+Math.sin(a)*S*.79,['IDEA','BUILD','TEST','TRACE','REFINE','SHIP'][k])}label(14,24,'ITERATIVE PROTOTYPING / CONCEPT');}
if(kind===9){let nodes=[];for(let k=0;k<6;k++)for(let j=0;j<5;j++)nodes.push([W*.12+k*W*.15,H*.18+j*H*.16]);for(let k=0;k<5;k++)for(let j=0;j<5;j++){let a=nodes[k*5+j],b=nodes[(k+1)*5+(j+k%2)%5];line(...a,...b,.24);let f=(T*.35+j*.22+k*.15)%1;dot(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,2.4,.9)}nodes.forEach((a,i)=>{dot(...a,4,.8);label(a[0]-9,a[1]+16,'n'+i)});label(14,24,'DISTRIBUTED FLOW / SCHEMATIC');}
if(mouse.x>=0&&!paused){trail.push([mouse.x,mouse.y]);if(trail.length>24)trail.shift()}else if(trail.length)trail.shift();for(let j=0;j<trail.length;j++){let p=trail[j];dot(p[0],p[1],1+j/trail.length*2,j/trail.length*.35,'#d1a76c')}requestAnimationFrame(draw)}requestAnimationFrame(draw);