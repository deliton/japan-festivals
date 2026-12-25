const Q=new URLSearchParams(location.search);document.documentElement.dataset.theme=Q.get('t')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
const DARK=document.documentElement.dataset.theme==='dark';
const pic=(name,w)=>'https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/'+encodeURIComponent(name)+'&width='+w;
addEventListener('DOMContentLoaded',()=>{for(const e of document.querySelectorAll('[data-pic]')){const u=pic(e.dataset.pic,e.dataset.w||1280);if(getComputedStyle(e).display==='none'||e.closest(DARK?'.l':'.d'))continue;e.tagName==='IMG'?e.src=u:e.style.backgroundImage='url("'+u+'")'}
const y=+Q.get('y');if(y)setTimeout(()=>scrollTo(0,y*innerHeight),50)});
