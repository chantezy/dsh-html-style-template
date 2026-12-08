#!/usr/bin/env python3
# 原创视觉/交互动效演示（灵感来自 React Bits 的 Backgrounds / Animations / Components 分类）。
import json, pathlib, datetime
ROOT=pathlib.Path(__file__).resolve().parent.parent; OUT=ROOT/'templates-motion'
NOW=datetime.datetime.now(datetime.timezone.utc).isoformat()
def page(title,accent,bg,fg,css,body,js):
    return f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>:root{{--accent:{accent};--bg:{bg};--fg:{fg};}}*{{box-sizing:border-box}}html,body{{margin:0;height:100%;overflow:hidden;background:var(--bg);color:var(--fg);font-family:'Space Grotesk',system-ui,sans-serif}}
.stage{{position:fixed;inset:0;display:grid;place-items:center}}{css}
</style></head><body><div class="stage">{body}</div><script>{js}</script></body></html>'''
items=[]

items.append(dict(slug='motion-particle-web',name='粒子网络',tagline='粒子之间自动连线，鼠标靠近会被推开。',styles=['科技','Y2K'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.45);letter-spacing:.18em}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:600 20px 'Space Grotesk',sans-serif;letter-spacing:-.02em;color:#fff}
''',body='''<canvas id="c"></canvas><h1>PARTICLE WEB</h1><div class="cap">鼠标移动 · 粒子会被推开</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const ps=[...Array(110)].map(()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,r:Math.random()*1.8+1}));let mx=-999,my=-999;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
function f(){x.clearRect(0,0,w,h);for(const p of ps){const dx=p.x-mx,dy=p.y-my,d=Math.hypot(dx,dy);if(d<150&&d>0){p.vx+=dx/d*.22;p.vy+=dy/d*.22}p.vx*=.985;p.vy*=.985;p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;p.x=Math.max(0,Math.min(w,p.x));p.y=Math.max(0,Math.min(h,p.y))}
for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i],b=ps[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<118){x.strokeStyle=`rgba(120,200,255,${(1-d/118)*.35})`;x.lineWidth=.6;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke()}}
for(const p of ps){x.fillStyle='rgba(190,235,255,.9)';x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill()}requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-silk-wave',name='丝绸波浪',tagline='多层半透明丝带缓缓流动，像丝绸。',styles=['优雅','新浪潮'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:500 19px 'Space Grotesk',sans-serif;color:#fff;letter-spacing:-.01em}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.4);letter-spacing:.16em}
''',body='''<canvas id="c"></canvas><h1>SILK</h1><div class="cap">flowing translucent ribbons</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let t=0;
function f(){t+=.006;x.clearRect(0,0,w,h);const cols=['255,120,180','120,190,255','180,140,255','255,210,140'];for(let k=0;k<7;k++){x.beginPath();const off=k*.9;for(let i=0;i<=60;i++){const u=i/60,px=u*w,py=h*.5+Math.sin(u*6+t*2+off)*h*.16+Math.sin(u*13-t*1.4+off*2)*h*.05+k*6-18;i?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle=`rgba(${cols[k%4]},${.05+.035*k})`;x.lineWidth=22+k*6;x.stroke()}requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-plasma-blobs',name='等离子色块',tagline='模糊色块融合流动，做成氛围背景。',styles=['Y2K','孟菲斯'],scheme='dark',css='''
.blob{position:absolute;border-radius:50%;filter:blur(70px);mix-blend-mode:screen;animation:drift 14s ease-in-out infinite}
.b1{width:46vw;height:46vw;background:#ff3d81;left:8%;top:12%}
.b2{width:42vw;height:42vw;background:#2f7bff;right:8%;top:22%;animation-delay:-4s}
.b3{width:36vw;height:36vw;background:#8b5cf6;left:34%;bottom:-8%;animation-delay:-8s}
.b4{width:26vw;height:26vw;background:#00e5b0;right:26%;bottom:6%;animation-delay:-2s}
@keyframes drift{0%,100%{transform:translate(0,0) scale(1)}33%{transform:translate(8%,-6%) scale(1.12)}66%{transform:translate(-6%,7%) scale(.94)}}
h1{position:relative;z-index:2;margin:0;font:700 clamp(54px,9vw,120px)/1 'Space Grotesk',sans-serif;letter-spacing:-.06em;color:rgba(255,255,255,.92);text-shadow:0 6px 40px rgba(0,0,0,.35)}
.cap{position:absolute;z-index:2;bottom:30px;left:50%;transform:translateX(-50%);font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.55);letter-spacing:.2em}
''',body='''<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="blob b4"></div><h1>PLASMA</h1><div class="cap">blurred color fields in motion</div>''',js=''''''))

items.append(dict(slug='motion-galaxy-spiral',name='星系旋涡',tagline='星点沿螺旋轨道旋转，中心发光。',styles=['科技','装饰艺术'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.45);letter-spacing:.18em}
''',body='''<canvas id="c"></canvas><h1>GALAXY</h1><div class="cap">spiral of 900 stars</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const stars=[...Array(900)].map(()=>{const arm=Math.floor(Math.random()*3),r=Math.pow(Math.random(),.65)*Math.min(innerWidth,innerHeight)*.42,a=(arm/3)*Math.PI*2+r*.018+Math.random()*.35;return{arm,r,a,s:Math.random()*1.5+.4,c:['255,220,180','180,210,255','255,180,230'][Math.floor(Math.random()*3)]}});let t=0;
function f(){t+=.0016;x.clearRect(0,0,w,h);x.save();x.translate(w/2,h/2);for(const s of stars){const a=s.a+t*(1.2-s.r/(Math.min(w,h)*.5));const px=Math.cos(a)*s.r,py=Math.sin(a)*s.r*.55;x.fillStyle=`rgba(${s.c},${.35+Math.random()*.5})`;x.beginPath();x.arc(px,py,s.s,0,7);x.fill()}const g=x.createRadialGradient(0,0,0,0,0,110);g.addColorStop(0,'rgba(255,240,220,.85)');g.addColorStop(.25,'rgba(255,190,120,.28)');g.addColorStop(1,'rgba(255,190,120,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,110,0,7);x.fill();x.restore();requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-lightning',name='闪电弧光',tagline='随机生成分叉闪电，带辉光与余震。',styles=['科技','新粗野主义'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.42);letter-spacing:.18em}
''',body='''<canvas id="c"></canvas><h1>LIGHTNING</h1><div class="cap">click to strike</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let bolts=[];
function bolt(x1,y1,x2,y2,depth=0,out=[]){const seg=6,pts=[[x1,y1]];for(let i=1;i<seg;i++){const t=i/seg;pts.push([x1+(x2-x1)*t+(Math.random()-.5)*90*(1-depth*.25),y1+(y2-y1)*t+(Math.random()-.5)*40])}pts.push([x2,y2]);out.push(pts);if(depth<2){for(let b=0;b<2;b++){const p=pts[Math.floor(Math.random()*(pts.length-1))];bolt(p[0],p[1],p[0]+(Math.random()-.5)*220,p[1]+Math.random()*160,depth+1,out)}}return out}
function strike(){const x1=Math.random()*w,y1=-20,x2=w/2+(Math.random()-.5)*w*.5,y2=h*.72;bolts=bolt(x1,y1,x2,y2);setTimeout(()=>bolts=[],90);setTimeout(strike,900+Math.random()*1500)}
function f(){x.fillStyle='rgba(6,8,14,.18)';x.fillRect(0,0,w,h);x.save();x.shadowColor='#8ed6ff';x.shadowBlur=26;for(const b of bolts){x.beginPath();b.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.strokeStyle='rgba(190,230,255,.95)';x.lineWidth=2;x.stroke()}x.restore();requestAnimationFrame(f)}setTimeout(strike,400);f();addEventListener('click',strike);'''))

items.append(dict(slug='motion-prism-burst',name='棱镜光束',tagline='彩色光束从中心放射旋转，像棱镜。',styles=['装饰艺术','Y2K'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.4);letter-spacing:.18em}
''',body='''<canvas id="c"></canvas><h1>PRISM</h1><div class="cap">rotating spectral beams</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let t=0;
function f(){t+=.004;x.fillStyle='#05050a';x.fillRect(0,0,w,h);x.save();x.translate(w/2,h*.52);const n=26;for(let i=0;i<n;i++){const a=t+i/n*Math.PI*2;const hue=(i/n*360+t*40)%360;const g=x.createLinearGradient(0,0,Math.cos(a)*w,Math.sin(a)*w);g.addColorStop(0,`hsla(${hue},95%,70%,.5)`);g.addColorStop(1,'transparent');x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a-.02)*w,Math.sin(a-.02)*w);x.lineTo(Math.cos(a+.02)*w,Math.sin(a+.02)*w);x.closePath();x.fill()}x.restore();requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-light-beams',name='光束斜切',tagline='斜向光束缓慢扫过，适合深色页面首屏。',styles=['科技','瑞士国际主义'],scheme='dark',css='''
.beams{position:absolute;inset:-30%;background:repeating-linear-gradient(115deg,transparent 0 90px,rgba(120,190,255,.10) 90px 130px,transparent 130px 240px);animation:slide 16s linear infinite;filter:blur(2px)}
.beams.two{background:repeating-linear-gradient(115deg,transparent 0 160px,rgba(255,140,220,.08) 160px 210px,transparent 210px 360px);animation-duration:24s;animation-direction:reverse}
@keyframes slide{to{transform:translateX(360px)}}
.veil{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 0%,rgba(5,6,10,.55) 70%,#05060a 100%)}
h1{position:relative;z-index:2;margin:0;font:600 clamp(52px,8vw,104px)/1 'Space Grotesk',sans-serif;letter-spacing:-.05em;color:#fff;text-align:center}
.cap{position:absolute;z-index:2;bottom:30px;left:50%;transform:translateX(-50%);font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.45);letter-spacing:.2em}
''',body='''<div class="beams"></div><div class="beams two"></div><div class="veil"></div><h1>BEAMS</h1><div class="cap">diagonal light sweeps</div>''',js=''''''))

items.append(dict(slug='motion-dot-field',name='点阵互动',tagline='网格点阵随光标起伏，形成波纹。',styles=['瑞士国际主义','工业'],scheme='light',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:600 19px 'Space Grotesk',sans-serif;color:#111}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(0,0,0,.45);letter-spacing:.16em}
''',body='''<canvas id="c"></canvas><h1>DOT FIELD</h1><div class="cap">move your cursor across the grid</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let mx=-999,my=-999;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});let t=0;
function f(){t+=.05;x.clearRect(0,0,w,h);const gap=26;for(let y=gap;y<h;y+=gap)for(let i=gap;i<w;i+=gap){const d=Math.hypot(i-mx,y-my);const p=Math.max(0,1-d/170);const s=1.4+p*3.2+Math.sin(t+i*.02+y*.02)*.4;x.fillStyle=`rgba(20,20,20,${.16+p*.7})`;x.beginPath();x.arc(i,y,s,0,7);x.fill()}requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-click-spark',name='点击火花',tagline='点击任意位置炸开一圈彩色粒子。',styles=['Y2K','活泼'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:absolute;top:34px;left:40px;margin:0;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:absolute;bottom:32px;left:40px;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.42);letter-spacing:.16em}
''',body='''<canvas id="c"></canvas><h1>CLICK SPARK</h1><div class="cap">click anywhere</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let parts=[];
function burst(px,py){for(let i=0;i<28;i++){const a=Math.random()*7,s=Math.random()*8+2;parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,c:['#ffe66d','#ff6b6b','#4dd4ff','#c77dff'][i%4]})}}
function f(){x.fillStyle='rgba(8,8,12,.18)';x.fillRect(0,0,w,h);for(const p of parts){p.x+=p.vx;p.y+=p.vy;p.vx*=.96;p.vy*=.96;p.life-=.018;if(p.life>0){x.globalAlpha=p.life;x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,2.2*p.life+1,0,7);x.fill()}}x.globalAlpha=1;parts=parts.filter(p=>p.life>0);requestAnimationFrame(f)}addEventListener('click',e=>burst(e.clientX,e.clientY));setTimeout(()=>burst(w/2,h/2),500);f();'''))

