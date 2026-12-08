#!/usr/bin/env python3
# 生成一批原创文字动效演示（灵感来自 React Bits / Vue Bits 的文字动效分类，代码为原创实现）。
import json, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'templates-motion'
NOW = datetime.datetime.now(datetime.timezone.utc).isoformat()

def html(title, accent, bg, fg, css, body, js):
    return f'''<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{{--accent:{accent};--bg:{bg};--fg:{fg};}}
*{{box-sizing:border-box}}html,body{{margin:0;height:100%;overflow:hidden}}
body{{background:var(--bg);color:var(--fg);font-family:'Space Grotesk',system-ui,sans-serif;display:grid;place-items:center}}
.stage{{width:100%;height:100%;display:grid;place-items:center;position:relative;padding:40px}}
.kicker{{font:500 11px/1.2 'JetBrains Mono',monospace;letter-spacing:.28em;text-transform:uppercase;opacity:.55}}
{css}
</style></head><body><div class="stage">{body}</div><script>{js}</script></body></html>'''

items = []

# 1 tech text
items.append(dict(slug='motion-tech-text', name='科技字体', tagline='悬停时字母从虚线矢量变成实心字重。', styles=['Y2K','瑞士国际主义'], scheme='dark',
css='''
.ttech{text-align:center;user-select:none}
.ttech .kicker{margin-bottom:26px}
.ttech h1{margin:0;font:700 clamp(54px,8vw,108px)/0.95 'Space Grotesk',sans-serif;letter-spacing:-.06em;display:flex;gap:2px;justify-content:center}
.ttech h1 span{color:transparent;-webkit-text-stroke:1.4px rgba(255,255,255,.5);transition:color .18s, -webkit-text-stroke-color .18s, transform .18s;position:relative}
.ttech h1 span.on{color:#fff;-webkit-text-stroke-color:transparent;transform:translateY(-6px)}
.ttech .sub{margin-top:28px;font:400 13px/1.6 'JetBrains Mono',monospace;color:rgba(255,255,255,.45)}
.ttech .hint{position:absolute;bottom:28px;left:40px;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.35)}
''',
body='''<div class="ttech"><div class="kicker">React Bits / Vue Bits · Tech Text</div><h1 id="word"></h1><div class="sub">move your cursor across the wordmark</div></div><div class="hint">TECH / TEXT — 01</div>''',
js='''const word=document.getElementById('word');const text='TECH TEXT'.split('');
word.innerHTML=text.map(c=>`<span>${c===' '?'&nbsp;':c}</span>`).join('');
const spans=[...word.children];let mx=-999,my=-999;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
function tick(t){spans.forEach(s=>{const r=s.getBoundingClientRect();const d=Math.hypot(mx-(r.left+r.width/2),my-(r.top+r.height/2));s.classList.toggle('on',d<130)});
if(mx<-500){const i=Math.floor(t/260)%(spans.length+4);spans.forEach((s,k)=>s.classList.toggle('on',k===i-2||k===i-1))}requestAnimationFrame(tick)}requestAnimationFrame(tick);'''))

# 2 decrypted text
items.append(dict(slug='motion-decrypted-text', name='解码文字', tagline='随机字符逐字解密，像信号被还原。', styles=['Y2K','构成主义'], scheme='dark',
css='''
.dec{text-align:center}
.dec .kicker{color:#7ef2b0;margin-bottom:30px}
.dec h1{margin:0;font:500 clamp(40px,6vw,78px)/1.05 'JetBrains Mono',monospace;letter-spacing:-.01em;color:#d7ffe9}
.dec h1 span{color:#2a4d3b}
.dec h1 span.ok{color:#d7ffe9}
.dec .meta{margin-top:26px;font:400 12px 'JetBrains Mono',monospace;color:rgba(126,242,176,.45)}
''',
body='''<div class="dec"><div class="kicker">DECRYPTED SIGNAL</div><h1 id="line"></h1><div class="meta">AES-256 · HANDSHAKE COMPLETE</div></div>''',
js='''const line=document.getElementById('line');const target='OPEN DESIGN';const chars='!<>-_\\\\/[]{}=+*^?#0123456789ABCDEF';
let spans=[];function build(){line.innerHTML='';spans=[...target].map(c=>{const s=document.createElement('span');s.textContent=c===' '?'&nbsp;':'#';line.appendChild(s);return s})}
function run(){build();let i=0;const timer=setInterval(()=>{for(let j=0;j<spans.length;j++){if(j<i){spans[j].classList.add('ok')}else if(spans[j].textContent!=='&nbsp;'){spans[j].textContent=chars[Math.floor(Math.random()*chars.length)]}}
i+=0.6;if(i>spans.length+2){clearInterval(timer);setTimeout(run,1800)}},45)}run();'''))

