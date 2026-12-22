/* Draws the hand-drawn circles/underlines when they scroll into view. */
(function(){
  if(window.__s67Scribble)return;window.__s67Scribble=true;
  function run(){
    var els=document.querySelectorAll('.s67-scribble:not(.is-drawn)');
    if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('is-drawn')});return}
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-drawn');io.unobserve(e.target)}})},{threshold:.6});
    els.forEach(function(e){io.observe(e)});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
  document.addEventListener('shopify:section:load',run);
})();
