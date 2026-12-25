YG="1 Chome Shinkitano, Yodogawa-ku, Ōsaka-shi, Ōsaka-fu 532-0025, Japan - panoramio - jetsun (32).jpg"
css='''
.hero{position:relative;height:100svh;min-height:40rem;color:#fff;overflow:hidden;background:#0c1120}
.shot{position:absolute;inset:0;background-size:cover}
.shot.l{background-position:30% 40%}.shot.d{background-position:50% 30%}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0a10258c,#0a102500 22%,#0a102500 45%,#0a1025d9)}
.hero .in{position:absolute;inset:auto 0 0;z-index:2;padding:0 clamp(1.25rem,4vw,3.5rem) 2.25rem;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2rem 4rem;align-items:end}
h1{font-size:clamp(2.6rem,6.1vw,5.6rem);line-height:1.16;letter-spacing:.005em;text-shadow:0 2px 30px #0006}
.lead{margin:1rem 0 1.6rem;font-weight:600;max-width:34rem;text-shadow:0 1px 12px #0009}
.next{text-align:right;text-shadow:0 2px 24px #0008}.next .num{font-size:clamp(7rem,15vw,14.5rem)}
.next h2{font-size:1.5rem;margin-top:1.1rem}.next p{font-weight:600}
.next .kick{font-weight:800;margin-bottom:1rem;color:#ffb59c}
.credit{position:absolute;right:clamp(1.25rem,4vw,3.5rem);top:5rem;z-index:2;text-align:right}
.rail{padding:6rem 0 5rem}.rail h2.t{font-size:clamp(1.9rem,3.6vw,3.1rem)}
.head{display:flex;align-items:end;justify-content:space-between;gap:2rem;margin-bottom:2rem}.head a{font-weight:800;border-bottom:3px solid var(--matsuri)}
.cards{display:grid;grid-template-columns:1.55fr 1fr 1fr;grid-template-rows:21rem 21rem;gap:.75rem}
.c{position:relative;overflow:hidden;border-radius:.5rem;color:#fff;background:#222b44}
.c i{position:absolute;inset:0;background-size:cover;background-position:center}.c:first-child{grid-row:span 2}
.c::after{content:"";position:absolute;inset:0;background:linear-gradient(#0a102500 35%,#0a1025e0)}
.c div{position:absolute;z-index:1;inset:auto 1.25rem 1.1rem}.c .num{font-size:4.6rem}.c:first-child .num{font-size:9.5rem}
.c h3{font-size:1.15rem;margin-top:.7rem}.c:first-child h3{font-size:1.9rem}.c p{font-size:.9rem;font-weight:600}
.near{margin-top:4rem;border-top:3px solid var(--ink)}
.near a{display:grid;grid-template-columns:11rem minmax(0,1fr) 14rem 9rem;align-items:center;gap:1.5rem;padding:1.1rem 0;border-bottom:1px solid var(--line)}
.near .num{font-size:3.5rem;color:var(--matsuri)}.near h3{font-size:1.3rem}.near span{color:var(--muted)}.near .state{color:var(--warn);justify-self:end}.near .state.ok{color:var(--ok)}
@media(max-width:47rem){.hero .in{grid-template-columns:1fr;padding-bottom:1.5rem;gap:0}.next{order:-1;text-align:left;margin-bottom:1.1rem}.next .num{font-size:6.4rem}.next h2{font-size:1.1rem;margin-top:.7rem}.next p{font-size:.85rem}.shot.l{background-position:52% 50%}h1{font-size:2.45rem}.lead{font-size:.95rem;margin:.7rem 0 1.1rem}
.search button{padding:0 1rem}.search svg{margin-left:.6rem}.credit{top:4.7rem;max-width:12rem}
.cards{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:-1.25rem;padding-inline:1.25rem}.c{flex:0 0 78%;height:25rem;scroll-snap-align:center}.c .num,.c:first-child .num{font-size:6rem}.c h3,.c:first-child h3{font-size:1.35rem}.rail{padding:3.5rem 0}
.near a{grid-template-columns:5.6rem minmax(0,1fr);gap:.2rem 1rem}.near .num{font-size:2.7rem;grid-row:span 3}.near .state{justify-self:start}.near span{font-size:.9rem}}
'''
def card(d,n,p,s,pic,ok=""):return f'<a class="c"><i data-pic="{pic}" data-w="960"></i><div><p class="num">{d}</p><h3>{n}</h3><p>{p}　<span class="state {ok}">{s}</span></p></div></a>'
def row(d,n,p,s,ok=""):return f'<a><p class="num">{d}</p><h3>{n}</h3><span>{p}</span><span class="state {ok}">{s}</span></a>'
body=f'''<section class="hero">{TOP}
<div class="shot l" data-pic="岸和田城とだんじり祭り.jpg" data-w="1920"></div><div class="shot d" data-pic="{YG}" data-w="1920"></div>
<p class="credit l">写真：岸和田だんじり祭（岸和田市）<br>Wikimedia Commons・CC BY-SA 4.0</p><p class="credit d">写真：淀川の花火（大阪市淀川区）<br>jetsun・CC BY-SA 3.0</p>
<div class="in"><div><h1>祭りの日を、<br>見のがさない。</h1><p class="lead">近所の秋祭りから、町じゅうが見上げる花火まで。いつ、どこであるかを、日にちと地図で探せます。</p>{FIND}</div>
<div class="next l"><p class="num">9.18</p><h2>岸和田だんじり祭</h2><p>岸和田市　<span class="state">例年の見込み</span></p></div><div class="next d"><p class="kick">いちばん近い祭り</p><p class="num">1.9</p><h2>十日えびす</h2><p>神戸市兵庫区　<span class="state ok">日程確定</span></p></div></div></section>
<section class="rail"><div class="wrap"><div class="head"><h2 class="t">つぎに会える、大きな祭り</h2><a>カレンダーで見る</a></div>
<div class="cards">{card("9.18","岸和田だんじり祭","岸和田市","例年の見込み","Kishiwada-Danjiri-Matsuri in the night Osaka Japan.jpg")}{card("1.29","神戸ルミナリエ","神戸市中央区","日程確定","第30回神戸ルミナリエ(2).jpg","ok")}{card("7.11","平野郷夏まつり","大阪市平野区","例年の見込み","平野郷夏祭り野堂東組宮入り.jpg")}{card("7.30","住吉祭","大阪市住吉区","日程未確認","Sumiyoshi Matsuri (02) IMG 3123-2 20140801.JPG")}{card("1.9","今宮戎神社 十日戎","大阪市浪速区","例年の見込み","Imamiyaebisu Fukuzasa DSCN8625 20100110.JPG")}</div>
<div class="near">{row("1.9","岩屋神社 初戎祭","明石市","例年の見込み")}{row("1.15","神明神社 左義長祭","堺市堺区","日程未確認")}{row("1.17","伊弉冊神社 左義長","明石市","例年の見込み")}{row("2.3","長田神社 古式追儺式","神戸市長田区","例年の見込み")}</div></div></section>'''
page("a-home","A home",css,body)
