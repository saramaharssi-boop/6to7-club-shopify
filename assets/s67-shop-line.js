/* 6 to 7 Club · Shop the line
   - floating bubbles on hover
   - dip effect (hover on desktop, tap on touch)
   - AJAX add-to-cart through Shopify's /cart/add.js, then updates the theme's cart count.
     Without JavaScript the form still posts to /cart/add like any Shopify form. */
(function () {
  if (window.__s67ShopInit) return;
  window.__s67ShopInit = true;

  var touch = window.matchMedia('(hover: none)').matches;

  function bubbles(art, many) {
    if (art.querySelector('.s67-fly')) return;
    var fly = document.createElement('span');
    fly.className = 's67-fly';
    fly.setAttribute('aria-hidden', 'true');
    var swap = art.classList.contains('is-swap'), html = '';
    for (var i = 0; i < many; i++) {
      var x = swap ? 38 + Math.random() * 24 : 8 + Math.random() * 84;
      html += '<i style="--x:' + x + '%;--s:' + (10 + Math.random() * 26) + 'px;--d:' + (1.8 + Math.random() * 1.8) +
        's;--dl:' + (i * 0.18).toFixed(2) + 's;--dx:' + (Math.random() * 60 - 30).toFixed(0) + 'px"></i>';
    }
    fly.innerHTML = html;
    art.appendChild(fly);
  }

  function cartCount(count) {
    // Be Yours and most themes: try the common cart-count hooks, then tell the theme to refresh.
    var sel = '[data-cart-count], .cart-count-bubble span:first-child, .cart-count, #CartCount, .header__cart-count';
    document.querySelectorAll(sel).forEach(function (el) {
      el.textContent = count;
      el.classList.add('on');
      el.hidden = false;
    });
  }

  function toast(section, name) {
    var t = section.querySelector('[data-s67-toast]');
    if (!t) return;
    t.querySelector('[data-s67-toast-text]').textContent = name + ' ' + (section.dataset.toast || 'added.');
    t.classList.add('is-on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }

  function done(btn) {
    if (!btn.dataset.orig) btn.dataset.orig = btn.textContent;
    var short = btn.dataset.orig.trim().length <= 1;
    btn.classList.add('is-done');
    btn.textContent = short ? '✓' : 'Added ✓';
    setTimeout(function () { btn.classList.remove('is-done'); btn.textContent = btn.dataset.orig; }, 1400);
  }

  function init(section) {
    if (section.__s67) return;
    section.__s67 = true;
    var root = window.Shopify && window.Shopify.routes ? window.Shopify.routes.root : '/';

    section.querySelectorAll('[data-s67-card]').forEach(function (card) {
      var art = card.querySelector('.s67-card__art');
      if (!art) return;
      if (card.hasAttribute('data-bubbles')) bubbles(art, art.classList.contains('is-swap') ? 12 : 9);

      if (card.dataset.effect === 'dip') {
        card.addEventListener('mouseenter', function () { art.classList.add('is-wet'); });
        card.addEventListener('mouseleave', function () { art.classList.remove('is-wet'); });
        art.addEventListener('click', function (e) { e.preventDefault(); art.classList.toggle('is-wet'); });
        var hint = card.querySelector('.s67-card__hint');
        if (touch && hint && hint.dataset.hintTouch) hint.textContent = hint.dataset.hintTouch;
      }
    });

    section.querySelectorAll('form[data-s67-add]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = form.querySelector('button');
        var id = form.querySelector('[name=id]').value;
        btn.disabled = true;
        fetch(root + 'cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ items: [{ id: Number(id), quantity: 1 }] })
        })
          .then(function (r) { if (!r.ok) throw r; return r.json(); })
          .then(function (added) {
            done(btn);
            toast(section, btn.dataset.label);
            document.dispatchEvent(new CustomEvent('s67:cart:added', { detail: added, bubbles: true }));
            // Be Yours listens for this on product forms; harmless if nothing listens.
            document.dispatchEvent(new CustomEvent('cart:refresh', { bubbles: true }));
            return fetch(root + 'cart.js').then(function (r) { return r.json(); });
          })
          .then(function (cart) { cartCount(cart.item_count); })
          .catch(function () { form.submit(); })
          .finally(function () { btn.disabled = false; });
      });
    });

    // Cards not yet linked to a product (fresh store / preview)
    section.querySelectorAll('[data-s67-placeholder]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        done(btn);
        toast(section, btn.dataset.label);
      });
    });
  }

  function boot() { document.querySelectorAll('[data-s67-shop]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  // Theme editor: re-run when the section is added or re-rendered
  document.addEventListener('shopify:section:load', boot);
  document.addEventListener('shopify:block:select', function (e) {
    var card = e.target.closest && e.target.closest('[data-s67-card]');
    if (card && card.dataset.effect === 'dip') card.querySelector('.s67-card__art').classList.add('is-wet');
  });
})();
