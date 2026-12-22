/* 6 to 7 Club · Build your set: tick pieces, watch them drop in the box, add them all at once. */
(function(){
  if(window.__s67Set)return;window.__s67Set=true;
  var labels=['An empty box. Pick your first piece!','One in. Keep going.','Looking good. Add one more!','Box full! Your set is ready.'];
  function fmt(c,cur){var n=c/100;return cur+' '+(Number.isInteger(n)?n:n.toFixed(2))}
  function init(sec){
    if(sec.__set)return;sec.__set=true;
    var off=+sec.dataset.off||0,min=+sec.dataset.min||3,cur=sec.dataset.currency||'AED';
    var cbs=[].slice.call(sec.querySelectorAll('.s67-set__cb'));
    var fly=sec.querySelector('.s67-set__fly');
    if(fly)fly.innerHTML=Array.from({length:10},function(_,i){return '<i style="--x:'+(15+Math.random()*70)+'%;--s:'+(12+Math.random()*24)+'px;--d:'+(1.6+Math.random()*1.4)+'s;--dl:'+(i*.12).toFixed(2)+'s;--dx:'+(Math.random()*60-30).toFixed(0)+'px"></i>'}).join('');
    function render(){
      var on=cbs.filter(function(c){return c.checked});
      var sum=on.reduce(function(a,c){return a+(+c.dataset.price||0)},0);
      var full=on.length>=min&&off>0;
      var price=full?Math.round(sum*(100-off)/100):sum;
      cbs.forEach(function(c){
        sec.querySelectorAll('[data-k="'+c.dataset.k+'"]').forEach(function(el){if(el!==c)el.classList.toggle('is-in',c.checked)});
      });
      sec.classList.toggle('is-full',full);
      sec.querySelector('[data-s67-set-sum]').innerHTML=full?'<s>'+fmt(sum,cur)+'</s>'+fmt(price,cur):fmt(price,cur);
      sec.querySelector('[data-s67-set-count]').textContent=on.length+' of '+cbs.length+' picked';
      var l=sec.querySelector('[data-s67-set-label]');if(l)l.textContent=labels[Math.min(on.length,3)];
    }
    cbs.forEach(function(c){c.addEventListener('change',render)});
    render();
    var btn=sec.querySelector('[data-s67-set-add]');
    btn.addEventListener('click',function(){
      var on=cbs.filter(function(c){return c.checked});
      if(!on.length)return;
      var items=on.filter(function(c){return c.dataset.variant}).map(function(c){return{id:+c.dataset.variant,quantity:1}});
      var orig=btn.textContent;
      function ok(n){btn.classList.add('is-done');btn.textContent='Added ✓';setTimeout(function(){btn.classList.remove('is-done');btn.textContent=orig},1600);toast(sec,n)}
      if(!items.length){ok(on.length);return}
      var root=window.Shopify&&Shopify.routes?Shopify.routes.root:'/';
      btn.disabled=true;
      fetch(root+'cart/add.js',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({items:items})})
        .then(function(r){if(!r.ok)throw r;return r.json()})
        .then(function(d){ok(items.length);document.dispatchEvent(new CustomEvent('s67:cart:added',{detail:d}));document.dispatchEvent(new CustomEvent('cart:refresh'));return fetch(root+'cart.js').then(function(r){return r.json()})})
        .then(function(cart){document.querySelectorAll('[data-cart-count], .cart-count-bubble span:first-child, .cart-count, #CartCount, .header__cart-count').forEach(function(el){el.textContent=cart.item_count;el.classList.add('on');el.hidden=false})})
        .catch(function(){btn.textContent='Try again'})
        .finally(function(){btn.disabled=false});
    });
  }
  function toast(sec,n){
    var t=sec.querySelector('[data-s67-toast]');if(!t)return;
    t.querySelector('[data-s67-toast-text]').textContent=(n>=3?'Bath-time set':n+' piece'+(n===1?'':'s'))+' added. Happy eyes!';
    t.classList.add('is-on');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('is-on')},2200);
  }
  function boot(){document.querySelectorAll('[data-s67-set]').forEach(init)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
  document.addEventListener('shopify:section:load',boot);
})();
