// Prohlížečové ověření: automatičtí hráči odehrají každou minihru, projdou se všechny obrazovky.
// Spuštění: node scripts/qa.mjs [hry|pruchod|vse] [--shots]
import { createRequire } from 'node:module';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), what = process.argv[2] ?? 'vse', shots = process.argv.includes('--shots');
if (shots && !existsSync(`${root}/qa`)) mkdirSync(`${root}/qa`);
const browser = await pw.chromium.launch(); const errors = []; let checks = 0;
const ok = (c, m) => { checks++; if (!c) { errors.push(m); console.log('  CHYBA', m); } };
async function page(w = 1280, h = 800) {
  const p = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage(); p.on('pageerror', e => errors.push('JS: ' + e.message)); p.on('console', m => m.type() === 'error' && errors.push('konzole: ' + m.text()));
  p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) errors.push('síťový požadavek: ' + r.url()); });
  await p.goto(`file://${root}/dist/index.html#qa`); await p.waitForFunction(() => window.qa?.getScene()); await p.evaluate(() => { const s = qa.logic.newState(); s.intro = true; s.seen = { home: true, map: true, timer: true }; s.settings.voice = false; qa.replace(s); qa.home(); }); return p;
}
/** Hráč uvnitř stránky: 'dobry' reaguje správně, 'spam' ťuká na všechno, 'nic' nedělá nic. */
const bot = async ([id, level, mode, storm]) => {
  const s = qa.st(); s.games[id].level = Math.max(level, s.games[id].level); if (storm) qa.playStorm(); else qa.play(id, { level }); const sc = qa.getScene(), m = sc.mini, W = qa.S.W; sc.count();
  const up = m.update.bind(m); let acc = 0; const spam = mode === 'spam';
  const act = {
    hlidka: () => { const q = m.ships.find(x => x.state === 'in' && (spam || !x.pirate) && m.t - x.born > 0.4); if (q) { m.tap(q.x, q.y - 24 * q.s, 1); m.drag(q.x, q.y - 20 * q.s, 1); } else { const pi = m.ships.filter(x => x.state === 'in'); const spot = [[330, 330], [700, 330], [1000, 330], [330, 760], [800, 760], [1150, 760]].sort((a, b) => Math.min(9e3, ...pi.map(s => Math.hypot(s.x - b[0], s.y - b[1]))) - Math.min(9e3, ...pi.map(s => Math.hypot(s.x - a[0], s.y - a[1]))))[0]; m.touching = true; m.drag(spot[0], spot[1], 1); } },
    let: () => { const o = m.obs.find(x => x.state === 'fly' && x.x < W - 60 && (spam || (x.kind === 'led' && (!x.change || x.changed)))); if (o) m.tap(o.x, o.y, 1); },
    jeskyne: () => { if (m.phase === 'go') { const n = m.nodes[spam ? Math.floor(Math.random() * m.nodes.length) : m.seq[m.at]]; m.tap(n.x, n.y, 1); } },
    trideni: () => { const it = m.items[m.i]; if (it && m.state === 'in' && m.pauseRule <= 0) { const side = spam ? Math.random() < 0.5 ? 0 : 1 : it.side; m.tap(m.cx(side), 640, 1); } },
    koraly: () => { const f = m.fish.find(x => !x.found && (spam || x.target >= 0)); if (f && m.phase === 'play') m.tap(f.x, f.y, 1); },
    sepot: () => { const c = m.cues[m.idx - 1]; if (c && c.state === 0 && m.t - c.at > 0.35 && (spam || c.target)) m.tap(600, 400, 1); },
    dalekohled: () => { if (m.phase === 'ask') { const a = m.ask[m.at], k = spam ? 0 : m.opts.indexOf(qa.logic.POSTER[a.r][a.c]), q = m.pos(k); m.tap(q.x, q.y, 1); } },
  }[id];
  m.update = dt => { up(dt); acc += dt; if (mode !== 'nic' && acc > 0.22) { acc = 0; act(); } };
  qa.S.speed = 80; const t0 = performance.now(); while (!m.over && performance.now() - t0 < 45000) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 200)); qa.S.speed = 1;
  const M = qa.logic.measure(m.ev, m.t); return { over: m.over, stars: qa.logic.starsFor(M.quality), ...M, t: Math.round(m.t), level: s.games[id].level };
};
if (what !== 'pruchod') {
  const jobs = []; for (const g of ['hlidka', 'let', 'jeskyne', 'trideni', 'koraly', 'sepot', 'dalekohled']) { for (const l of [1, 5, 10, 15, 20]) jobs.push([g, l, 'dobry']); jobs.push([g, 6, 'spam'], [g, 6, 'nic']); }
  const run = async () => { const p = await page(800, 500); while (jobs.length) { const j = jobs.shift(); if (j[0] === 'jeskyne' || j[0] === 'koraly' || j[0] === 'dalekohled' ? j[2] === 'nic' && j[0] !== 'koraly' : false) continue; const r = await p.evaluate(bot, j); const line = `${j[0]} ú${j[1]} ${j[2]}: ${r.stars}★ q=${r.quality.toFixed(2)} hit ${r.hit} miss ${r.miss} fa ${r.fa} cr ${r.cr} focus ${r.focus}s z ${r.t}s`; console.log(line); ok(r.over, line + ' – nedohráno'); ok(j[2] === 'dobry' ? r.stars === 3 : r.stars === 1, line + ' – nečekané hvězdy'); } await p.context().close(); };
  await Promise.all([run(), run(), run()]);
}
if (what !== 'hry') {
  const p = await page(); const S = async n => { if (shots) await p.screenshot({ path: `${root}/qa/${n}.png` }); }, w = t => p.waitForTimeout(t), text = () => p.evaluate(() => document.getElementById('ui').innerText);
  // celá denní výprava od prvního ťuknutí po truhlu
  await p.click('.voy .big.go'); 
  for (let i = 0; i < 3; i++) {
    const id = await p.evaluate(() => qa.getScene().id); await p.waitForSelector('.brief .go'); const r = await p.evaluate(async ([id, src]) => { const s = qa.getScene(); const play = qa.play; let res; const f = eval('(' + src + ')'); qa.play = () => {}; res = await f([id, qa.st().games[id].level, 'dobry']); qa.play = play; return res; }, [id, bot.toString()]);
    ok(r.stars === 3, `výprava ${id}`); await p.waitForSelector('.result .go', { timeout: 8000 }); await w(1700); await S(`vysledek-${i}`); await p.click('.result .big.go');
    if (i < 2) { await w(200); ok(await p.evaluate(() => 'dur' in qa.getScene()), 'po misi následuje přestávka'); await p.evaluate(() => { qa.S.speed = 30; }); await w(250); await S(`prestavka-${i}`); await p.waitForSelector('.center', { timeout: 15000 }); await p.evaluate(() => { qa.S.speed = 1; }); await p.click('.center', { force: true }); }
  }
  await w(400); ok((await text()).includes('Truhla'), 'truhla'); await p.mouse.click(794, 560); await w(1200); await S('truhla'); ok(await p.evaluate(() => qa.st().sky.count === 1 && qa.st().voyage.chest && qa.st().pearls >= 20), 'odměna z truhly'); await p.click('.chestmsg .big'); await w(600); await S('domov-hotovo'); ok((await text()).includes('Výprava hotová'), 'domov po výpravě');
  // uložení přežije nové načtení
  const before = await p.evaluate(() => JSON.stringify(qa.st().games)); await p.reload(); await p.waitForFunction(() => window.qa?.getScene()); ok(before === (await p.evaluate(() => JSON.stringify(qa.st().games))), 'postup přežije restart'); await w(300);
  // pauza zastaví čas i ve hře; konec mise nic nezapíše
  const runs = await p.evaluate(() => qa.st().runs.length); await p.evaluate(() => { qa.play('let'); qa.getScene().count(); qa.S.speed = 6; }); await w(1500); await p.evaluate(() => { qa.S.speed = 1; }); await p.click('.round.pause'); const t1 = await p.evaluate(() => qa.getScene().mini.t); await w(500); ok(t1 === (await p.evaluate(() => qa.getScene().mini.t)) && t1 > 0, 'pauza zastaví hru'); await S('pauza'); await p.click('.panel .soft'); await w(200); ok(runs === (await p.evaluate(() => qa.st().runs.length)), 'přerušená mise se nepočítá'); ok(await p.isVisible('.nav'), 'po ukončení domů');
  // systémové Zpět: hra → pauza, mapa → domů, domov → ven
  await p.evaluate(() => { qa.play('let'); }); ok(await p.evaluate(() => window.__back()), 'zpět ve hře'); ok(await p.isVisible('.panel'), 'zpět = pauza'); await p.click('.panel .soft'); ok((await p.evaluate(() => window.__back())) === false, 'zpět z domova pouští ven');
  // bohatší stav pro ostatní obrazovky
  await p.evaluate(() => { const s = qa.st(), L = qa.logic, D = 864e5, now = Date.now(); s.runs = []; for (let d = 18; d >= 0; d--) { if (d % 6 === 4) continue; const t = now - d * D; L.GAMES.slice(0, 6).filter((_, i) => (i + d) % 2).forEach((g, i) => { const q = 0.72 + ((d * 7 + i * 13) % 27) / 100; L.applyRun(s, g, s.games[g].level, { hit: 20, miss: 2, fa: 1, cr: 6, quality: q, focus: 22 + (18 - d) * 3 + ((i * 17 + d * 5) % 19), rt: 0.7, rtsd: 0.2, q1: Math.min(1, q + 0.05), q2: q - 0.03 }, 80, { now: t + i * 1000 }); }); if (d % 2) L.timerResult(s, s.timer.min, d % 5 ? 'sam' : 'pomoc', t); } s.pearls = 190; s.sky = { count: 3, total: 2, last: '' }; s.dragon.stage = 1; s.owned.push('hat:pirat'); s.dragon.hat = 'pirat'; qa.replace(s); qa.home(); });
  await w(500); await S('domov-boure'); ok(await p.isVisible('.big.storm'), 'nabídne se bouře');
  const st0 = await p.evaluate(() => qa.st().dragon.stage); const sr = await p.evaluate(bot, ['hlidka', 6, 'dobry', true]); ok(sr.stars >= 2, `bouře zvládnuta ${JSON.stringify(sr)}`); await w(2600); await S('boure-konec'); ok((await p.evaluate(() => qa.st().dragon.stage)) === st0 + 1, 'dráček vyrostl'); await p.click('.stormend .big');
  await w(300); await p.click('.navb:nth-child(1)'); await w(500); await S('mapa'); await p.mouse.click(218, 250); await p.waitForSelector('.isleP'); await S('ostrov'); await p.click('.isleP .x'); await p.click('.back');
  await p.click('.navb:nth-child(2)'); await w(300); await S('album'); await p.click('.acard:nth-child(1)'); await w(300); await S('album-detail'); await p.click('.panel .x'); await p.click('.back');
  await p.click('.navb:nth-child(3)'); await w(300); await S('kramek'); const pe = await p.evaluate(() => qa.st().pearls); await p.click('.good:nth-child(3)'); await w(300); ok((await p.evaluate(() => qa.st().pearls)) === pe - 45, 'nákup odečte perly'); await p.click('.tab:nth-child(2)'); await w(200); await S('kramek-ozdoby'); await p.click('.back');
  await p.click('.navb:nth-child(4)'); await w(300); await S('ticha'); const mn = await p.evaluate(() => qa.st().timer.min); await p.click('.tcard .big'); await w(500); await S('ticha-bezi'); await p.evaluate(() => { qa.getScene().t0 -= 60 * 60000; }); await p.waitForSelector('.ask .big'); await S('ticha-konec'); await p.click('.ask .big'); await w(500); await S('ticha-odmena'); ok((await p.evaluate(() => qa.st().timer.min)) === Math.min(25, mn + 1), 'hlídka se prodlouží o minutu'); await p.click('.stormend .big');
  await p.click('.round.small'); await w(200); await S('brana'); const q = (await p.textContent('.panel p')).match(/(\d+) × (\d+)/); for (const d of String(q[1] * q[2])) await p.click(`.key:text-is("${d}")`); await p.waitForSelector('.tiles'); await w(300); await S('rodice'); await p.hover('.plot svg'); ok(await p.isVisible('.tip'), 'graf má popisek'); await p.evaluate(() => { document.querySelector('.pbody').scrollTop = 520; }); await w(100); await S('rodice2');
  for (const [i, n] of [[2, 'nastaveni'], [3, 'pruvodce'], [4, 'zaloha']]) { await p.click(`.ptabs .tab:nth-child(${i})`); await w(150); await S(n); ok(await p.evaluate(() => { const b = document.querySelector('.pbody'); return b.scrollWidth <= b.clientWidth + 1; }), `${n} nepřetéká`); }
  // záloha a obnova
  const code = await p.evaluate(() => document.querySelector('.code').value), xp = await p.evaluate(() => qa.st().xp); await p.click('.danger'); await p.click('.panel .danger'); await w(300); ok((await p.evaluate(() => qa.st().xp)) === 0, 'smazání'); await S('uvod'); await p.evaluate(() => qa.parents('zaloha')); await p.fill('.code:not([readonly])', code); await p.click('.pbody > .soft:nth-of-type(2)'); await p.click('.panel .danger'); await w(300); ok((await p.evaluate(() => qa.st().xp)) === xp, 'obnova ze zálohy');
  // denní limit
  await p.evaluate(() => { qa.st().day.ms = 60 * 60000; qa.st().voyage.done = 0; qa.st().voyage.chest = false; qa.home(); }); await w(300); ok((await text()).includes('Dnes už stačí') && !(await p.isVisible('.voy .big')), 'po limitu se nehraje'); await S('spi');
  // jiné poměry stran tabletů a telefon
  for (const [a, b] of [[1024, 768], [1340, 800], [2000, 1200], [844, 390]]) { const o = await page(a, b); await o.waitForTimeout(250); const bad = await o.evaluate(() => [...document.querySelectorAll('#ui button')].filter(e => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length); ok(!bad, `${a}×${b}: tlačítka mimo displej`); if (shots) await o.screenshot({ path: `${root}/qa/pomer-${a}.png` }); await o.context().close(); }
  const nav = await p.evaluate(async () => { const out = {}; for (const k of ['zvon', 'velryba', 'buben', 'zaba', 'sova', 'vysoky', 'hluboky']) { const d = await qa.renderListen(k); let m = 0, z = 0, e = 0; for (let i = 0; i < d.length; i++) { m = Math.max(m, Math.abs(d[i])); e += d[i] * d[i]; if (i && d[i - 1] < 0 !== d[i] < 0) z++; } out[k] = { peak: +m.toFixed(2), rms: +Math.sqrt(e / d.length).toFixed(3), zc: Math.round(z / 2 / 2) }; } return out; }); console.log('zvuky', JSON.stringify(nav)); for (const [k, v] of Object.entries(nav)) ok(v.peak > 0.08 && v.peak <= 1, `zvuk ${k} má slyšitelnou úroveň`);
}
await browser.close(); console.log(`${checks} kontrol, ${errors.length} chyb`); if (errors.length) { console.log([...new Set(errors)].join('\n')); process.exit(1); }