items.append(dict(slug='motion-card-swap',name='卡片轮换',tagline='一叠卡片轮流翻到最前，适合展示条目。',styles=['孟菲斯','中世纪现代'],scheme='light',css='''
.stack{position:relative;width:min(420px,70vw);height:250px}
.card{position:absolute;inset:0;border-radius:18px;padding:24px;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,.18);transition:transform .7s cubic-bezier(.6,0,.2,1),opacity .7s;display:flex;flex-direction:column;justify-content:space-between}
.card .tag{font:500 11px 'JetBrains Mono',monospace;letter-spacing:.16em;opacity:.72;text-transform:uppercase}
.card h3{margin:0;font:600 32px/1.1 'Space Grotesk',sans-serif;letter-spacing:-.02em}
.card p{margin:0;font-size:13px;line-height:1.6;opacity:.78}
.c1{background:linear-gradient(135deg,#ff6b6b,#ff9f43)}.c2{background:linear-gradient(135deg,#4d96ff,#6bcB77)}.c3{background:linear-gradient(135deg,#8e44ad,#ff6bcb)}.c4{background:linear-gradient(135deg,#111,#444)}
.cap{position:absolute;bottom:30px;font:400 11px 'JetBrains Mono',monospace;color:#888;letter-spacing:.16em}
''',body='''<div class="stack" id="stack"><div class="card c1"><div class="tag">01 / Motion</div><h3>Card Swap</h3><p>一叠卡片轮流翻到最前，节奏平稳。</p></div><div class="card c2"><div class="tag">02 / Layout</div><h3>Stacked UI</h3><p>适合特性、评价、产品截图轮播。</p></div><div class="card c3"><div class="tag">03 / Color</div><h3>Playful</h3><p>糖果渐变与圆角的组合。</p></div><div class="card c4"><div class="tag">04 / Minimal</div><h3>Contrast</h3><p>深色卡片压住整组节奏。</p></div></div><div class="cap">auto-rotating every 2.4s</div>''',js='''const cards=[...document.querySelectorAll('.card')];let idx=0;function layout(){cards.forEach((c,k)=>{const p=(k-idx+cards.length)%cards.length;c.style.transform=`translateY(${p*14}px) scale(${1-p*.045})`;c.style.opacity=p>3?0:1;c.style.zIndex=cards.length-p})}layout();setInterval(()=>{idx=(idx+1)%cards.length;layout()},2400);'''))