# 3 split text
items.append(dict(slug='motion-split-text', name='分段文字', tagline='逐字 3D 翻转进入，适合大标题开场。', styles=['瑞士国际主义','构成主义'], scheme='light',
css='''
.split{text-align:center;perspective:900px}
.split .kicker{margin-bottom:30px}
.split h1{margin:0;font:700 clamp(56px,9vw,120px)/0.9 'Space Grotesk',sans-serif;letter-spacing:-.06em;display:flex;flex-wrap:wrap;justify-content:center;gap:0 2px}
.split h1 span{display:inline-block;transform-origin:50% 100%;animation:splitIn 1.1s cubic-bezier(.2,.8,.2,1) both}
.split p{margin-top:28px;color:#666;font-size:14px;letter-spacing:.04em}
@keyframes splitIn{0%{opacity:0;transform:rotateX(-95deg) translateY(30px)}60%{opacity:1}100%{opacity:1;transform:none}}
''',
body='''<div class="split"><div class="kicker">SPLIT / TEXT</div><h1 id="word"></h1><p>click anywhere to replay the split</p></div>''',
js='''const word=document.getElementById('word');const target='MOTION TYPE';function run(){word.innerHTML='';[...target].forEach((c,i)=>{const s=document.createElement('span');s.innerHTML=c===' '?'&nbsp;':c;s.style.animationDelay=(i*55)+'ms';word.appendChild(s)})}run();addEventListener('click',run);'''))

# 4 blur text
items.append(dict(slug='motion-blur-text', name='模糊聚焦', tagline='文字从失焦到清晰，逐词浮现。', styles=['新浪潮','瑞士国际主义'], scheme='light',
css='''
.blur{max-width:820px;text-align:center}
.blur .kicker{margin-bottom:26px}
.blur h2{margin:0;font:500 clamp(30px,4.4vw,54px)/1.18 'Space Grotesk',sans-serif;letter-spacing:-.03em}
.blur h2 span{display:inline-block;opacity:0;filter:blur(14px);transform:translateY(10px);animation:blurIn .9s cubic-bezier(.2,.7,.2,1) both}
@keyframes blurIn{to{opacity:1;filter:blur(0);transform:none}}
''',
body='''<div class="blur"><div class="kicker">BLUR TEXT</div><h2 id="line"></h2></div>''',
js='''const line=document.getElementById('line');const words='Design is intelligence made visible and motion is how it breathes.'.split(' ');
line.innerHTML=words.map((w,i)=>`<span style="animation-delay:${i*90}ms">${w}&nbsp;</span>`).join('');'''))

# 5 rotating text
items.append(dict(slug='motion-rotating-text', name='轮播文字', tagline='关键词纵向轮换，强调句尾重点。', styles=['新浪潮','Y2K'], scheme='dark',
css='''
.rot{display:flex;align-items:center;gap:22px;font:600 clamp(40px,6vw,76px)/1 'Space Grotesk',sans-serif;letter-spacing:-.05em}
.rot .lead{color:rgba(255,255,255,.5)}
.rot .box{height:1.1em;overflow:hidden;position:relative;min-width:6.5em}
.rot .list{display:flex;flex-direction:column;transition:transform .65s cubic-bezier(.7,0,.2,1)}
.rot .list span{height:1.1em;line-height:1.1;color:#c6ff4a}
.rot .kicker{position:absolute;bottom:34px;font:400 11px 'JetBrains Mono',monospace;color:rgba(255,255,255,.4);letter-spacing:.2em}
''',
body='''<div class="kicker">ROTATING TEXT</div><div class="rot"><span class="lead">WE MAKE</span><span class="box"><span class="list" id="list"><span>DESIGN</span><span>CODE</span><span>MOTION</span><span>TYPE</span></span></span></div>''',
js='''const list=document.getElementById('list');let i=0;setInterval(()=>{i=(i+1)%4;list.style.transform=`translateY(-${i*1.1}em)`},1600);'''))

