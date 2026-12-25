// Prueba de tele + 2 móviles en navegadores reales (Chrome), con cifrado y conexión de verdad.
// Local (por defecto): levanta un broker MQTT en 127.0.0.1:8888 y sirve docs/ en http://127.0.0.1:8090.
// En directo: URL=https://fnha.github.io/plantilla-juegos/ node moviles.mjs   (usa los repetidores públicos)
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const LIVE = !!process.env.URL;
let URL = process.env.URL || 'http://127.0.0.1:8090/';
const out = { pasos: [], errores: [] };
const ok = (paso, bien, extra) => { out.pasos.push({ paso, bien, ...(extra || {}) }); if (!bien) out.errores.push(paso); };
let broker = null, server = null;
if (!LIVE) {
  broker = spawn(process.execPath, [path.join(here, 'broker.js'), '8888'], { stdio: 'ignore' });
  const root = path.join(here, '../docs');
  server = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; const p = path.join(root, f);
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(8090);
  await new Promise(r => setTimeout(r, 800));
}
const init = LIVE ? '' : "window.__MQTT=['ws://127.0.0.1:8888'];";
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (e) { } await sleep(300); } return false; };
try {
  const tvc = await b.newContext({ viewport: { width: 1280, height: 720 } }); const tv = await tvc.newPage();
  await tv.addInitScript(init); if (process.env.EXP) await tv.addInitScript('window.__EXP=' + JSON.stringify(process.env.EXP.split(','))); tv.on('pageerror', e => out.errores.push('tele: ' + e.message));
  await tv.goto(URL + '?prueba=' + Date.now()); await sleep(1500);
  const join = await tv.evaluate(() => window.__JOIN());
  ok('la tele genera el enlace del QR', /#j=/.test(join));
  const P = [];
  for (const seat of [0, 1]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const ph = await c.newPage(); await ph.addInitScript(init);
    ph.on('pageerror', e => out.errores.push('móvil ' + seat + ': ' + e.message));
    const t0 = Date.now(); await ph.goto(URL + join.slice(join.indexOf('#')));
    const con = await until(async () => /Conectado a la tele/.test(await ph.innerText('#pad')));
    ok('móvil ' + seat + ' conecta con la tele', con, { ms: Date.now() - t0 });
    if (con) { await ph.click(`[data-act=pseat][data-i="${seat}"]`); }
    P.push(ph);
  }
  ok('la tele ve los 2 móviles', await until(() => tv.evaluate(() => document.querySelectorAll('.ptag').length === 2)));
  await P[1].screenshot({ path: path.join(here, 'p_lobby.png') });
  await tv.evaluate(() => { document.querySelector('[data-act=mn][data-n="3"]').click(); });
  await tv.evaluate(() => { document.getElementById('ai0').value = '0'; document.getElementById('ai1').value = '0'; document.getElementById('ai2').value = '2'; if (window.__EXP) { UI.menu.opts.exp = window.__EXP; document.getElementById('op_mapa').value = 'esp'; } document.querySelector('[data-act=start]').click(); });
  // sorteo: cada móvil tira cuando le toca
  let tiradas = 0;
  const fin = await until(async () => { const st = await tv.evaluate(() => { const G = window.__G(); return [G.phase, G.ro && !!G.ro.order, (() => { const r = G.ro.rounds[G.ro.rounds.length - 1]; const e = r && r.e.find(x => !x.d); return e ? e.p : -1; })()]; });
    if (st[1]) return true; if (st[2] === 0 || st[2] === 1) { const ph = P[st[2]]; if (await ph.$('[data-act=proll]')) { await ph.click('[data-act=proll]'); tiradas++; await sleep(2500); } } return false; }, 60000);
  ok('el sorteo se hace tirando desde los móviles', fin && tiradas >= 2, { tiradas });
  await tv.screenshot({ path: path.join(here, 't_orden.png') });
  // elegir color, en el orden de los dados
  let eleg = 0; const col = await until(async () => { const k = await tv.evaluate(() => [window.__G().ro.pickI, window.__G().ro.order]); if (k[0] >= 3) return true; const w = k[1][k[0]]; if (w < 2 && await P[w].$('[data-act=ppick]')) { if (!eleg) await P[w].screenshot({ path: path.join(here, 'p_color.png') }); await P[w].click('[data-act=ppick] >> nth=-1'); eleg++; await sleep(500); } return false; }, 30000);
  ok('cada móvil elige su color y no se repiten', col && eleg === 2 && await tv.evaluate(() => { const c = window.__G().players.map(p => p.color); return new Set(c).size === 3 && !c.includes('#8592a8'); }), { eleg });
  await P[0].click('[data-act=pgo]').catch(() => tv.click('[data-act=rogo]'));
  ok('empieza la partida', await until(() => tv.evaluate(() => window.__G().phase === 'play')));
  // --- jugar turnos completos desde los móviles, tocando su mapa y sus botones ---
  const est = () => tv.evaluate(() => { const G = window.__G(), s = G.s; return { ph: G.phase, cur: G.current, sub: s.sub, res: s.res, busy: window.__UI.busy, tc: s.tc, own: s.own }; });
  const pulsa = async (ph, sel) => { const e = await ph.$(sel); if (!e) return false; try { await e.click({ timeout: 1500 }); return true; } catch (x) { return false; } };
  const vistos = new Set(); let conMapa = false, ataques = 0, foto = {};
  await until(async () => { const s = await est(); if (s.ph !== 'play') return true; if (s.busy || s.cur > 1) return false; const ph = P[s.cur]; await sleep(350); const S = await ph.evaluate(() => { const S = window.__PADSTATE(); return S && S.pub ? { cur: S.cur, sub: S.pub.sub, res: S.pub.res, busy: S.busy } : null; });
    if (!S || S.cur !== s.cur || S.busy || S.sub !== s.sub || S.res !== s.res) return false; vistos.add(s.sub); if (process.env.EXP && !foto.x && await ph.$('.xbox')) { foto.x = 1; await ph.evaluate(() => document.querySelector('.xbox').scrollIntoView()); await ph.screenshot({ path: path.join(here, 'p_exp.png') }); const i = await tv.evaluate(p => window.__G().s.tac[p].length, s.cur), oro = await tv.evaluate(p => window.__G().s.oro[p], s.cur); ok('el móvil recibe sus cartas de mando y no las de otros', await ph.evaluate(n => PAD.state.me.tac.length === n && !('tac' in PAD.state.pub), i)); if (await pulsa(ph, '.xbox [data-id^="buy:0"]')) ok('comprar tropas desde el móvil', await until(() => tv.evaluate(([p, o]) => window.__G().s.oro[p] === o - 2, [s.cur, oro]), 3000)); await ph.evaluate(() => { scrollTo(0, 0); document.body.scrollTop = 0; document.documentElement.scrollTop = 0; }); await sleep(400); return false; }
    if (!foto[s.sub]) { foto[s.sub] = 1; await ph.screenshot({ path: path.join(here, 'p_' + s.sub + '.png'), fullPage: true }); }
    if (s.sub === 'ref') { if (await pulsa(ph, '[data-id="cards"]')) return false;
      if (s.res) { if (!conMapa) { // tocar una ficha propia en el mapa del móvil
          const xy = await ph.evaluate(pi => { const S = window.__PADSTATE(), box = document.querySelector('.pm').getBoundingClientRect(); for (const [t, o] of S.pub.own.entries()) { if (o !== pi) continue; const r = document.querySelectorAll('.pm .tk')[t].getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (x > box.x + 15 && x < box.right - 70 && y > box.y + 15 && y < box.bottom - 15) return [x, y, t, S.pub.n[t]]; } return null; }, s.cur);
          if (xy) { await ph.touchscreen.tap(xy[0], xy[1]); conMapa = await until(() => tv.evaluate(([t, n]) => window.__G().s.n[t] === n + 1, [xy[2], xy[3]]), 4000); ok('tocar el mapa del móvil coloca una tropa justo ahí', conMapa); return false; } }
        await pulsa(ph, '[data-x="put"][data-n="0"]'); await pulsa(ph, '.ctl .tchip'); } else await pulsa(ph, '[data-id="go"]'); }
    else if (s.sub === 'atk') { if (ataques % 3 === 2) { ataques++; await pulsa(ph, '[data-id="mov"]'); return false; } if (await ph.evaluate(() => { const V = env(), s = V.s, t = terrs(s, V.pi).filter(t => s.n[t] > 1 && enemyNb(s, t).length).sort((a, b) => s.n[b] - s.n[a])[0]; if (t == null) return false; tapT(t); return true; })) { await sleep(200); await pulsa(ph, '.ctl .tchip'); await sleep(200); if (!foto.vs) { foto.vs = 1; await sleep(900); const vis = await ph.evaluate(() => { const r = document.querySelector('.pm').getBoundingClientRect(), k = SEL.t; if (k < 0) return { ok: false, n: 'sin destino' }; const i = SEL.t, n = PMV.M.names[i], q = document.querySelectorAll('.pm .tk')[i].getBoundingClientRect(); return { ok: q.x > r.x && q.right < r.right && q.y > r.y && q.bottom < r.bottom, n, q: [q.x, q.y], r: [r.x, r.y, r.width, r.height], v: document.querySelector('.pm svg').getAttribute('viewBox') }; }); ok('el mapa del móvil se centra en el territorio elegido', vis.ok, vis); ok('lo atacable se eleva en el móvil y en la tele', await ph.evaluate(() => PMV.lu === 1 && PMV.ls.includes(SEL.t)) && await until(() => tv.evaluate(() => TVV.lu === 1 && TVV.ls.includes(UI.sel.t)), 4000)); await ph.screenshot({ path: path.join(here, 'p_vs.png') }); await tv.screenshot({ path: path.join(here, 't_flecha.png') }); }
        if (ataques === 1 ? await pulsa(ph, '[data-id^="atk:"][data-id$=":3"]') : await pulsa(ph, '[data-id^="atk:"]')) { ataques++; if (ataques === 2) { ok('bombardeo desde el móvil: resultado sin dados', await until(() => tv.evaluate(() => !window.__UI.busy && window.__G().s.rep.startsWith('💥') && !document.getElementById('bat')), 3000)); } if (!foto.bat) { foto.bat = 1; await sleep(1100); await tv.screenshot({ path: path.join(here, 't_batalla.png') }); } } } else await pulsa(ph, '[data-id="mov"]'); }
    else if (s.sub === 'occ') { const rg = await ph.$('.rng'); if (rg && !foto.pv) { foto.pv = 1; const lee = p => p.evaluate(() => { const M = typeof PMV !== 'undefined' && PMV ? PMV : TVV, o = (PAD.state ? PAD.state.pub : G.s).occ, k = i => +M.K[i].querySelector('text').textContent; return [k(o.from), k(o.to)]; });
        const occ = await tv.evaluate(() => window.__G().s.occ), tot = await tv.evaluate(o => window.__G().s.n[o.from] + o.min, occ), q = occ.min + 1; await rg.evaluate((e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, q); await sleep(100); const a = await lee(ph), txt = await ph.evaluate(() => [...document.querySelectorAll('.mvb .mA,.mvb .mB')].map(e => +e.textContent));
        const enTv = (process.env.EXP || '').includes('nieb') || await until(async () => { const b = await lee(tv); return b[0] === tot - q && b[1] === q; }, 4000); ok('vista previa en vivo al arrastrar: móvil, mapa y tele', a[0] === tot - q && a[1] === q && txt[0] === tot - q && txt[1] === q && enTv, { tot, q, a, txt }); await ph.screenshot({ path: path.join(here, 'p_previa.png') }); await tv.screenshot({ path: path.join(here, 't_previa.png') }); await rg.evaluate(e => e.dispatchEvent(new Event('change', { bubbles: true }))); await sleep(300); await pulsa(ph, '.mGo'); ok('avanzan justo las elegidas', await until(() => tv.evaluate(([o, q, t]) => window.__G().s.n[o.to] === q && window.__G().s.n[o.from] === t - q, [occ, q, tot]), 4000)); return false; } await pulsa(ph, '[data-id^="occ:"]'); } else if (s.sub === 'fort') await pulsa(ph, '[data-id="fin"]');
    return s.tc[0] >= 2 && s.tc[1] >= 2; }, 240000);
  const e2 = await est(); ok('dos turnos completos jugados desde cada móvil', e2.ph !== 'play' || (e2.tc[0] >= 2 && e2.tc[1] >= 2), { fases: [...vistos], ataques, turnos: e2.tc });
  await tv.screenshot({ path: path.join(here, 't_juego.png') });
  // recargar un móvil: vuelve a su sitio solo
  await P[0].reload(); ok('un móvil que se recarga vuelve a su jugador', await until(() => P[0].evaluate(() => { const S = window.__PADSTATE(); return !!(S && S.me && S.me.mis && document.querySelector('.pm .tk')); }), 20000));
  // emoji desde el móvil
  await P[1].click('[data-act=pemo]'); await P[1].click('[data-act=pe][data-e="👏"]');
  ok('el emoji del móvil sale en la tele', await until(() => tv.evaluate(() => !!document.querySelector('.emo')), 8000));
  // privacidad: cada móvil recibe su misión y sus cartas, y de los demás solo cuántas cartas tienen
  await sleep(6000); const real = await tv.evaluate(() => { const s = window.__G().s; return { m: s.mis, c: s.cards }; });
  const st0 = await P[0].evaluate(() => window.__PADSTATE()), st1 = await P[1].evaluate(() => window.__PADSTATE());
  const J = JSON.stringify, limpio = s => !('mis' in s.pub) && !('cards' in s.pub) && !('deck' in s.pub);
  ok('cada móvil ve solo su misión y sus cartas', J(st0.me.cards) === J(real.c[0]) && J(st1.me.cards) === J(real.c[1]) && J(st0.me.mis) !== J(st1.me.mis) && limpio(st0) && limpio(st1));
  // recargar la tele: la partida sigue y los móviles vuelven
  const fase = await tv.evaluate(() => [window.__G().phase, window.__BUILD, !!localStorage.getItem('fronteras-partida'), window.__UI.modal]); out.pasos.push({ paso: 'antes de recargar', fase }); if (fase[0] === 'over') { console.log(JSON.stringify(out, null, 1)); console.log('✅ tele y móviles funcionan (la partida acabó antes de probar la recarga)'); await b.close(); if (broker) broker.kill(); process.exit(out.errores.length ? 1 : 0); }
  await tv.reload(); await sleep(1200); await until(async () => await tv.evaluate(() => !!window.__G()) || await pulsa(tv, '[data-act=continue]'), 15000); ok('la tele se recarga y continúa la partida con los móviles', await until(() => tv.evaluate(() => window.__G() && window.__G().phase !== 'order' && document.querySelectorAll('.plr small').length >= 3), 20000));
} catch (e) { out.errores.push('excepción: ' + e.message); }
await b.close(); if (broker) broker.kill(); if (server) server.close();
console.log(JSON.stringify(out, null, 1));
console.log(out.errores.length ? '❌ ' + out.errores.length + ' fallos' : '✅ tele y móviles funcionan');
process.exit(out.errores.length ? 1 : 0);
