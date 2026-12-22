/* 6 to 7 Club · soap bubbles that drift up over the photo bands, like a looping video.
   Bubbles only run while the band is on screen; off for reduced motion. */
(function(){
  if(window.__s67Bub)return;window.__s67Bub=true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  function fill(host){
    if(host.__bub)return;host.__bub=true;
    var layer=document.createElement('div');layer.className='v3-bubbles';layer.setAttribute('aria-hidden','true');
    var n=+host.dataset.bubbles||14;
    for(var i=0;i<n;i++){
      var b=document.createElement('i'),s=14+Math.random()*58;
      b.style.cssText='--s:'+s.toFixed(0)+'px;--x:'+(Math.random()*100).toFixed(1)+'%;--d:'+(9+Math.random()*9).toFixed(1)+'s;--delay:-'+(Math.random()*18).toFixed(1)+'s;--sway:'+(14+Math.random()*36).toFixed(0)+'px';
      layer.appendChild(b);
    }
    host.appendChild(layer);
    new IntersectionObserver(function(e){layer.classList.toggle('is-on',e[0].isIntersecting)}).observe(host);
  }
  function boot(){document.querySelectorAll('.v3-hero,.v3-band').forEach(fill)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  document.addEventListener('shopify:section:load',boot);
})();
