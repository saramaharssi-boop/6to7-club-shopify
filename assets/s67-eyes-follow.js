/* 6 to 7 Club · footer gang: pupils follow the pointer; when idle they glance around. */
(function(){
  if(window.__s67Eyes)return;window.__s67Eyes=true;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var idle;
  function look(x,y){
    document.querySelectorAll('[data-s67-eyes] i').forEach(function(eye){
      var r=eye.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      var a=Math.atan2(y-cy,x-cx),d=Math.min(1,Math.hypot(x-cx,y-cy)/220);
      eye.style.setProperty('--px',(Math.cos(a)*d*28).toFixed(1)+'%');
      eye.style.setProperty('--py',(Math.sin(a)*d*28).toFixed(1)+'%');
    });
    document.querySelectorAll('[data-s67-eyes]').forEach(function(g){g.classList.remove('is-idle')});
    clearTimeout(idle);idle=setTimeout(function(){document.querySelectorAll('[data-s67-eyes]').forEach(function(g){g.classList.add('is-idle')})},2500);
  }
  addEventListener('pointermove',function(e){look(e.clientX,e.clientY)},{passive:true});
  function boot(){document.querySelectorAll('[data-s67-eyes]').forEach(function(g){g.classList.add('is-idle')})}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
