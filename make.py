import re,subprocess
V="#B4320F";I="#141B2E";C="#FFF6EC";P="#F59A86"
def ln(d,c,w,f="none"):return f'<path d="{d}" fill="{f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def bl(d,c,w):return ln(d,c,w,c)
HEAD="M256 562C256 420 368 376 512 376S768 420 768 562C768 698 640 784 512 784S256 698 256 562Z"
FACE=bl("M298 250L452 420L284 500Z",C,72)+bl("M726 250L740 500L572 420Z",C,72)+f'<path d="{HEAD}" fill="{C}"/>'+bl("M318 322L396 410L312 446Z",P,30)+bl("M706 322L712 446L628 410Z",P,30)+bl("M742 462Q812 420 846 446L826 486Q800 470 758 500Z",I,18)+bl("M748 492Q820 500 828 556L784 560Q776 526 742 520Z",I,18)+ln("M282 488Q512 390 742 488",I,58)
SYM=f'<svg width="38" height="38" viewBox="160 160 704 704"><rect x="160" y="160" width="704" height="704" rx="176" fill="{V}"/><g transform="rotate(-9 512 570)">{FACE}<circle cx="752" cy="490" r="34" fill="{I}"/>'+ln("M350 608Q404 530 458 608M566 608Q620 530 674 608",I,44)+f'<ellipse cx="336" cy="680" rx="46" ry="30" fill="{P}"/><ellipse cx="688" cy="680" rx="46" ry="30" fill="{P}"/>'+bl("M458 662Q512 682 566 662Q552 748 512 748Q472 748 458 662Z",I,22)+'</g></svg>'
WORD=re.search(r'<svg.*?</svg>',open('/root/w/yoibi/src/components/brand/wordmark.tsx').read(),re.S).group(0)
WORD=re.sub(r'width=\{.*?\} height=\{height\}','width="70" height="25"',WORD).replace('aria-hidden="true"','')
TOP=f'<header class="top"><a class="logo" href="#">{SYM}{WORD}</a><nav><a>一覧</a><a>地図</a><a>カレンダー</a><a>地域</a><a>アプリ</a></nav><a class="lang">English</a></header>'
FIND='<form class="search" onsubmit="return false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#141b2e" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg><input placeholder="市区町村・祭りの名前"><button>現在地から</button></form>'
def page(name,title,css,body,js=""):
    open(f"site/{name}.html","w").write(f'''<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Big+Shoulders:wght@800&family=Zen+Kaku+Gothic+New:wght@700;900&display=block"><link rel="stylesheet" href="base.css"><script src="base.js"></script><style>{css}</style><body>{body}{js}</body></html>''')
for f in ["a_home","a_app","b_home","b_app"]:
    exec(open(f"src/{f}.py").read())
