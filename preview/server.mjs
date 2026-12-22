// Local preview for the 6 to 7 Club Shopify sections.
// Renders sections/*.liquid with LiquidJS, fills settings the way Shopify does
// (schema defaults + preview/index.json), and fakes /cart/add.js + /cart.js.
// Run: npm run preview  →  http://localhost:4420
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4420);
const MIME = { '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

const engine = new Liquid({ root: [path.join(ROOT, 'snippets')], extname: '.liquid', cache: false, strictFilters: true });

// {% schema %} prints nothing (Shopify reads it, the page never sees it)
engine.registerTag('schema', {
  parse(_tok, remain) {
    while (remain.length) { const t = remain.shift(); if (t.name === 'endschema') return; }
    throw new Error('schema tag not closed');
  },
  render() { return ''; }
});

// {% form 'customer', id: 'X', class: 'y' %} … {% endform %} → a real <form> posting to /contact
engine.registerTag('form', {
  parse(tok, remain) {
    this.args = tok.args;
    this.tpls = [];
    const stream = this.liquid.parser.parseStream(remain)
      .on('tag:endform', () => stream.stop())
      .on('template', t => this.tpls.push(t))
      .on('end', () => { throw new Error('form tag not closed'); });
    stream.start();
  },
  * render(ctx, emitter) {
    const id = (this.args.match(/id:\s*'([^']+)'/) || [])[1] || 'form';
    const cls = (this.args.match(/class:\s*'([^']+)'/) || [])[1] || '';
    const posted = ctx.getAll().__posted === id;
    ctx.push({ form: { 'posted_successfully?': posted, errors: null } });
    emitter.write(`<form method="post" action="/contact#${id}" id="${id}" class="${cls}" accept-charset="UTF-8"><input type="hidden" name="form_id" value="${id}">`);
    yield this.liquid.renderer.renderTemplates(this.tpls, ctx, emitter);
    emitter.write('</form>');
    ctx.pop();
  }
});

// Shopify filters used by the sections
engine.registerFilter('default_errors', e => String(e || ''));
engine.registerFilter('asset_url', v => `/assets/${v}`);
engine.registerFilter('image_url', v => (v && typeof v === 'object' ? v.src : v));
const money = c => { const n = Number(c || 0) / 100; return 'AED ' + (Number.isInteger(n) ? n : n.toFixed(2)); };
engine.registerFilter('money', money);
engine.registerFilter('money_without_trailing_zeros', money);
engine.registerFilter('color_to_rgb', hex => {
  const h = String(hex).replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
});

const readJSON = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

function schemaOf(src) {
  const m = src.match(/{%-?\s*schema\s*-?%}([\s\S]*?){%-?\s*endschema\s*-?%}/);
  return m ? JSON.parse(m[1]) : { settings: [], blocks: [] };
}
const defaults = list => Object.fromEntries((list || []).filter(s => s.id).map(s => [s.id, s.default ?? (s.type === 'checkbox' ? false : null)]));

function productObj(handle, products) {
  const p = products[handle];
  if (!p) return null;
  return {
    handle, title: p.title, url: `/products/${handle}`, price: p.price, compare_at_price: p.compare_at_price,
    available: p.available, featured_image: { src: `/assets/${p.image}` },
    selected_or_first_available_variant: { id: p.variant_id, available: p.available }
  };
}

async function renderPage(posted) {
  const tpl = readJSON(process.env.TEMPLATE || 'preview/index.json');
  const products = readJSON('preview/products.json');
  let html = '';
  for (const key of tpl.order) {
    const s = tpl.sections[key];
    const file = path.join(ROOT, 'sections', `${s.type}.liquid`);
    const src = fs.readFileSync(file, 'utf8');
    const schema = schemaOf(src);
    const settings = { ...defaults(schema.settings), ...(s.settings || {}) };
    const blocks = (s.block_order || []).map(id => {
      const b = s.blocks[id];
      const def = (schema.blocks || []).find(x => x.type === b.type) || { settings: [] };
      const bs = { ...defaults(def.settings), ...(b.settings || {}) };
      for (const st of def.settings) if (st.type === 'product') bs[st.id] = bs[st.id] ? productObj(bs[st.id], products) : null;
      return { id: `${key}-${id}`, type: b.type, settings: bs, shopify_attributes: `data-block="${id}"` };
    });
    const section = { id: key, settings, blocks };
    try {
      html += `\n<!-- section: ${s.type} -->\n` + await engine.parseAndRender(src, {
        section, __posted: posted,
        shop: { name: '6to7 Club' },
        linklists: readJSON('preview/menus.json'),
        routes: { root_url: '/', cart_url: '/cart', cart_add_url: '/cart/add', all_products_collection_url: '/collections/all' }
      });
    } catch (e) {
      html += `<pre style="background:#300;color:#fdd;padding:16px;white-space:pre-wrap">${s.type}: ${String(e.message).replace(/</g, '&lt;')}</pre>`;
    }
  }
  return fs.readFileSync(path.join(ROOT, 'preview/shell.html'), 'utf8').replace('<!--SECTIONS-->', html);
}

// live reload: the page reconnects and reloads when any theme file changes
const clients = new Set();
for (const dir of ['sections', 'snippets', 'assets', 'preview']) {
  fs.watch(path.join(ROOT, dir), () => { for (const c of clients) c.write('data: reload\n\n'); });
}

let cartCount = 0;
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/__reload') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
    }
    if (url.pathname === '/cart/add.js' && req.method === 'POST') {
      let body = ''; for await (const ch of req) body += ch;
      const items = (JSON.parse(body || '{}').items || []);
      cartCount += items.reduce((a, i) => a + (i.quantity || 1), 0);
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ items }));
    }
    if (url.pathname === '/cart.js') {
      res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ item_count: cartCount }));
    }
    if (url.pathname.startsWith('/assets/')) {
      const f = path.join(ROOT, 'assets', path.basename(url.pathname));
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      return fs.createReadStream(f).pipe(res);
    }
    if (url.pathname === '/preview/logo.svg') {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); return fs.createReadStream(path.join(ROOT, 'preview/logo.svg')).pipe(res);
    }
    if (url.pathname === '/contact' && req.method === 'POST') {
      let body = ''; for await (const ch of req) body += ch;
      const f = new URLSearchParams(body);
      console.log('sign-up:', f.get('contact[email]'), 'tags:', f.get('contact[tags]'));
      res.writeHead(303, { Location: `/?posted=${encodeURIComponent(f.get('form_id') || '')}#${f.get('form_id')}` }); return res.end();
    }
    if (url.pathname === '/directions') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(fs.readFileSync(path.join(ROOT, 'preview/directions.html'), 'utf8'));
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(await renderPage(url.searchParams.get('posted')));
    }
    res.writeHead(302, { Location: '/' }); res.end();
  } catch (e) {
    res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end(String(e.stack || e));
  }
}).listen(PORT, () => console.log(`6to7 sections preview → http://localhost:${PORT}`));
