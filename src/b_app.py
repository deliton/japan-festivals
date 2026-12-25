css='''
.stick{position:relative;min-height:100svh;overflow:hidden;background:linear-gradient(#8db4ee,#cfe0f8 45%,#fdf3ea 70%,#f2f5f9)}[data-theme=dark] .stick{background:linear-gradient(#070b18,#101a3a 40%,#3a2140 72%,#0c1120 92%)}
canvas{position:absolute;inset:0;width:100%;height:100%}
.in{position:relative;min-height:100svh;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:3rem;padding:6rem clamp(1.25rem,5vw,5rem) 2.5rem}
.stick::after{content:"";position:absolute;inset:auto 0 0;height:30%;background:linear-gradient(transparent,var(--ground))}.in,.top{z-index:3}
h1{font-size:clamp(2.6rem,4.7vw,4.4rem);line-height:1.2;align-self:end}.r{align-self:end}.lead{font-weight:600;margin-bottom:1.6rem}.soon{display:inline-block;background:var(--ink);color:var(--on-ink);font-weight:800;border-radius:99px;padding:.8rem 1.6rem}
.phone{--pw:min(21rem,calc((100svh - 8rem)*.462))}
.feat{display:grid;grid-template-columns:auto minmax(0,1fr);gap:clamp(3rem,8vw,8rem);align-items:center;padding:7rem 0}.feat .phone{--pw:19rem;box-shadow:0 0 0 1.5px #5b6478,0 2rem 4rem #0004}
.feat h2{font-size:clamp(2.1rem,4vw,3.6rem)}.feat p{margin-top:1.3rem;max-width:30rem;color:var(--muted)}
.lamp{display:flex;gap:1.2rem;margin-top:2.4rem}.lamp div{text-align:center;font-size:.85rem;font-weight:700}.lamp canvas{position:static;width:8rem;height:8rem;display:block;margin:-.8rem -1rem -.6rem}
@media(max-width:47rem){.in{grid-template-columns:minmax(0,1fr);gap:1.6rem;justify-items:center;text-align:center;padding:5.5rem 1.25rem 2.5rem}.phone{--pw:15rem}h1{font-size:2.35rem;grid-row:1}.feat{grid-template-columns:1fr;justify-items:center;padding:3.5rem 0}.feat .phone{--pw:15.5rem}.lamp{gap:0;justify-content:space-between}.lamp canvas{width:4.4rem;height:4.4rem}}
'''
body=f'''<section class="stick"><canvas id="sky"></canvas>{TOP}<div class="in"><h1>祭りの灯りを、手のひらに。</h1><div class="phone"><img class="l" src="p/calendar.jpg"><img class="d" src="p/calendar-dark.jpg"></div><div class="r"><p class="lead">iPhoneアプリ「よいび」は、近くの祭りと花火を、一年のちょうちんで見わたせるカレンダー。圏外でも開けます。</p><span class="soon">App Storeで公開準備中</span></div></div></section>
<section class="wrap feat"><div class="phone"><img src="p/map.jpg"></div><div><h2>明るい日を選んで、地図で会いにいく。</h2><p>灯りの強さは、その日にある祭りの数。気になる日を開けば、家からの近さの順にならびます。</p><div class="lamp" id="lamp"></div></div></section>'''
js='''<script src="hanabi.js"></script><script src="lanterns.js"></script><script>Lanterns(document.getElementById('sky'),{vy:innerWidth<760?.8:.82,top:innerWidth<760?.27:.1,still:Q.get('still')==='1'})
for(const[l,t]of[[0,'なし'],[1,'1〜2件'],[2,'3〜6件'],[4,'15件〜']]){const d=document.createElement('div'),c=document.createElement('canvas');d.append(c,t);document.getElementById('lamp').append(d);lamp(c,l)}</script>'''
page("b-app","B app",css,body,js)
