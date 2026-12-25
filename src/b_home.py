css='''.m{display:none}@media(max-width:47rem){.m{display:inline}}
.sky{position:relative;height:300svh}.stick{position:sticky;top:0;height:100svh;min-height:38rem;overflow:hidden;background:linear-gradient(#8db4ee,#cfe0f8 45%,#fdf3ea 62%,#f2f5f9)}
[data-theme=dark] .stick{background:linear-gradient(#070b18,#101a3a 40%,#3a2140 60%,#0c1120 72%)}
canvas{position:absolute;inset:0;width:100%;height:100%}
.town{position:absolute;left:0;right:0;top:calc(60% - 3.2rem);height:3.4rem;color:#a9bfe2;width:100%}[data-theme=dark] .town{color:#0a0e1c}
.floor{position:absolute;inset:60% 0 0;background:var(--ground)}
.in{position:absolute;inset:auto 0 0;padding:0 1.25rem 3.2rem;display:flex;flex-direction:column;align-items:center;text-align:center;transition:opacity .3s}
h1{font-size:clamp(2.4rem,5.2vw,4.7rem);line-height:1.2}.lead{margin:.7rem 0 1.4rem;font-weight:600;color:var(--muted);max-width:36rem}
.search{box-shadow:0 .5rem 2rem #141b2e26;border:1.5px solid var(--line)}
.month{position:absolute;inset:auto 0 0;height:36%;display:grid;grid-template-columns:auto auto;justify-content:center;align-items:center;gap:3rem;opacity:0;transition:opacity .3s}
.month .num{font-size:clamp(7rem,15vw,13rem)}.month .num small{font:900 .22em "Zen Kaku Gothic New"}.month li{font-weight:800;font-size:1.25rem;padding:.35rem 0}.month li b{font-family:"Big Shoulders";font-size:1.7rem;color:var(--matsuri);display:inline-block;min-width:4.4rem}.month li span{font-weight:500;font-size:.9rem;color:var(--muted);margin-left:.6rem}
.list{padding:6rem 0}.list h2{font-size:clamp(2rem,3.8vw,3.3rem);margin-bottom:2.4rem}
.rows a{display:grid;grid-template-columns:15rem minmax(0,1fr) auto;align-items:center;gap:2rem;padding:1.6rem 0;border-top:1px solid var(--line)}
.rows .num{font-size:6rem}.rows h3{font-size:1.7rem}.rows p{color:var(--muted)}.rows canvas{position:static;width:5rem;height:5rem}.rows .state{color:var(--warn)}.rows .state.ok{color:var(--ok)}
@media(max-width:47rem){h1{font-size:2.15rem}.lead{font-size:.92rem}.search button{padding:0 1rem}.search svg{margin-left:.6rem}.month{grid-template-columns:1fr;gap:.6rem;justify-items:center;align-content:center;height:40%}.month .num{font-size:6rem}.month li{font-size:1rem}.rows a{grid-template-columns:6.6rem minmax(0,1fr);gap:1rem;padding:1.1rem 0}.rows .num{font-size:3.3rem}.rows h3{font-size:1.2rem}.rows canvas{display:none}.in{padding-bottom:2rem}}
'''
def r(d,n,p,s,ok,l):return f'<a><p class="num">{d}</p><div><h3>{n}</h3><p>{p}　<span class="state {ok}">{s}</span></p></div></a>'
def h(l,m,d,n,p,st,ok=""):return f'<a><canvas data-l="{l}" data-m="{m}月" data-d="{d}"></canvas><h3>{n}</h3><p>{p}</p><p class="state {ok}">{st}</p></a>'
css+='''
.list{overflow:hidden;padding:5rem 0 6rem}.list h2{text-align:center;margin-bottom:1rem}
.hang{position:relative;display:grid;grid-template-columns:repeat(5,1fr);gap:1rem;width:min(100%,92rem);margin:auto;padding:4.5rem 2rem 0}
.hang svg{position:absolute;left:0;right:0;top:4.5rem;width:100%;height:5rem;color:var(--muted);opacity:.8;overflow:visible}
.hang a{text-align:center}.hang canvas{position:static;width:100%;aspect-ratio:1;height:auto;display:block;margin-top:-12%;margin-bottom:-1rem}.hang a:nth-of-type(1),.hang a:nth-of-type(5){padding-top:1.8rem}.hang a:nth-of-type(2),.hang a:nth-of-type(4){padding-top:4.2rem}.hang a:nth-of-type(3){padding-top:5rem}
.hang h3{font-size:1.25rem}.hang p{color:var(--muted);font-size:.95rem}.hang .state{color:var(--warn);margin-top:.3rem}.hang .state.ok{color:var(--ok)}
@media(max-width:47rem){.list{padding:3rem 0}.list h2{font-size:1.8rem}.hang{grid-template-columns:1fr;padding:.5rem 1.25rem 0;gap:0}.hang svg{display:none}.hang a{display:grid;grid-template-columns:8.6rem 1fr;column-gap:.4rem;text-align:left;align-content:center;border-bottom:1px solid var(--line)}.hang canvas{grid-row:1/6;margin:-.6rem 0}.hang a:nth-of-type(n){padding:0}.hang h3{grid-row:2;align-self:end;font-size:1.1rem}.hang p{grid-row:3}.hang .state{grid-row:4}}
'''
body=f'''<section class="sky"><div class="stick"><svg class="town" viewBox="0 0 1440 54" preserveAspectRatio="none"><path fill="currentColor" d="M0 54V30l40-12 40 12v-8h60v-10h50v14l34-12 34 12V14h70v18l30-10 30 10V20h44v-14h36v24l44-14 44 14v-8h50v-8h40v16l30-10 30 10v-4h90v-16h40v18l36-12 36 12v-12h64v8l40-14 40 14v-6h50v-14h46v20l36-12 36 12V22h70v10l32-12 32 12V16h84v38z"/></svg><div class="floor"></div><canvas id="sky"></canvas>{TOP}
<div class="in"><h1>歩いて行ける祭りを、一年ぶん。</h1><p class="lead">ちょうちん一つが、一日。<br class="m">明るい日ほど、祭りの多い日です。</p>{FIND}</div>
<div class="month"><p class="num"><span></span><small>月</small></p><ul></ul></div></div></section>
<section class="list"><h2>つぎに灯る祭り</h2><div class="hang"><svg viewBox="0 0 100 80" preserveAspectRatio="none"><path d="M-3 -9Q50 169 103 -9" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>{h(4,1,9,"柳原蛭子神社 十日えびす","神戸市兵庫区","日程確定","ok")}{h(2,1,17,"伊弉冊神社 左義長","明石市","例年の見込み")}{h(3,1,29,"神戸ルミナリエ","神戸市中央区","日程確定","ok")}{h(4,2,3,"長田神社 古式追儺式","神戸市長田区","例年の見込み")}{h(1,3,3,"岸和田天神宮 人形供養祭","岸和田市","例年の見込み")}</div></section>'''
js='''<script src="hanabi.js"></script><script src="lanterns.js"></script><script>
{const M={12:[],1:[['1.9','十日えびす','神戸市'],['1.29','神戸ルミナリエ','神戸市']],2:[['2.3','古式追儺式','神戸市']],3:[['3.3','人形供養祭','岸和田市']],4:[['4.18','生田神社','神戸市']],5:[['5.4','本山だんじりパレード','神戸市'],['5.16','灘のだんじり祭り','神戸市']],6:[],7:[['7.11','平野郷夏まつり','大阪市'],['7.18','おしゃたか舟神事','明石市'],['7.30','住吉祭','大阪市']],8:[['8.14','海神社 盆踊り','神戸市']],9:[['9.18','岸和田だんじり祭','岸和田市']],10:[['10.9','岩屋神社 秋祭り','明石市'],['10.11','布団太鼓練り合わせ','神戸市']],11:[]};
const L=Lanterns(document.getElementById('sky'),{still:Q.get('still')==='1'}),s=document.querySelector('.sky'),i=document.querySelector('.in'),m=document.querySelector('.month');
const on=()=>{const v=Math.min(1,Math.max(0,scrollY/(s.offsetHeight-innerHeight)));L.go(v);i.style.opacity=Math.max(0,1-v*9);i.style.pointerEvents=v>.1?'none':'';m.style.opacity=v>.12?1:0;const mm=L.day(v).getUTCMonth()+1;m.querySelector('.num span').textContent=mm;m.querySelector('ul').innerHTML=(M[mm]||[]).map(e=>`<li><b>${e[0]}</b>${e[1]}<span>${e[2]}</span></li>`).join('')};for(const c of document.querySelectorAll('.hang canvas'))lamp(c,+c.dataset.l,c.dataset.m,c.dataset.d);addEventListener('scroll',on,{passive:true});on();}
</script>'''
page("b-home","B home",css,body,js)
