(function(){
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce)return;
/* 1. reveal: tag every content block below the hero, then fade it in when it enters the view */
var io=window.IntersectionObserver&&new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1,rootMargin:'0px 0px -6% 0px'});
var boxes='.rows,.projects,.fun,.certgrid,.skills,.two,.result-grid,.ct-grid',list=[];
[].forEach.call(document.querySelectorAll('section:not(.hero) > .wrap'),function(w){
  [].forEach.call(w.children,function(ch){
    if(ch.matches(boxes)){[].forEach.call(ch.children,function(k,i){k.style.transitionDelay=(i%3)*70+'ms';list.push(k)})}
    else list.push(ch)})});
list.forEach(function(el){if(!el.classList.contains('rv')){el.classList.add('rv');
  if(!io)el.classList.add('in')}});
list.forEach(function(el){if(io&&!el.classList.contains('in'))io.observe(el)});
setTimeout(function(){list.forEach(function(el){var r=el.getBoundingClientRect();if(r.top<innerHeight)el.classList.add('in')})},2500);
/* 2. smooth wheel scrolling (mouse wheels only; trackpads, touch, keyboard and anchors stay native) */
if(!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
var cur=0,target=0,raf=0,t0=0;
function inner(el){for(;el&&el!==document.body;el=el.parentElement){var o=getComputedStyle(el).overflowY;if((o=='auto'||o=='scroll')&&el.scrollHeight>el.clientHeight)return true}return false}
function max(){return document.documentElement.scrollHeight-innerHeight}
function step(t){var dt=Math.min(t-t0,50);t0=t;cur+=(target-cur)*(1-Math.exp(-dt/105));
  if(Math.abs(target-cur)<.4){scrollTo({top:target,behavior:'instant'});raf=0;return}
  scrollTo({top:cur,behavior:'instant'});raf=requestAnimationFrame(step)}
addEventListener('wheel',function(e){
  if(e.ctrlKey||e.deltaX&&Math.abs(e.deltaX)>Math.abs(e.deltaY)||document.documentElement.style.overflow=='hidden'||inner(e.target))return;
  var d=e.deltaMode==1?e.deltaY*40:e.deltaMode==2?e.deltaY*innerHeight:e.deltaY;
  if(!raf&&e.deltaMode==0&&Math.abs(d)<40)return;
  e.preventDefault();
  if(!raf){cur=scrollY;target=scrollY;t0=performance.now()}
  target=Math.max(0,Math.min(max(),target+d));
  if(!raf)raf=requestAnimationFrame(step)},{passive:false});
['keydown','mousedown','touchstart'].forEach(function(n){addEventListener(n,function(){if(raf){cancelAnimationFrame(raf);raf=0}},{passive:true})});
})();