# 6 circular text
items.append(dict(slug='motion-circular-text', name='环形文字', tagline='文字沿圆形轨道旋转，中心留徽标位。', styles=['装饰艺术','孟菲斯'], scheme='light',
css='''
.circ{position:relative;width:min(62vw,470px);aspect-ratio:1;display:grid;place-items:center}
.circ svg{position:absolute;inset:0;width:100%;height:100%;animation:spin 18s linear infinite}
.circ .core{width:34%;aspect-ratio:1;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;font:700 13px/1 'JetBrains Mono',monospace;letter-spacing:.22em;text-align:center}
@keyframes spin{to{transform:rotate(360deg)}}
.circ text{font:500 13px 'JetBrains Mono',monospace;letter-spacing:.32em;fill:#111}
''',
body='''<div class="circ"><svg viewBox="0 0 300 300"><defs><path id="c" d="M150,150 m-112,0 a112,112 0 1,1 224,0 a112,112 0 1,1 -224,0"/></defs><text><textPath href="#c">REACT BITS · VUE BITS · TEXT ANIMATIONS · </textPath></text></svg><div class="core">TEXT<br>MOTION</div></div>''',
js=''''''))

# 7 falling text
items.append(dict(slug='motion-falling-text', name='坠落文字', tagline='字母从高处掉落、弹跳归位，再循环。', styles=['新粗野主义','构成主义'], scheme='dark',
css='''
.fall{text-align:center;position:relative;height:230px;width:100%;max-width:880px}
.fall .kicker{position:absolute;top:0;left:50%;transform:translateX(-50%)}
.fall h1{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;font:800 clamp(58px,9vw,122px)/1 'Space Grotesk',sans-serif;letter-spacing:-.06em;display:flex}
.fall h1 span{display:inline-block;animation:fall 1.25s cubic-bezier(.3,.8,.4,1) both}
@keyframes fall{0%{opacity:0;transform:translateY(-260px) rotate(-14deg)}55%{opacity:1;transform:translateY(18px) rotate(4deg)}78%{transform:translateY(-8px) rotate(-2deg)}100%{transform:none}}
''',
body='''<div class="fall"><div class="kicker">FALLING TEXT</div><h1 id="word"></h1></div>''',
js='''const word=document.getElementById('word');const t='GRAVITY';function run(){word.innerHTML='';[...t].forEach((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.animationDelay=(i*70)+'ms';word.appendChild(s)})}run();setInterval(run,3200);'''))

# 8 glitch text
items.append(dict(slug='motion-glitch-text', name='故障文字', tagline='RGB 错位、切片抖动与扫描线叠加。', styles=['Y2K','新粗野主义'], scheme='dark',
css='''
.glitch-wrap{position:relative;text-align:center}
.glitch-wrap .kicker{color:#ff5ad1;margin-bottom:32px}
.glitch{position:relative;display:inline-block;font:800 clamp(70px,11vw,150px)/0.9 'Space Grotesk',sans-serif;letter-spacing:-.05em;color:#fff}
.glitch::before,.glitch::after{content:attr(data-text);position:absolute;inset:0;clip-path:inset(0 0 0 0)}
.glitch::before{color:#00f0ff;transform:translate(-4px,2px);animation:g1 2.4s steps(2,end) infinite}
.glitch::after{color:#ff2d75;transform:translate(4px,-2px);animation:g2 1.9s steps(2,end) infinite}
@keyframes g1{0%,88%,100%{clip-path:inset(0 0 0 0)}90%{clip-path:inset(18% 0 52% 0)}94%{clip-path:inset(62% 0 12% 0)}}
@keyframes g2{0%,86%,100%{clip-path:inset(0 0 0 0)}88%{clip-path:inset(38% 0 30% 0)}92%{clip-path:inset(8% 0 74% 0)}}
.scan{position:absolute;inset:0;background:repeating-linear-gradient(180deg,transparent 0 2px,rgba(255,255,255,.045) 2px 3px);pointer-events:none;mix-blend-mode:screen}
''',
body='''<div class="glitch-wrap"><div class="kicker">SIGNAL LOST</div><div class="glitch" data-text="GLITCH">GLITCH</div></div><div class="scan"></div>''',
js=''''''))

