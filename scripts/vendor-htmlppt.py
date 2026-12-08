#!/usr/bin/env python3
"""把 lewislulu/html-ppt-skill 的 full-decks 模板内联成单文件，vendor 到 templates/hp-*。"""
import json, re, subprocess, pathlib, datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = 'https://raw.githubusercontent.com/lewislulu/html-ppt-skill/main'
DECK_DIR = pathlib.Path('/tmp/newdecks')
ASSETS = pathlib.Path('/tmp/hpassets')
ASSETS.mkdir(parents=True, exist_ok=True)

SHARED = {
    'fonts.css': 'assets/fonts.css',
    'base.css': 'assets/base.css',
    'animations.css': 'assets/animations/animations.css',
    'runtime.js': 'assets/runtime.js',
}
for local, remote in SHARED.items():
    p = ASSETS / local
    if not p.exists():
        subprocess.run(['curl', '-sL', f'{RAW}/{remote}', '-o', str(p)], check=True)
    if p.stat().st_size < 100:
        raise SystemExit(f'failed to fetch {remote}')

CHECK = subprocess.run(['curl', '-sL', f'{RAW}/LICENSE'], capture_output=True, text=True).stdout
(ROOT / 'licenses').mkdir(exist_ok=True)
(ROOT / 'licenses/html-ppt-skill.LICENSE').write_text(CHECK)

META = [
    # slug, source name, name, tagline, styles, scheme, density, formality, mood, occasion, best_for, avoid_for
    ('hp-pitch-deck', 'Lumen Pitch', '白底紫渐变、现代 SaaS 路演风格，适合融资与产品介绍。',
     ['瑞士国际主义', 'Y2K'], 'light', 'medium', 'medium',
     ['clean', 'confident', 'editorial'], ['seed round', 'sales pitch', 'startup demo'], '融资路演、B2B 产品介绍', '文艺/手作主题'),
    ('hp-product-launch', 'Launch Keynote', '苹果式产品发布：大标题、居中构图、深浅对比。',
     ['瑞士国际主义', '新粗野主义'], 'light', 'low', 'medium',
     ['bold', 'cinematic', 'clean'], ['product launch', 'keynote', 'brand reveal'], '新品发布、品牌揭幕', '数据密集型报告'),
    ('hp-tech-sharing', 'Dev Dark', '深色终端风技术分享，等宽字体与代码感装饰。',
     ['Y2K', '新粗野主义'], 'dark', 'medium', 'low',
     ['geeky', 'technical', 'dark'], ['tech talk', 'engineering sharing', 'developer deck'], '技术分享、架构评审、开发者大会', '婚礼/生活方式'),
    ('hp-weekly-report', 'Weekly Brief', '清爽浅色周报：信息密度适中、表格与指标卡片。',
     ['瑞士国际主义', '中世纪现代'], 'light', 'high', 'medium',
     ['clean', 'practical', 'neutral'], ['weekly report', 'OKR review', 'team update'], '周报、季度复盘、项目进度', '品牌宣传'),
    ('hp-course-module', 'Course Notes', '课程讲义风：米色纸张、双栏排版、要点框。',
     ['中世纪现代', '瑞士国际主义'], 'light', 'high', 'medium',
     ['academic', 'warm', 'structured'], ['course', 'workshop', 'training'], '课程/培训/工作坊讲义', '营销路演'),
    ('hp-hermes-cyber-terminal', 'Hermes Terminal', '赛博终端：荧光绿、扫描线、命令行界面。',
     ['Y2K', '新粗野主义'], 'dark', 'medium', 'low',
     ['cyberpunk', 'terminal', 'hacker'], ['security demo', 'AI product', 'hackathon'], '安全/AI/开发者产品演示', '正式财报'),
    ('hp-knowledge-blueprint', 'Blueprint', '蓝图风知识架构：深底、网格线、工程标注。',
     ['构成主义', '新粗野主义'], 'dark', 'medium-high', 'medium',
     ['technical', 'blueprint', 'systematic'], ['architecture', 'system design', 'knowledge map'], '系统架构、知识地图、技术方案', '轻松社交场景'),
    ('hp-graphify-dark-graph', 'Graphify', '深色知识图谱：发光节点、连线与数据可视化。',
     ['Y2K', '构成主义'], 'dark', 'medium', 'low',
     ['futuristic', 'data', 'dark'], ['data story', 'AI', 'graph analysis'], '数据故事、AI 产品、关系图谱', '传统商务'),
    ('hp-xhs-white-editorial', 'XHS Editorial', '白底杂志风：大字标题、强重点色、竖排细节。',
     ['新浪潮', '瑞士国际主义'], 'light', 'medium', 'medium',
     ['editorial', 'magazine', 'bold'], ['content strategy', 'brand story', 'xiaohongshu'], '内容策略、品牌故事、小红书图文', '工程架构'),
    ('hp-presenter-reveal', 'Presenter Reveal', '演示者模式：聚光灯、逐步揭示、舞台感。',
     ['Y2K', '新粗野主义'], 'dark', 'low', 'medium',
     ['cinematic', 'stage', 'reveal'], ['live demo', 'conference talk', 'storytelling'], '现场演讲、发布会、故事型分享', '密集数据表'),
]

TITLES = {}


