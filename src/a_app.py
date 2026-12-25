css='''
.hero{position:relative;min-height:100svh;color:#fff;overflow:hidden;background:#0c1120}
.shot{position:absolute;inset:0;background-size:cover}.shot.d{background-position:30% 55%}.shot.l{background-position:50% 60%}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a1025d0,#0a102540 60%,#0a102500)}
.hero .in{position:relative;z-index:2;min-height:100svh;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4rem;padding:6rem clamp(1.25rem,7vw,7rem) 3rem}
h1{font-size:clamp(2.7rem,5.4vw,5rem);line-height:1.18}.kick{font-weight:800;margin-bottom:1rem;color:#ffb59c}
.lead{margin:1.4rem 0 2rem;max-width:31rem;font-weight:600}.soon{display:inline-block;background:#fff;color:#141b2e;font-weight:800;border-radius:99px;padding:.8rem 1.6rem}.soon+a{margin-left:1.4rem;font-weight:700;border-bottom:2px solid}
.credit{position:absolute;left:clamp(1.25rem,7vw,7rem);bottom:1.2rem;z-index:2}
.hero .phone{--pw:min(21rem,calc((100svh - 9rem)*.462))}
.feat{position:relative;display:grid;grid-template-columns:1fr 1fr;min-height:52rem}
.feat .side{position:relative;background-size:cover;background-position:center;display:grid;place-items:center;padding:4rem 1rem}
.feat .txt{display:flex;flex-direction:column;justify-content:center;padding:4rem clamp(1.5rem,6vw,6rem)}
.feat h2{font-size:clamp(2rem,3.8vw,3.4rem)}.feat p{margin-top:1.3rem;max-width:28rem;color:var(--muted)}.feat .phone{--pw:19rem}.feat .credit{left:auto;right:1rem;bottom:.8rem;margin:0;color:#fff;text-shadow:0 0 6px #000,0 0 2px #000}
@media(max-width:47rem){.hero .in{grid-template-columns:minmax(0,1fr);padding:5.5rem 1.25rem 4rem;gap:2.5rem;justify-items:start}.hero .phone{--pw:16rem;justify-self:center}.hero::after{background:linear-gradient(#0a1025cc,#0a102580)}h1{font-size:2.5rem}.soon+a{display:table;margin:1.1rem 0 0}.feat{grid-template-columns:1fr}.feat .txt{padding:3.5rem 1.25rem 2.5rem;order:-1}.feat .phone{--pw:15.5rem}}
'''
body=f'''<section class="hero">{TOP}<div class="shot l" data-pic="120725 Osaka Tenjinmatsuri Japan08bs.jpg" data-w="1920"></div><div class="shot d" data-pic="Kishiwada-Danjiri-Matsuri in the night Osaka Japan.jpg" data-w="1920"></div>
<div class="in"><div><p class="kick">iPhoneアプリ「よいび」</p><h1>祭りを、<br>ポケットに。</h1><p class="lead">家のまわりの小さな祭りも、全国の花火も。圏外でも開けて、アカウントもいりません。</p><span class="soon">App Storeで公開準備中</span><a>サイトで探す</a></div>
<div class="phone"><img class="l" src="p/calendar.jpg"><img class="d" src="p/calendar-dark.jpg"></div></div>
<p class="credit l">写真：天神祭（大阪市）・CC BY 2.5</p><p class="credit d">写真：岸和田だんじり祭（岸和田市）・CC BY-SA 3.0</p></section>
<section class="feat"><div class="txt"><h2>地図をひらけば、近くの祭りが見える。</h2><p>自宅のほかに2か所まで登録できます。職場や実家のまわりも、いっしょに探せます。</p></div><div class="side" data-pic="Shonan Hiratsuka Tanabata Festival 2026 Parade.jpg" data-w="1280"><div class="phone"><img src="p/map.jpg"></div><p class="credit">写真：湘南ひらつか七夕まつり・CC BY-SA 4.0</p></div></section>'''
page("a-app","A app",css,body)
