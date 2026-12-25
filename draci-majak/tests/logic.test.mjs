import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../build/logic.mjs';
const M = (q, focus = 20) => ({ hit: 10, miss: 0, fa: 0, cr: 0, quality: q, focus, rt: 0.6, rtsd: 0.1, q1: q, q2: q });
const T = Date.UTC(2030, 0, 7, 12), DAY = 864e5;

test('obtížnost roste plynule a bez neplatných hodnot', () => {
  for (const g of L.GAMES) for (let l = 1; l <= 20; l += 0.4) for (const v of Object.values(L.levels[g](l))) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${g} ${l}`);
  for (let l = 1; l < 20; l++) {
    assert.ok(L.levels.hlidka(l + 1).dur >= L.levels.hlidka(l).dur);
    assert.ok(L.levels.hlidka(l + 1).window <= L.levels.hlidka(l).window);
    assert.ok(L.levels.let(l + 1).gap <= L.levels.let(l).gap);
    assert.ok(L.levels.jeskyne(l + 1).len >= L.levels.jeskyne(l).len);
    assert.ok(L.levels.trideni(l + 1).limit <= L.levels.trideni(l).limit);
    assert.ok(L.levels.koraly(l + 1).set >= L.levels.koraly(l).set);
    assert.ok(L.levels.sepot(l + 1).dur >= L.levels.sepot(l).dur);
  }
  assert.equal(L.levels.hlidka(1).dur, 50); assert.equal(L.levels.hlidka(20).dur, 240); assert.equal(L.levels.jeskyne(20).len, 7);
});
test('náhodné ťukání ani nicnedělání nestačí na postup', () => {
  const all = [...Array(8)].map((_, i) => ({ t: i, k: 'hit' })).concat([...Array(4)].map((_, i) => ({ t: i, k: 'fa' })));
  const none = [...Array(8)].map((_, i) => ({ t: i, k: 'miss' })).concat([...Array(4)].map((_, i) => ({ t: i, k: 'cr' })));
  assert.equal(L.starsFor(L.quality(all)), 1); assert.equal(L.starsFor(L.quality(none)), 1); assert.equal(L.quality([]), 0);
});
test('nejdelší soustředění měří úsek mezi výpadky', () => {
  assert.equal(L.longestFocus([{ t: 10, k: 'miss' }, { t: 12, k: 'hit' }, { t: 45, k: 'fa' }], 60), 35);
  assert.equal(L.longestFocus([], 60), 60);
  const m = L.measure([{ t: 5, k: 'hit', rt: 1 }, { t: 40, k: 'miss' }], 60); assert.equal(m.q1, 1); assert.equal(m.q2, 0); assert.equal(m.focus, 40);
});
test('dvě hvězdy posouvají, jedna nechá stát, úroveň nikdy neklesá', () => {
  const s = L.newState(T); let o = L.applyRun(s, 'let', 1, M(0.8), 50, { now: T });
  assert.equal(o.stars, 2); assert.ok(o.levelUp); assert.equal(s.games.let.level, 2);
  for (let i = 0; i < 3; i++) o = L.applyRun(s, 'let', 2, M(0.5), 50, { now: T });
  assert.equal(s.games.let.level, 2); assert.ok(o.wind); assert.equal(L.assistOf(s.games.let), 2); assert.ok(o.xp > 0 && o.pearls > 0, 'úsilí se odměňuje vždy');
  assert.ok(L.effective(s.games.let) >= 1);
  L.applyRun(s, 'let', 2, M(0.8), 50, { now: T }); assert.equal(L.assistOf(s.games.let), 0);
});
test('dvakrát tři hvězdy = dračí skok; strop úrovně drží', () => {
  const s = L.newState(T); L.applyRun(s, 'koraly', 1, M(1), 50); const o = L.applyRun(s, 'koraly', 2, M(1), 50); assert.ok(o.jump); assert.equal(s.games.koraly.level, 4);
  for (let i = 0; i < 40; i++) L.applyRun(s, 'koraly', s.games.koraly.level, M(1), 50);
  assert.equal(s.games.koraly.level, 20); assert.ok(['koraly0', 'koraly1', 'koraly2', 'koraly3'].every(c => s.creatures.includes(c)));
  assert.equal(new Set(s.creatures).size, s.creatures.length);
});
test('opakování staré úrovně neposouvá a dává méně zkušeností', () => {
  const s = L.newState(T); L.applyRun(s, 'let', 1, M(0.95), 50); const x = L.applyRun(s, 'let', 1, M(0.95), 50); assert.equal(s.games.let.level, 2); assert.ok(!x.levelUp); assert.ok(x.xp < 32);
});
test('denní výprava střídá ostrovy a pokrývá tři dovednosti', () => {
  const s = L.newState(T); const seen = new Set();
  for (let d = 0; d < 4; d++) {
    const now = T + d * DAY; L.rollDay(s, now); assert.equal(s.voyage.list.length, 3);
    for (const grp of Object.values(L.GROUPS)) assert.equal(s.voyage.list.filter(g => grp.includes(g)).length, 1);
    s.voyage.list.slice().forEach((g, i) => { seen.add(g); const o = L.applyRun(s, g, s.games[g].level, M(0.85), 60, { now: now + i * 1000, voyage: true }); assert.equal(o.voyageDone, i === 2); });
    assert.equal(L.openChest(s).pearls > 0, true); assert.equal(L.openChest(s).pearls, 0, 'truhla jen jednou');
  }
  assert.equal(seen.size, 6);
});
test('souhvězdí snese vynechané dny', () => {
  const s = L.newState(T); let c = 0;
  for (const d of [0, 1, 9, 30, 31]) { L.rollDay(s, T + d * DAY); s.voyage.done = 3; c += L.openChest(s).constellation ? 1 : 0; }
  assert.equal(c, 1); assert.equal(s.sky.total, 1); assert.equal(s.sky.count, 0);
});
test('bouře: dráček roste až po zkoušce, neúspěch nic nebere', () => {
  const s = L.newState(T); assert.ok(!L.stormReady(s)); s.xp = 400; assert.ok(L.stormReady(s)); const p = s.pearls;
  assert.equal(L.stormResult(s, 1), false); assert.equal(s.dragon.stage, 0); assert.equal(s.pearls, p); assert.equal(L.stormResult(s, 2), true); assert.equal(s.dragon.stage, 1);
});
test('první den: hráč postoupí jako strážce hned po první výpravě', () => {
  const s = L.newState(T); L.rollDay(s, T); for (const g of [...s.voyage.list]) L.applyRun(s, g, 1, M(0.85), 60, { now: T, voyage: true });
  assert.ok(L.keeper(s.xp).n >= 2);
});
test('tempo: osm týdnů denní hry nevyčerpá obsah, ale vede k dospělému drakovi', () => {
  const s = L.newState(T); let day = 0;
  for (; day < 56; day++) { L.rollDay(s, T + day * DAY); s.voyage.list.slice().forEach((g, i) => L.applyRun(s, g, s.games[g].level, M(i === day % 3 && day % 2 ? 0.7 : 0.85), 90, { now: T + day * DAY + i, voyage: true })); L.openChest(s); if (L.stormReady(s)) L.stormResult(s, 2); }
  assert.ok(s.dragon.stage >= 4, 'stage ' + s.dragon.stage); const lv = L.GROUPS.mysl.concat(L.GROUPS.brzda, L.GROUPS.hlidani).map(g => s.games[g].level); assert.ok(Math.min(...lv) >= 12, lv.join());
});
test('časovač domácí práce se přizpůsobuje', () => {
  const s = L.newState(T); assert.equal(L.timerResult(s, 5, 'sam', T).next, 6); assert.equal(L.timerResult(s, 6, 'pomoc', T).next, 6); assert.equal(L.timerResult(s, 6, 'ne', T).next, 5);
  for (let i = 0; i < 30; i++) L.timerResult(s, s.timer.min, 'sam', T); assert.equal(s.timer.min, 25);
});
test('denní limit a přídavek rodiče', () => {
  const s = L.newState(T); L.rollDay(s, T); s.day.ms = 20 * 60000; assert.equal(L.minutesLeft(s), 0); s.day.extra = 10; assert.equal(L.minutesLeft(s), 10); s.settings.limit = 0; assert.equal(L.minutesLeft(s), Infinity);
  L.rollDay(s, T + DAY); assert.equal(s.day.ms, 0); assert.equal(s.day.extra, 0);
});
test('krámek', () => {
  const s = L.newState(T); assert.equal(L.buyOrWear(s, 'hat:pirat'), 'poor'); s.pearls = 100; assert.equal(L.buyOrWear(s, 'hat:pirat'), 'bought'); assert.equal(s.pearls, 20); assert.equal(s.dragon.hat, 'pirat'); assert.equal(L.buyOrWear(s, 'hat:none'), 'worn'); assert.equal(L.buyOrWear(s, 'hat:pirat'), 'worn'); assert.equal(s.pearls, 20);
});
test('záloha: poškozená data hru nerozbijí a platná přežijí beze změny', () => {
  for (const x of [null, 1, 'x', {}, { v: 1 }, { v: 1, games: { let: { level: 999, best: { 50: 3, a: 2 } } }, runs: [{}], dragon: { name: '<b>' }, xp: 'NaN' }]) { const s = L.sanitize(x, T); assert.ok(s.games.let.level <= 20 && s.xp === 0 && s.dragon.name === 'Jiskra'); }
  const s = L.newState(T); L.rollDay(s, T); L.applyRun(s, 'hlidka', 1, M(0.9), 50, { now: T, voyage: true }); L.timerResult(s, 5, 'sam', T); s.intro = true; assert.deepEqual(L.sanitize(JSON.parse(JSON.stringify(s)), T), s);
});
test('plakát: každý řádek obsahuje všechny symboly právě jednou', () => { for (const r of L.POSTER) assert.equal(new Set(r).size, 6); for (let c = 0; c < 6; c++) assert.ok(new Set(L.POSTER.map(r => r[c])).size >= 3); });