items.append(dict(slug='motion-magnet-lines',name='磁力线条',tagline='线条随光标方向偏转，形成磁力场。',styles=['工业','科技'],scheme='dark',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.42);letter-spacing:.16em}
''',body='''<canvas id="c"></canvas><h1>MAGNET LINES</h1><div class="cap">cursor bends the field</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let mx=-999,my=-999;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
function f(){x.clearRect(0,0,w,h);const gap=34;for(let y=gap;y<h;y+=gap)for(let i=gap;i<w;i+=gap){const dx=mx-i,dy=my-y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx),p=Math.max(0,1-d/240);x.save();x.translate(i,y);x.rotate(a*p*.9);x.strokeStyle=`rgba(170,220,255,${.12+p*.6})`;x.lineWidth=1;x.beginPath();x.moveTo(-8,0);x.lineTo(8,0);x.stroke();x.restore()}requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-image-trail',name='图片拖尾',tagline='光标拖动彩色色块残影，像图片拖尾。',styles=['孟菲斯','Y2K'],scheme='light',css='''
canvas{position:fixed;inset:0;width:100%;height:100%}
h1{position:fixed;left:40px;top:34px;margin:0;z-index:2;font:600 19px 'Space Grotesk',sans-serif;color:#111}
.cap{position:fixed;left:40px;bottom:32px;z-index:2;font:400 11px 'JetBrains Mono',monospace;color:rgba(0,0,0,.45);letter-spacing:.16em}
''',body='''<canvas id="c"></canvas><h1>IMAGE TRAIL</h1><div class="cap">move your cursor · idle auto-orbit</div>''',js='''const c=document.getElementById('c'),x=c.getContext('2d');let w,h,dpr=Math.min(devicePixelRatio||1,2);function rs(){w=innerWidth;h=innerHeight;c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);let mx=-999,my=-999,px=0,py=0,last=0,trail=[],t=0;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});const cols=['#ff8a5c','#ffd166','#8bd3dd','#c77dff','#7bd389','#ff6b9d'];
function f(ts){t+=.01;if(mx<-500){px=w/2+Math.cos(t*1.4)*w*.28;py=h/2+Math.sin(t*2.1)*h*.22}else{px+=(mx-px)*.12;py+=(my-py)*.12}x.fillStyle='rgba(244,241,236,.16)';x.fillRect(0,0,w,h);const step=18;if(Math.hypot(px-(trail[0]?.x||0),py-(trail[0]?.y||0))>step){trail.unshift({x:px,y:py,c:cols[Math.floor(t*3)%cols.length]});if(trail.length>26)trail.pop()}trail.forEach((p,i)=>{const s=34*(1-i/30);x.save();x.translate(p.x,p.y);x.rotate(i*.18);x.globalAlpha=1-i/30;x.fillStyle=p.c;x.beginPath();x.roundRect(-s/2,-s/2,s,s,6);x.fill();x.restore()});x.globalAlpha=1;requestAnimationFrame(f)}f();'''))

items.append(dict(slug='motion-bubble-menu',name='气泡菜单',tagline='悬浮气泡菜单，悬停时排开。',styles=['活泼','孟菲斯'],scheme='dark',css='''
.bubbles{display:flex;gap:18px;align-items:flex-end}
.b{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;font:600 20px 'Space Grotesk',sans-serif;color:#0b0b0d;cursor:pointer;transition:transform .35s cubic-bezier(.3,1.6,.4,1),box-shadow .35s;box-shadow:0 10px 30px rgba(0,0,0,.3)}
.b:hover{transform:translateY(-26px) scale(1.12)}
.b:nth-child(1){background:#ffd166}.b:nth-child(2){background:#8bd3dd}.b:nth-child(3){background:#c77dff}.b:nth-child(4){background:#7bd389}.b:nth-child(5){background:#ff8a5c}
h1{position:absolute;top:34px;left:40px;margin:0;font:500 19px 'Space Grotesk',sans-serif;color:#fff}
.cap{position:absolute;bottom:32px;left:40px;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.42);letter-spacing:.16em}
''',body='''<h1>BUBBLE MENU</h1><div class="bubbles"><div class="b">✦</div><div class="b">◎</div><div class="b">✳</div><div class="b">◇</div><div class="b">↗</div></div><div class="cap">hover a bubble</div>''',js=''''''))

items.append(dict(slug='motion-folder-peek',name='文件夹展开',tagline='文件夹打开露出文件，适合资源展示。',styles=['中世纪现代','活泼'],scheme='light',css='''
.folder{position:relative;width:320px;height:210px;cursor:pointer}
.back{position:absolute;left:0;bottom:0;width:100%;height:78%;background:#ffd166;border-radius:14px 14px 18px 18px;box-shadow:0 24px 50px rgba(0,0,0,.14)}
.tab{position:absolute;left:0;top:6%;width:38%;height:18%;background:#ffd166;border-radius:12px 12px 0 0}
.paper{position:absolute;left:50%;bottom:26px;width:66%;height:78%;background:#fff;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.12);transform:translateX(-50%) rotate(0deg);transition:transform .5s cubic-bezier(.3,1.4,.4,1);padding:16px;font:500 11px 'JetBrains Mono',monospace;color:#333}
.folder:hover .paper.p1{transform:translateX(-50%) translateY(-30px) rotate(-4deg)}
.folder:hover .paper.p2{transform:translateX(-50%) translateY(-14px) rotate(5deg)}
.folder:hover .paper.p3{transform:translateX(-50%) translateY(-4px) rotate(0)}
.p3{bottom:46px;background:#f6f3eb}
h1{position:absolute;top:34px;left:40px;margin:0;font:600 19px 'Space Grotesk',sans-serif;color:#111}
.cap{position:absolute;bottom:32px;left:40px;font:400 11px 'JetBrains Mono',monospace;color:rgba(0,0,0,.45);letter-spacing:.16em}
''',body='''<h1>FOLDER</h1><div class="folder"><div class="back"></div><div class="tab"></div><div class="paper p1">specs.md</div><div class="paper p2">notes.md</div><div class="paper p3">README</div></div><div class="cap">hover the folder to peek inside</div>''',js=''''''))

for it in items:
    d=OUT/it['slug'];d.mkdir(parents=True,exist_ok=True)
    d.joinpath('index.html').write_text(page(it['name'],'#c6ff4a','#08080c' if it['scheme']=='dark' else '#f2efe9','#f4f4f2' if it['scheme']=='dark' else '#111',it['css'],it['body'],it['js']))
    meta={'slug':it['slug'],'kind':'motion','entry':'index.html','name':it['name'],'tagline':it['tagline'],'scheme':it['scheme'],
      'mood':['motion','effect','interactive'],'occasion':['hero background','section divider','interaction demo'],'tone':['modern'],'formality':'low','density':'medium',
      'best_for':'首屏氛围、背景与交互演示','avoid_for':'大段正文','styles':it['styles'],
      'inspiredBy':'https://reactbits.dev/ + https://vue-bits.dev/ (Backgrounds / Animations / Components)',
      'source':{'name':'HTML style template','url':'','license':'MIT','copyright':'原创实现（MIT）'},'addedAt':NOW}
    d.joinpath('template.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
    print(it['slug'],d.joinpath('index.html').stat().st_size)
print('generated',len(items))