# 9 count up
items.append(dict(slug='motion-count-up', name='数字滚动', tagline='数字缓动增长，适合指标与成就展示。', styles=['瑞士国际主义','Y2K'], scheme='dark',
css='''
.count{text-align:center}
.count .kicker{color:rgba(255,255,255,.5);margin-bottom:22px}
.count .num{font:600 clamp(72px,12vw,150px)/1 'Space Grotesk',sans-serif;letter-spacing:-.06em;color:#c6ff4a;font-variant-numeric:tabular-nums}
.count .num small{font-size:.35em;color:rgba(255,255,255,.65);letter-spacing:.02em;margin-left:.18em}
.count .label{margin-top:18px;font:400 12px 'JetBrains Mono',monospace;color:rgba(255,255,255,.4);letter-spacing:.18em}
''',
body='''<div class="count"><div class="kicker">COUNT UP</div><div class="num"><span id="n">0</span><small>+</small></div><div class="label">COMPONENTS SHIPPED</div></div>''',
js='''const n=document.getElementById('n');const target=128400;let start=0;function run(ts){if(!start)start=ts;const p=Math.min((ts-start)/2200,1);const e=1-Math.pow(1-p,4);n.textContent=Math.round(target*e).toLocaleString('en-US');if(p<1)requestAnimationFrame(run);else setTimeout(()=>{start=0;n.textContent='0';requestAnimationFrame(run)},2200)}requestAnimationFrame(run);'''))

# 10 split flap
items.append(dict(slug='motion-split-flap', name='翻牌文字', tagline='机场翻牌式字符翻转，机械感强。', styles=['工业','Y2K'], scheme='light',
css='''
.flap{text-align:center}
.flap .kicker{margin-bottom:28px}
.flap .tiles{display:flex;gap:8px;justify-content:center}
.flap .tile{width:clamp(46px,6.2vw,74px);height:clamp(62px,8.6vw,104px);background:#171717;color:#f4f1e8;border-radius:8px;position:relative;overflow:hidden;font:600 clamp(34px,5vw,58px)/1 'Space Grotesk',sans-serif;display:grid;place-items:center;box-shadow:0 10px 30px rgba(0,0,0,.16)}
.flap .tile::after{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(255,255,255,.14)}
.flap .tile span{animation:flap .5s ease both}
@keyframes flap{0%{transform:rotateX(88deg);opacity:.2}100%{transform:none;opacity:1}}
''',
body='''<div class="flap"><div class="kicker">SPLIT FLAP</div><div class="tiles" id="tiles"></div></div>''',
js='''const tiles=document.getElementById('tiles');const words=['MOTION','REACT','DESIGN'];let wi=0;
function render(word){tiles.innerHTML='';[...word].forEach((c,i)=>{const d=document.createElement('div');d.className='tile';d.innerHTML=`<span style="animation-delay:${i*80}ms">${c}</span>`;tiles.appendChild(d)})}
render(words[0]);setInterval(()=>{wi=(wi+1)%words.length;render(words[wi])},2400);'''))

# 11 gradient text
items.append(dict(slug='motion-gradient-text', name='渐变文字', tagline='流动的多色渐变填充，适合品牌大字。', styles=['Y2K','孟菲斯'], scheme='dark',
css='''
.grad{text-align:center;position:relative}
.grad .kicker{color:rgba(255,255,255,.45);margin-bottom:30px}
.grad h1{margin:0;font:800 clamp(60px,10vw,132px)/0.95 'Space Grotesk',sans-serif;letter-spacing:-.07em;background:linear-gradient(90deg,#ff6b6b,#ffd93d,#6bcB77,#4d96ff,#c77dff,#ff6b6b);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:flow 7s linear infinite;filter:saturate(1.15)}
@keyframes flow{to{background-position:300% 0}}
.grad .glow{position:absolute;inset:6% 14%;background:radial-gradient(circle at 50% 50%,rgba(199,125,255,.22),transparent 62%);filter:blur(30px);z-index:-1}
''',
body='''<div class="grad"><div class="kicker">GRADIENT TEXT</div><h1>SPECTRUM</h1><div class="glow"></div></div>''',
js=''''''))

