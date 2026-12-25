(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const night = el('horizon'), land = el('landscape'), entrance = el('crossing');
  const weather = el('weather').getContext('2d'), fx = el('passage').getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pi = Math.PI, turn = 2*pi;
  const clamp = v => Math.max(0,Math.min(1,v));
  function smooth(v) { v=clamp(v); return v*v*(3-2*v); }
  const sites = [
    ['collider','Accelerator · Return ↗',372,198,243,446],
    ['clock','Observatory clock',188,57,71,255],
    ['music','Lake nocturne',110,192,48,440],
    ['papers','Paper search',477,228,193,548],
    ['cat','Quantum cat',432,320,150,636],
    ['journal','Research notes',596,357,285,674],
    ['tools','Photon calculator',664,333,347,649]
  ];
  const places=el('places');
  for(const [key,title] of sites){
    const item=document.createElement(key==='journal'?'a':'button');
    if(key==='journal')item.href='blog/';
    else if(key!=='collider')item.dataset.open=key;
    item.id=key==='collider'?key:'place-'+key;
    item.className='spot';
    item.setAttribute('aria-label',title);
    item.appendChild(document.createElement('span')).textContent=title;
    places.append(item);
  }
  night.addEventListener('click',e=>{
    const btn=e.target.closest('[data-open]');
    if(btn)window.instruments.open(btn.dataset.open);
  });

  let portrait,w,h,scale,ox,oy,vw,vh,ring,moon,beacon;
  let phase='day',start=0,nowTime=0,elapsed=0,previous=0,still=paused;
  let center,grains=[],groups=[],hold=0,savedScroll=0,raf;
  const pointer={x:0,y:0,active:false};

  const initialTitle=document.title;
  function surface(ctx,width,height){
    const d=Math.min(devicePixelRatio||1,2,2400/Math.max(width,height));
    ctx.canvas.width=Math.round(width*d);
    ctx.canvas.height=Math.round(height*d);
  }
  function layout(){
    vw=innerWidth;vh=innerHeight;
    portrait=vw/vh<.96;
    w=portrait?450:800;h=portrait?800:450;
    scale=portrait?Math.min(Math.max(vw/w,vh/h),vw/390,vh/667)
                  :Math.min(Math.max(vw/w,vh/h),vw/648,vh/366);
    ox=(vw-w*scale)/2;oy=(vh-h*scale)/2;
    night.classList.toggle('upright',portrait);
    land.classList.toggle('letterbox',oy>1);
    land.classList.toggle('pillarbox',ox>1);
    if(portrait&&oy<0)oy=Math.max(oy*1.25,vh-736*scale);
    if(!portrait&&oy<0)oy=Math.max(oy,-21*scale);
    if(portrait&&ox<0)ox=Math.max(ox,-21*scale);
    land.style.setProperty('--lake',portrait?'url("portrait.webp")':'url("lake.webp")');
    Object.assign(land.style,{width:w*scale+'px',height:h*scale+'px',left:ox+'px',top:oy+'px',margin:'0'});
    const xy=i=>sites[i].slice(portrait?4:2,portrait?6:4);
    ring=xy(0);moon=xy(1);beacon=xy(2);
    Array.from(places.children).forEach((b,i)=>{
      const [x,y]=xy(i);
      b.style.left=x/w*100+'%';b.style.top=y/h*100+'%';
    });
    land.style.setProperty('--moon',moon[0]/w*100+'% '+moon[1]/h*100+'%');
    surface(weather,w*scale,h*scale);
    weather.setTransform(weather.canvas.width/w,0,0,weather.canvas.height/h,0,0);
    surface(fx,vw,vh);
    fx.setTransform(fx.canvas.width/vw,0,0,fx.canvas.height/vh,0,0);
    if(phase==='night')paint();
  }
  function detector(){return [ox+ring[0]*scale,oy+ring[1]*scale]}
  function glow(ctx,x,y,r,rgb,intensity){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,'rgba('+rgb+','+clamp(intensity)+')');
    gradient.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function dot(ctx,x,y,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,turn);ctx.fill();
  }
  function line(ctx,x,y,a,b,width,color){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  // Cubic guides in the landscape artwork's native pixels, from tie to tip.
  // Each cross-section rolls in depth as the wind travels along the curl.
  const locks = [
    [108,87, 137,136, 197,81, 185,121,  3.1,.4],
    [110,99, 145,146, 213,100, 204,153,  2.6,1.2],
    [109,92, 104,146, 199,110, 180,173,  8.2,2.1],
    [92,113, 124,164, 193,134, 192,174, 5.6,3.4],
    [81,113, 85,163, 182,143, 161,192,  6.4,4.5],
    [95,135, 105,180, 159,158, 145,191, 3,5.1]
  ];
  function hair(ctx,time){
    if(still&&elapsed===0)return;
    ctx.save();
    ctx.scale(w/(portrait?941:1672),h/(portrait?1672:941));
    if(portrait){ctx.translate(655,1020);ctx.scale(.77,.79)}
    else ctx.translate(1280,310);
    const wind=time*1.8;
    for(const [ax,ay,bx,by,cx,cy,dx,dy,width,phase] of locks){
      ctx.globalAlpha=.52+.12*Math.cos(phase+.45*Math.sin(wind));
      let x=ax,y=ay,z=0;
      const edges=[[],[],[],[]];
      for(let j=1;j<=24;j++){
        const u=j/24,v=1-u;
        const lag=wind-2.7*u+.25*phase;
        const bend=Math.sin(lag)+.45*Math.sin(lag*1.72+phase);
        const depth=u*u*12*Math.cos(lag+phase);
        const perspective=330/(330-depth);
        const px=ax+perspective*(v*v*v*ax+3*v*v*u*bx+3*v*u*u*cx+u*u*u*dx-ax+u*u*(6*bend+3));
        const py=ay+perspective*(v*v*v*ay+3*v*v*u*by+3*v*u*u*cy+u*u*u*dy-ay+u*u*9*Math.sin(lag+.8+phase*.18));
        const roll=.55*Math.sin(phase+5*u+.4*bend);
        const r=width*Math.sin(pi*u)**1.07*perspective*Math.cos(roll);
        const size=Math.hypot(px-x,py-y,depth-z)||1;
        const nx=(py-y)/size,ny=(x-px)/size;
        const highlight=.48+.35*roll;
        for(const [k,f] of [-1,highlight-.12,highlight,1].entries())
          edges[k].push([px+r*f*nx,py+r*f*ny]);
        x=px;y=py;z=depth;
      }
      // Warm rim light falls off towards the shoulder.
      for(const [i,lo,hi] of [[0,0,3],[1,1,3],[2,1,2]]){
        const shade=ctx.createLinearGradient(ax,ay,x,y);
        shade.addColorStop(0,'#341b1000');
        shade.addColorStop(.48,['#361b14cc','#8c4926a8','#d2844780'][i]);
        shade.addColorStop(.85,['#6e371ccc','#b96b3590','#ffcd8375'][i]);
        shade.addColorStop(1,'#ffcd8355');
        ctx.beginPath();ctx.moveTo(ax,ay);
        for(const pt of edges[hi])ctx.lineTo(...pt);
        for(let j=edges[lo].length-1;j>=0;j--)ctx.lineTo(...edges[lo][j]);
        ctx.closePath();ctx.fillStyle=shade;ctx.fill();
      }
    }
    ctx.restore();
  }
  function paint(){
    const ctx=weather,s=elapsed;
    ctx.clearRect(0,0,w,h);
    const horizon=portrait?463:220;
    ctx.globalCompositeOperation='lighter';
    // Star field, slowly drifting dust in the arms of the galaxy.
    for(let i=1;i<=280;i++){
      const brightness=.32+.3*Math.sin(i+s*(.6+rnd(i)*1.6));
      dot(ctx,rnd(i+80)*w,rnd(i*13)*(portrait?380:126),.24+.5*rnd(i+800),'rgba(178,216,255,'+brightness+')');
    }
    const [gx,gy]=portrait?[219,316]:[388,70];
    for(let i=0;i<360;i++){
      const r=rnd(i+500)*102,a=i%2*pi+.047*r+.018*s+rnd(i+9)*.55;
      dot(ctx,gx+Math.cos(a)*r,gy+.31*Math.sin(a)*r+.18*Math.cos(a)*r,.38,'#afa6e34d');
    }
    const u=(s+20)%24;
    if(u<1.3){
      const x=w*.66-u*122,y=26+u*60;
      ctx.globalAlpha=Math.sin(pi*u/1.3);
      for(let j=0;j<26;j++)line(ctx,x+j*2,y-j,x+j*2+2,y-j-1,.75,'rgba(219,238,255,'+(1-j/26)+')');
      glow(ctx,x,y,4,'170,222,255',.9);ctx.globalAlpha=1;
    }
    const lakeX=portrait?109:195;
    for(let i=1;i<190;i++){
      const depth=rnd(i*17), y=horizon+depth*(portrait?66:73);
      const x=lakeX+(rnd(i+40)-.5)*(48+depth*40)+Math.sin(s*.8+i)*4;
      const amp=.5+.5*Math.sin(s*(1.4+depth)+i);
      line(ctx,x,y,x+amp*(3+depth*10),y,.55,'rgba(168,219,255,'+amp*.55+')');
    }
    const [lx,ly]=beacon;
    const sweep=Math.cos(s*.53), end=lx+110*sweep;
    const beam=ctx.createLinearGradient(lx,ly,end,ly-6);
    beam.addColorStop(0,'#ffc47661');beam.addColorStop(1,'#ffd59200');
    ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(end,ly-14);ctx.lineTo(end,ly+1);ctx.fill();
    glow(ctx,lx,ly,9,'255,183,80',.6+.35*sweep);
    const [cx,cy]=ring,rx=portrait?90:108,ry=portrait?5:6;
    const q=phase==='burst'?clamp(nowTime/impact):0;
    const theta=phase==='burst'?s*.66+(q*q)*turn*2.5:s*.66;
    for(const sign of [-1,1]){
      for(let i=0;i<44;i++){
        const a=theta-i*.012;
        const x=cx+sign*Math.cos(a)*rx*(1-smooth((q-.89)*10)), y=cy+Math.sin(a)*ry*(1-smooth((q-.89)*10));
        dot(ctx,x,y,.95+q,'rgba(103,232,255,'+(.75-i/60)+')');
        if(!i)glow(ctx,x,y,6+q*10,'83,209,255',.8);
      }
    }
    if(q)glow(ctx,cx,cy,8+q*q*73,'72,195,255',q*q);
    for(let i=1;i<=48;i++){
      const x=rnd(11*i)*w+12*Math.sin(.45*s+i),y=h*(.73+.25*rnd(i*3))+16*Math.sin(.61*s+i*7);
      const a=.5+.48*Math.sin(1.1*s+i*27);
      glow(ctx,x,y,6,'210,246,96',a*.45);dot(ctx,x,y,.5+a*.48,'rgba(240,255,145,'+a+')');
    }
    if(pointer.active&&!still){
      glow(ctx,pointer.x,pointer.y,11,'210,245,110',.5);
      dot(ctx,pointer.x,pointer.y,1.4,'#fffea2');
    }
    ctx.globalCompositeOperation='source-over';
    hair(ctx,s);
    // Wind lifts the loose coat hem below the seated observer's hip.
    const [hx,hy]=portrait?[273,603]:[544,301];
    const wind=Math.sin(s*1.9)+.42*Math.sin(s*4.4);
    ctx.beginPath();ctx.moveTo(hx,hy);
    ctx.quadraticCurveTo(hx-6,hy+11,hx-14+wind*2,hy+18+wind*2);
    ctx.lineTo(hx+4,hy+25+wind*1.6);ctx.quadraticCurveTo(hx+6,hy+12,hx+11,hy-5);
    const coat=ctx.createLinearGradient(hx-12,hy,hx+7,hy+7);
    coat.addColorStop(0,'#eee1c6');coat.addColorStop(.5,'#b2adc0');coat.addColorStop(1,'#88859e00');
    ctx.fillStyle=coat;ctx.fill();
  }
  // Reuse each drawing routine to sample its live particle positions once.
  function sample(){
    grains=[];groups=[];
    const rect=c.getBoundingClientRect(), unit=rect.width/W;
    center=[rect.left+blackX*unit,rect.top+blackY*rect.height/H];
    g.save();g.globalAlpha=0;
    try{
      nodes.forEach((node,i)=>{
        const [x,y]=anchor(i),cx=x*unit+rect.left,cy=(y-8)*unit+rect.top;
        groups.push([cx,cy]);
        let j=0;
        collectGrains=(a,b,r,col,opacity)=>{
          if(j++%3)return;
          grains.push({x:a*unit+rect.left,y:b*unit+rect.top,i,
            size:Math.max(.64,r*unit*1.24),color:'rgb('+col.join(',')+')',
            alpha:Math.min(.95,opacity*1.45),seed:rnd(grains.length+5)});
        };
        cloud(i,x,y-8,cloudSize*(hover===i?1.16:1),hover===i);
      });
    }finally{collectGrains=null;g.restore()}
  }
  function eclipse(sec){
    const [x,y]=center;
    const reach=Math.hypot(Math.max(x,vw-x),Math.max(y,vh-y));
    const radius=blackR*sceneScale+reach*Math.pow(clamp(sec/2.65),2.65);
    night.style.clipPath='circle('+radius+'px at '+x+'px '+y+'px)';
    c.style.opacity=1-smooth(sec/.33);
    const layer=smooth((sec-1.28)/2);
    el('skyline').style.opacity=layer;
    const hills=smooth((sec-1.75)/1.62), meadow=smooth((sec-2.34)/1.65);
    const shore=el('farshore'),near=el('nearshore');
    shore.style.opacity=hills;
    near.style.opacity=meadow;
    // The reveal travels inwards from the sides, never drawing a figure twice.
    const band=portrait?'38%,black 43% 60%':'24%,black 34% 48%';
    const closing=65-90*hills;
    shore.style.maskImage='linear-gradient(transparent '+band+',transparent 78%),'+
      'radial-gradient(ellipse 70% 100%,transparent '+closing+'%,black '+(closing+25)+'%)';
    shore.style.maskComposite='intersect';
    near.style.maskImage='linear-gradient(transparent '+(100-meadow*(portrait?50:61))+'%,black '+(110-meadow*(portrait?50:62))+'%)';
    el('moonlight').style.opacity=smooth((sec-2.7)/2.4);
    weather.canvas.style.opacity=meadow;
    const labels=smooth((sec-.17)/1.55);
    home.style.opacity=1-labels;
    nodes.forEach((n,i)=>{
      const [a,b]=groups[i];
      n.style.translate=(x-a)*labels/sceneScale+'px '+(y-b)*labels/sceneScale+'px';
      n.style.scale=1-labels;
    });
    const title=home.querySelector('.center');
    title.style.translate=(x-vw/2)*labels/sceneScale+'px '+(y-vh/2)*labels/sceneScale+'px';
    title.style.scale=1-labels*.94;
    if(sec>2.75)return;
    // The origin is sampled before entry and never follows the orbit or cursor.
    for(const p of grains){
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
      const f=smooth((sec-.55*d/reach-.19*p.seed)/(1.04+.6*d/reach));
      const r=d*(1-f),angle=Math.atan2(dy,dx)+f*f*(2+p.seed*.65);
      if(r<radius)continue;
      fx.globalAlpha=p.alpha*smooth(sec/.32);
      fx.fillStyle=p.color;
      fx.fillRect(x+r*Math.cos(angle),y+r*Math.sin(angle),p.size*1.5,p.size*1.5);
    }
    fx.globalAlpha=1;
    // The rim emits light, while the shadow stays dark.
    const rim=fx.createRadialGradient(x,y,radius,x,y,radius+36);
    rim.addColorStop(0,'#ff994b96');rim.addColorStop(1,'#ff932600');
    fx.fillStyle=rim;fx.beginPath();fx.arc(x,y,radius+36,0,turn);
    fx.arc(x,y,radius,0,turn,true);fx.fill('evenodd');
    fx.save();fx.translate(x,y);
    fx.shadowColor='#ff832d';fx.shadowBlur=14;
    for(let i=0;i<3;i++){
      fx.beginPath();fx.arc(0,0,radius+i*3,0,turn);fx.lineWidth=i===0?2.4:.8;
      fx.strokeStyle=['#fff2c2','#ffac43','#df5224'][i];fx.stroke();
    }
    fx.shadowBlur=0;
    for(let i=0;i<380;i++){
      const r=radius+1+Math.pow(rnd(i+10),3)*26,a=turn*rnd(i)+sec*(1+rnd(i+22))*3;
      fx.beginPath();fx.arc(0,0,r,a,a+.016);fx.strokeStyle='rgba(255,157,54,'+rnd(i+9)+')';fx.stroke();
    }
    fx.restore();
  }
  // A reusable turbulent shell. Sample noise in Cartesian coordinates so
  // the expanding filaments have no polar seam at the edge of the field.
  let plasma;
  function makePlasma(){
    const size=768, layer=document.createElement('canvas');
    layer.width=layer.height=size;
    const ctx=layer.getContext('2d'), img=ctx.createImageData(size,size);
    const noise=new Float32Array(size*size);
    for(let step=128;step>=2;step/=2){
      const n=size/step+1,grid=Float32Array.from({length:n*n},(_,i)=>rnd(i+step*191)-.5);
      const weight=Math.pow(step/128,.38);
      for(let j=0;j<size;j++){
        const v=smooth(j%step/step),row=Math.floor(j/step)*n;
        for(let i=0;i<size;i++){
          const u=smooth(i%step/step),k=row+Math.floor(i/step);
          const a=grid[k]+u*(grid[k+1]-grid[k]);
          const b=grid[k+n]+u*(grid[k+n+1]-grid[k+n]);
          noise[j*size+i]+=(a+(b-a)*v)*weight;
        }
      }
    }
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const k=j*size+i,dx=i*2/size-1,dy=j*2/size-1;
      const d=Math.sqrt(dx*dx+dy*dy),v=noise[k];
      const r=d*(1+.17*v),edge=Math.abs(r-.78);
      const crest=Math.exp(-edge*26),cloud=Math.exp(-edge*6);
      const folds=Math.pow(.5+.5*Math.sin(47*r+v*7),3);
      const hot=crest+cloud*(.22+folds*.72);
      const gas=(1-smooth(d))*Math.abs(v+.1);
      const a=(1-smooth((d-.82)/.18))*smooth((.91-r)/.12);
      img.data.set([25+430*hot+130*gas,16+210*hot+115*gas,
        32+75*hot+280*gas,255*a],4*k);
    }
    ctx.putImageData(img,0,0);
    return layer;
  }

  const impact=1.35;
  function expansion(sec){
    const [x,y]=detector(),age=sec-impact;
    const far=Math.hypot(Math.max(x,vw-x),Math.max(y,vh-y));
    const unit=Math.min(vw,vh);
    fx.save();
    fx.translate(x,y);
    if(age<0){
      const q=sec/impact,pinch=smooth((q-.72)/.28);
      fx.fillStyle='rgba(1,5,17,'+(.76*q*q)+')';
      fx.fillRect(-x,-y,vw,vh);
      const width=(portrait?90:108)*scale;
      fx.globalCompositeOperation='lighter';
      for(const sign of [-1,1]){
        const head=sign*width*(1-pinch);
        line(fx,head,0,sign*width,0,1+q*2,'#69dfff');
        glow(fx,head,0,unit*.032,'92,222,255',q);
        dot(fx,head,0,q*3,'#dcffff');
      }
      glow(fx,0,0,unit*(.025+.14*q)*(1-.9*pinch),'100,202,255',q);
      dot(fx,0,0,2+q*3,'#fff');
      fx.restore();
      return;
    }

    // Fast initial expansion, then a slower cooling front. Each ray keeps
    // the same direction and speed rank for the entire flight.
    const u=age/1.52;
    const reach=far*(1-Math.exp(-2.65*u)+.55*u);
    const cool=smooth((age-1.15)/.96);
    const form=smooth((age-1.56)/1.55);
    const flash=Math.exp(-age*4.3);
    if(age<2.14){
      const r=reach*1.34;
      fx.drawImage(plasma,-r,-r,2*r,2*r);
      fx.globalCompositeOperation='lighter';
      fx.save();
      fx.rotate(-.4*age);
      const fade=1-smooth((age-.36)/1.37);
      fx.globalAlpha=.7*fade;
      fx.drawImage(plasma,-r*.79,-r*.79,r*1.58,r*1.58);
      fx.restore();
      fx.globalAlpha=.15+.85*fade;
      const rim=fx.createRadialGradient(0,0,0,0,0,Math.max(1,reach*1.21));
      rim.addColorStop(0,'#fffce5');rim.addColorStop(.12,'#ffb457ca');
      rim.addColorStop(.46,'#bf42252a');rim.addColorStop(.82,'#ba632015');
      rim.addColorStop(.87,'#ffcb7166');rim.addColorStop(.89,'#ffebcfbd');
      rim.addColorStop(.90,'#ffbc5450');rim.addColorStop(1,'#ff904000');
      fx.fillStyle=rim;fx.fillRect(-x,-y,vw,vh);
      for(let i=1;i<=480;i++){
        const a=rnd(i)*turn,dx=Math.cos(a),dy=Math.sin(a);
        const end=reach*(.28+1.47*rnd(i+732));
        const tail=end*(.08+.84*rnd(i+840));
        const intensity=(.17+.83*rnd(i+950))*(1-cool);
        fx.globalAlpha=intensity*(.24+.76*fade);
        line(fx,dx*tail,dy*tail,dx*end,dy*end,
          (.4+1.7*rnd(i+700))*unit/800,i%4?'#ffb66799':'#92d9ff91');
        if(i%3===0)dot(fx,dx*end,dy*end,1.25,'#fff9cf');
      }
      // Explicit Big Bang signature: a white-hot point, a hard shock front,
      // and nested rings that outrun the particle shell before it cools.
      fx.globalCompositeOperation='lighter';
      const shock=Math.min(1, age/.72);
      const shockEase=1-Math.pow(1-shock,3);
      for(let ring=0;ring<4;ring++){
        const rr=Math.max(2, reach*(.18+ring*.19)*shockEase);
        fx.beginPath();
        fx.arc(0,0,rr,0,turn);
        fx.lineWidth=(3.6-ring*.62)*unit/800;
        fx.strokeStyle=ring===0?'rgba(255,255,235,.98)':ring===1?'rgba(255,201,105,.78)':ring===2?'rgba(255,124,53,.52)':'rgba(143,220,255,.42)';
        fx.shadowColor=ring<2?'#ffd17b':'#7ddcff';
        fx.shadowBlur=(18-ring*3)*unit/800;
        fx.stroke();
      }
      fx.shadowBlur=0;
      const core=unit*(.018+flash*.16);
      glow(fx,0,0,core*3,'255,246,210',1);
      fx.fillStyle='rgba(255,255,245,'+Math.min(1,flash*1.7)+')';
      fx.beginPath();fx.arc(0,0,core,0,turn);fx.fill();
      fx.globalCompositeOperation='source-over';
      fx.globalAlpha=fade;
      glow(fx,0,0,unit*(.12+flash*.63),'255,225,175',1);
      fx.save();fx.scale(1,.065);
      glow(fx,0,0,far*(.36+flash),'255,246,196',1);
      fx.restore();
      fx.globalAlpha=1;
      fx.globalCompositeOperation='source-over';
    }
    fx.globalAlpha=cool;
    fx.fillStyle='#f8f7f2';fx.fillRect(-x,-y,vw,vh);
    if(age<.85)fx.globalCompositeOperation='lighter';
    for(const p of grains){
      const a=p.seed*turn, d=rnd(p.x+p.y), b=d*reach;
      const f=smooth((form-p.seed*.22)/.78);
      const px=Math.cos(a)*b,py=Math.sin(a)*b;
      fx.globalAlpha=p.alpha;
      fx.fillStyle=cool>.5?p.color:(d>.65?'#fff3b6':'#cef4ff');
      const size=p.size*(2.3-.75*f);
      fx.fillRect(px+(p.x-x-px)*f,py+(p.y-y-py)*f,size,size);
    }
    fx.restore();
    if(age>2.18){
      night.style.opacity=0;
      document.body.classList.remove('night');
      home.style.opacity=smooth((age-2.45)/.94);
      fx.canvas.style.opacity=1-smooth((age-2.85)/.6);
    }
  }
  function finish(toNight){
    cancelAnimationFrame(dayFrame);
    cancelAnimationFrame(raf);
    phase=toNight?'night':'day';
    document.body.classList.toggle('night',toNight);
    document.body.classList.toggle('beyond',toNight);
    document.body.classList.remove('travelling');
    el('skip').hidden=fx.canvas.hidden=true;
    home.inert=toNight;night.inert=!toNight;night.hidden=!toNight;
    for(const item of [night,land,home,c,fx.canvas,weather.canvas,el('skyline'),el('farshore'),el('nearshore'),el('moonlight')]){
      item.style.opacity='';item.style.transform='';item.style.clipPath='';item.style.maskImage='';item.style.maskComposite='';
    }
    [...nodes,home.querySelector('.center')].forEach(n=>{n.style.translate='';n.style.scale=''});
    document.title=toNight?'Beyond the Horizon — Junkai Wang':initialTitle;
    grains=[];groups=[];previous=0;
    if(toNight){
      el('guide').focus({preventScroll:true});
      tick(performance.now());
    }else{
      leaveField();resize();scrollTo(0,savedScroll);
      entrance.focus({preventScroll:true});
      dayFrame=requestAnimationFrame(frame);
    }
  }
  const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  function updateClock(){
    el('nightTime').textContent=clock.format(new Date());
    el('sound').textContent=window.instruments?.playing?'♫　Playing':'♫　Sound';
  }
  function tick(now){
    if(phase==='day')return;
    if(!still&&previous)elapsed+=Math.min(.065,(now-previous)/1000);
    previous=now;
    nowTime=Math.max(0,now-start)/1000;
    if(phase!=='night'){
      fx.clearRect(0,0,vw,vh);
      if(phase==='in')eclipse(nowTime);else expansion(nowTime);
      if(nowTime>=(phase==='in'?5.1:4.8)){finish(phase==='in');return}
    }
    paint();
    if(!still||phase!=='night')raf=requestAnimationFrame(tick);
  }
  function refreshDay(){
    // Redraw the destination once after a night-time orientation change.
    g.clearRect(0,0,W,H);
    nodes.forEach((node,i)=>{
      const [x,y]=anchor(i);
      node.style.left=x+'px';node.style.top=(y+(W<=700?11:16))+'px';
      cloud(i,x,y-8,cloudSize,false);
    });
  }
  function travel(toNight,instant=false){
    if(toNight===(phase==='night'||phase==='in'))return;
    if(phase==='in'||phase==='burst'){finish(toNight);return}
    cancelAnimationFrame(dayFrame);
    cancelAnimationFrame(raf);
    if(toNight){
      savedScroll=scrollY;
      if(el('contact').matches(':popover-open'))el('contact').hidePopover();
      still=paused||reduced.matches;
      el('still').textContent=still?'Play':'Pause';
      updateClock();
      if(!plasma&&!still){
        const prepare=()=>{if(phase!=='day')plasma??=makePlasma()};
        if(window.requestIdleCallback)requestIdleCallback(prepare,{timeout:900});
        else setTimeout(prepare,150);
      }
    }else window.dispatchEvent(new Event('horizonleave'));
    layout();
    if(!instant)sample();
    leaveField();
    if(!toNight)refreshDay();
    captured=false;nodes[4].style.cursor='';document.body.style.cursor='';
    document.body.classList.remove('blackhole-capture');
    document.body.classList.add('beyond','travelling');
    home.inert=night.inert=true;night.hidden=false;
    if(!toNight && !still && !reduced.matches)plasma??=makePlasma();
    phase=toNight?'in':'burst';start=performance.now();
    if(!toNight)el('farshore').style.maskImage='none';
    if(instant||reduced.matches||still){finish(toNight);return}
    el('skip').hidden=fx.canvas.hidden=false;
    el('skip').focus({preventScroll:true});
    tick(start);
  }
  function cross(){
    if(phase!=='day')return;
    history.pushState({lake:true},'','#horizon');
    travel(true);
  }
  function back(){
    if(phase!=='night')return;
    if(history.state?.lake){history.back();return}
    history.replaceState(null,'',location.pathname+location.search);
    travel(false);
  }
  window.returnUniverse=back;
  el('dawn').onclick=el('collider').onclick=back;
  el('skip').onclick=()=>finish(phase==='in');
  entrance.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();cross()}};
  const hole=nodes[4];
  hole.title='Click for Quantum Gravity · Hold to enter Beyond the Horizon';
  hole.style.touchAction='manipulation';
  hole.addEventListener('contextmenu',e=>e.preventDefault());
  hole.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    hold=setTimeout(cross,1400);
  });
  for(const event of ['pointercancel','pointerup','pointerleave'])hole.addEventListener(event,()=>clearTimeout(hold));
  hole.addEventListener('click',e=>{if(phase!=='day')e.stopImmediatePropagation()},true);
  el('still').onclick=()=>{
    still=!still;el('still').textContent=still?'Play':'Pause';
    if(!still){previous=0;cancelAnimationFrame(raf);raf=requestAnimationFrame(tick)}
  };
  night.addEventListener('pointermove',e=>{
    pointer.active=e.pointerType!=='touch';pointer.x=(e.clientX-ox)/scale;pointer.y=(e.clientY-oy)/scale;
  });
  night.addEventListener('pointerleave',()=>pointer.active=false);
  addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&(phase==='in'||phase==='burst'))el('skip').click();
  });
  addEventListener('resize',()=>{if(phase!=='day'){layout();if(phase==='in'||phase==='burst')finish(phase==='in')}});
  addEventListener('hashchange',()=>travel(location.hash==='#horizon'));
  setInterval(()=>{if(phase==='night')updateClock()},1000);
  if(location.hash==='#horizon')travel(true,true);
})();
