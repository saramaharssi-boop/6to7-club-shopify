/* 6 to 7 Club · Secret page collage: photos drift at different speeds as you scroll. */
(function(){
  if(window.__s67Col)return;window.__s67Col=true;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var raf=0;
  function tick(){
    raf=0;
    document.querySelectorAll('[data-s67-collage]').forEach(function(sec){
      var r=sec.getBoundingClientRect(),vh=innerHeight;
      if(r.bottom<0||r.top>vh)return;
      var p=(r.top+r.height/2-vh/2)/vh; // -1..1 around centre
      sec.querySelectorAll('.s67-col').forEach(function(c){
        var d=+c.dataset.depth||1;
        c.style.transform='translateY('+(p*d*-60).toFixed(1)+'px) rotate('+(p*d*-2).toFixed(2)+'deg)';
      });
    });
  }
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(tick)},{passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tick);else tick();
})();