# 12 text pressure
items.append(dict(slug='motion-text-pressure', name='文字压强', tagline='光标靠近时字母变粗放大，离开恢复。', styles=['新粗野主义','瑞士国际主义'], scheme='light',
css='''
.press{text-align:center}
.press .kicker{margin-bottom:26px}
.press h1{margin:0;font:700 clamp(52px,8vw,106px)/1 'Space Grotesk',sans-serif;letter-spacing:-.05em;display:flex;justify-content:center;gap:2px}
.press h1 span{display:inline-block;transition:transform .16s ease,font-weight .16s ease,color .16s;transform-origin:50% 80%}
.press .hint{margin-top:30px;color:#888;font:400 12px 'JetBrains Mono',monospace}
''',
body='''<div class="press"><div class="kicker">TEXT PRESSURE</div><h1 id="word"></h1><div class="hint">run your cursor over the letters</div></div>''',
js='''const word=document.getElementById('word');const t='PRESSURE';word.innerHTML=[...t].map(c=>`<span>${c}</span>`).join('');const spans=[...word.children];let mx=-999,my=-999;addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
function tick(tm){spans.forEach(s=>{const r=s.getBoundingClientRect();const d=Math.hypot(mx-(r.left+r.width/2),my-(r.top+r.height/2));const p=Math.max(0,1-d/160);s.style.transform=`scale(${1+p*.32}) translateY(${-p*8}px)`;s.style.fontWeight=400+Math.round(p*500)});
if(mx<-500){const base=Math.sin(tm/500)*0.5+0.5;spans.forEach((s,i)=>{const p=Math.max(0,1-Math.abs(((i/(spans.length-1))-base))*2.2);s.style.transform=`scale(${1+p*.28})`;s.style.fontWeight=400+Math.round(p*420)})}requestAnimationFrame(tick)}requestAnimationFrame(tick);'''))

# 13 curved loop
items.append(dict(slug='motion-curved-loop', name='曲线跑马灯', tagline='文字沿曲线循环流动，适合装饰边带。', styles=['新浪潮','装饰艺术'], scheme='light',
css='''
.curve{width:110%;max-width:1300px;overflow:hidden}
.curve .kicker{position:absolute;bottom:32px;left:50%;transform:translateX(-50%)}
.curve svg{width:100%;height:auto;display:block}
.curve text{font:700 30px 'Space Grotesk',sans-serif;fill:#111;letter-spacing:.08em}
.curve textPath{animation:slide 12s linear infinite}
''',
body='''<div class="curve"><div class="kicker">CURVED LOOP</div><svg viewBox="0 0 1200 260"><defs><path id="wave" d="M-200,150 C50,40 250,260 500,150 S950,40 1400,150"/></defs><text><textPath href="#wave">MOTION · TYPE · RHYTHM · MOTION · TYPE · RHYTHM · </textPath></text></svg></div>''',
js=''''''))

for it in items:
    d = OUT / it['slug']
    d.mkdir(parents=True, exist_ok=True)
    d.joinpath('index.html').write_text(html(it['name'], '#c6ff4a', '#0b0b0d' if it['scheme']=='dark' else '#f2efe9', '#f4f4f2' if it['scheme']=='dark' else '#111', it['css'], it['body'], it['js']))
    meta = {
        'slug': it['slug'], 'kind': 'motion', 'entry': 'index.html',
        'name': it['name'], 'tagline': it['tagline'], 'scheme': it['scheme'],
        'mood': ['motion','typography','interactive'], 'occasion': ['hero section','title animation','landing intro'],
        'tone': ['modern','playful'], 'formality': 'low', 'density': 'low',
        'best_for': '标题动效与视觉演示', 'avoid_for': '长文正文',
        'styles': it['styles'], 'inspiredBy': 'https://reactbits.dev/text-animations/tech-text + https://vue-bits.dev/text-animations/tech-text',
        'source': {'name': 'HTML style template', 'url': '', 'license': 'MIT', 'copyright': '原创实现（MIT）'},
        'addedAt': NOW,
    }
    d.joinpath('template.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2))
    print(it['slug'], d.joinpath('index.html').stat().st_size)
print('generated', len(items))