def first(pat, s, default=''):
    m = re.search(pat, s, re.S | re.I)
    return (m.group(1).strip() if m else default)


def palette_of(css):
    vals = []
    for m in re.finditer(r'--[a-z0-9-]+\s*:\s*(#[0-9a-fA-F]{3,8})', css):
        v = m.group(1).lower()
        if len(v) == 4:
            v = '#' + ''.join(c * 2 for c in v[1:])
        if v not in vals:
            vals.append(v)
    return [{'name': 'c' + str(i + 1), 'hex': v} for i, v in enumerate(vals[:8])]


def fonts_of(css):
    out = []
    for fam in re.findall(r"font-family\s*:\s*([^;}\n]+)", css):
        for f in re.split(r',', fam):
            f = f.strip().strip("'\"")
            if f and f.lower() not in ('sans-serif', 'serif', 'monospace', 'inherit', 'system-ui') and f not in out:
                out.append(f)
    return out[:3]


SRC_FILE = {'hp-knowledge-blueprint': 'hp-knowledge-arch-blueprint', 'hp-graphify-dark': 'hp-graphify-dark-graph', 'hp-presenter-reveal': 'hp-presenter-mode-reveal'}


def inline_deck(slug, out_slug, meta):
    srcfile = SRC_FILE.get(out_slug, f'hp-{slug}')
    src = (DECK_DIR / (srcfile + '.html')).read_text()
    style = pathlib.Path('/tmp', srcfile + '.css').read_text()
    base = (ASSETS / 'base.css').read_text()
    fonts = (ASSETS / 'fonts.css').read_text()
    anim = (ASSETS / 'animations.css').read_text()
    runtime = (ASSETS / 'runtime.js').read_text().replace('</script', '<\\/script')

    html = src
    html = re.sub(r'<link[^>]*href="[^"]*fonts\.css"[^>]*>', lambda _m: '<style>\n' + fonts + '\n</style>', html)
    html = re.sub(r'<link[^>]*href="[^"]*base\.css"[^>]*>', lambda _m: '<style>\n' + base + '\n</style>', html)
    html = re.sub(r'<link[^>]*href="[^"]*animations\.css"[^>]*>', lambda _m: '<style>\n' + anim + '\n</style>', html)
    html = re.sub(r'<link[^>]*href="style\.css"[^>]*>', lambda _m: '<style>\n' + style + '\n</style>', html)
    html = re.sub(r'<script[^>]*src="[^"]*runtime\.js"[^>]*></script>', lambda _m: '<script>\n' + runtime + '\n</script>', html)

    d = ROOT / 'templates' / out_slug
    d.mkdir(parents=True, exist_ok=True)
    (d / 'template.html').write_text(html)
    (d / 'style.source.css').write_text(style)

    allcss = style + '\n' + base
    title = first(r'<title>(.*?)</title>', src) or meta['name']
    slide_count = len(re.findall(r'<section[^>]*class="[^"]*\bslide\b', html))
    meta_json = {
        'slug': out_slug,
        'name': meta['name'],
        'tagline': meta['tagline'],
        'mood': meta['mood'],
        'occasion': meta['occasion'],
        'tone': meta['tone'],
        'formality': meta['formality'],
        'density': meta['density'],
        'scheme': meta['scheme'],
        'best_for': meta['best_for'],
        'avoid_for': meta['avoid_for'],
        'slide_count': slide_count,
        'navigation': 'inline runtime.js（方向键 / 空格翻页）',
        'palette': palette_of(allcss),
        'typography': {'display': (fonts_of(allcss) or ['Inter'])[0], 'body': (fonts_of(allcss) or ['Inter'])[-1]},
        'styles': meta['styles'],
        'source': {
            'name': 'html-ppt-skill',
            'url': 'https://github.com/lewislulu/html-ppt-skill',
            'license': 'MIT',
            'copyright': 'Copyright (c) 2026 lewis <sudolewis@gmail.com>',
        },
        'addedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    (d / 'template.json').write_text(json.dumps(meta_json, ensure_ascii=False, indent=2))
    print(out_slug, slide_count, 'slides', meta_json['palette'][:3])
    return meta_json


results = []
for m in META:
    results.append(inline_deck(m[0].replace('hp-', ''), m[0], {
        'name': m[1], 'tagline': m[2], 'styles': m[3], 'scheme': m[4], 'density': m[5],
        'formality': m[6], 'mood': m[7], 'occasion': m[8], 'tone': [],
        'best_for': m[9], 'avoid_for': m[10],
    }))

idx_path = ROOT / 'templates/index.json'
idx = json.loads(idx_path.read_text())
have = {t['slug'] for t in idx['templates']}
for r in results:
    if r['slug'] in have:
        continue
    idx['templates'].append({
        'slug': r['slug'], 'name': r['name'], 'tagline': r['tagline'],
        'mood': r['mood'], 'occasion': r['occasion'], 'tone': r['tone'] or ['clean'],
        'formality': r['formality'], 'density': r['density'], 'scheme': r['scheme'],
        'best_for': r['best_for'], 'avoid_for': r['avoid_for'], 'slide_count': r['slide_count'],
    })
idx['template_count'] = len(idx['templates'])
idx['generated_at'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
idx_path.write_text(json.dumps(idx, ensure_ascii=False, indent=2))
print('index templates:', idx['template_count'])
