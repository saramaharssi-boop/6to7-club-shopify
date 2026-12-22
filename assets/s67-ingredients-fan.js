/* 6 to 7 Club · Ingredients fan
   Scroll progress 0 → 1 moves each card from a fanned stack to its place in a row. */
(function(){
  if(window.__s67Fan)return;window.__s67Fan=true;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide=window.matchMedia('(min-width: 900px) and (min-height: 620px)');
  var fans=[];
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
  function setup(sec){
    if(sec.__fan)return;sec.__fan=true;
    var cards=[].slice.call(sec.querySelectorAll('.s67-ing'));
    fans.push({sec:sec,cards:cards});
    layout();
  }
  function layout(){
    var on=wide.matches&&!reduce.matches;
    fans.forEach(function(f){
      f.sec.classList.toggle('is-pinned',on);
      if(!on)f.cards.forEach(function(c){c.style.transform='';c.style.zIndex='';c.style.removeProperty('--txt')});
    });
    tick();
  }
  function tick(){
    if(!(wide.matches&&!reduce.matches))return;
    var vh=window.innerHeight;
    fans.forEach(function(f){
      var r=f.sec.getBoundingClientRect(),span=r.height-vh;
      var p=span>0?Math.min(1,Math.max(0,(-r.top)/(span*.75))):1;
      var e=ease(p),n=f.cards.length,mid=(n-1)/2;
      var cw=f.cards[0]?f.cards[0].offsetWidth:200,gap=parseFloat(getComputedStyle(f.sec).getPropertyValue('--fan-gap'))||22;
      f.cards.forEach(function(c,i){
        var d=i-mid;
        var x=d*(cw+gap)*e + d*10*(1-e);
        var y=Math.abs(d)*14*(1-e);
        var rot=d*11*(1-e);
        c.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) rotate('+rot.toFixed(2)+'deg)';
        c.style.zIndex=String(100-Math.round(Math.abs(d)*2));
        c.style.setProperty('--txt',Math.abs(d)<.6?1:Math.min(1,Math.max(0,(e-.55)/.3)).toFixed(2));
      });
      f.sec.style.setProperty('--hint',(1-Math.min(1,p*3)).toFixed(2));
    });
  }
  var raf=0;function onScroll(){if(!raf)raf=requestAnimationFrame(function(){raf=0;tick()})}
  function boot(){document.querySelectorAll('[data-s67-fan]').forEach(setup)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',layout);
  (wide.addEventListener?wide.addEventListener('change',layout):wide.addListener(layout));
  document.addEventListener('shopify:section:load',function(){boot();layout()});
})();
