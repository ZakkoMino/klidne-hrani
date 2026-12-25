// Pravidla hry bez jakékoli závislosti na prohlížeči – testuje tests/logic.test.mjs.
export type GameId = 'hlidka' | 'let' | 'jeskyne' | 'trideni' | 'koraly' | 'sepot' | 'dalekohled';
export const GAMES: GameId[] = ['hlidka', 'let', 'jeskyne', 'trideni', 'koraly', 'sepot', 'dalekohled'];
export const MAX_LEVEL = 20;
const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const cur = (l: number, a: number, b: number, from = 1, to = MAX_LEVEL) => a + (b - a) * cl((l - from) / (to - from), 0, 1);

// ---------------------------------------------------------------- obtížnost
export type Rule = 'barva' | 'tvar' | 'vzor';
export type ListenMode = 'najdi' | 'vyska' | 'po' | 'stejny';
/** `l` může být desetinné: pomocný vítr obtížnost jemně snižuje, zobrazená úroveň zůstává. */
export const levels = {
  hlidka: (l: number) => ({ dur: Math.round(cur(l, 50, 240) / 5) * 5, window: cur(l, 9.5, 5.6), gapMin: cur(l, 2.6, 1.5), gapMax: cur(l, 4.6, 7), max: l < 4 ? 1 : l < 11 ? 2 : 3, pirates: l < 2 ? 0 : cur(l, 0.2, 0.42, 2), hold: 0.95, radius: cur(l, 128, 84), faint: cur(l, 0.8, 0.38), gull: l < 6 ? 0 : cur(l, 24, 13, 6), fog: l < 10 ? 0 : cur(l, 0.25, 0.6, 10) }),
  let: (l: number) => ({ dur: Math.round(cur(l, 50, 130) / 5) * 5, gap: cur(l, 1.95, 0.98), travel: cur(l, 4.6, 2.7), friends: cur(l, 0.2, 0.34), change: l < 5 ? 0 : cur(l, 0.1, 0.22, 5), changeAt: cur(l, 0.3, 0.5, 5), alike: l >= 8, gull: l < 7 ? 0 : cur(l, 22, 12, 7) }),
  jeskyne: (l: number) => ({ rounds: 6, nodes: Math.round(cur(l, 5, 9, 1, 15)), len: Math.floor(cur(l, 2, 7.2)), back: l < 6 ? 0 : l < 12 ? 2 : 3, beat: cur(l, 0.78, 0.44), sparks: l >= 9, delay: l < 14 ? 0 : cur(l, 1.2, 3, 14) }),
  trideni: (l: number) => ({ count: Math.round(cur(l, 16, 44)), limit: cur(l, 7, 2.4), rules: (l < 2 ? ['barva'] : l < 3 ? ['tvar'] : l < 11 ? ['barva', 'tvar'] : ['barva', 'tvar', 'vzor']) as Rule[], block: l < 3 ? 99 : l < 4 ? 8 : l < 7 ? 6 : l < 10 ? 4 : l < 14 ? 3 : 2, random: l >= 14, conflict: cur(l, 0.35, 0.8), gull: l < 8 ? 0 : cur(l, 22, 13, 8) }),
  koraly: (l: number) => ({ rounds: Math.round(cur(l, 5, 7)), set: Math.round(cur(l, 9, 28)), targets: Math.round(cur(l, 2, 5)), kinds: l < 9 ? 1 : l < 16 ? 2 : 3, similar: l < 4 ? 0 : l < 8 ? 1 : 2, drift: l < 6 ? 0 : cur(l, 6, 24, 6), hide: l >= 12, time: cur(l, 32, 22), gull: l < 7 ? 0 : 1 }),
  sepot: (l: number) => ({ dur: Math.round(cur(l, 55, 180) / 5) * 5, mode: (l < 5 ? 'najdi' : l < 10 ? 'vyska' : l < 15 ? 'po' : 'stejny') as ListenMode, gap: cur(l, 3, 1.9), kinds: l < 3 ? 2 : l < 8 ? 3 : 4, waves: cur(l, 0.25, 0.7) }),
  dalekohled: (l: number) => ({ rounds: Math.round(cur(l, 6, 10)), seq: l < 6 ? 1 : l < 13 ? 2 : 3, options: l < 4 ? 4 : 6 }),
};

// ---------------------------------------------------------------- měření
export type EvKind = 'hit' | 'miss' | 'fa' | 'cr';
export interface Ev { t: number; k: EvKind; rt?: number }
export interface Measures { hit: number; miss: number; fa: number; cr: number; quality: number; focus: number; rt: number; rtsd: number; q1: number; q2: number }
export function quality(ev: Ev[]): number {
  const n = (k: EvKind) => ev.filter(e => e.k === k).length;
  const go = n('hit') + n('miss'), no = n('fa') + n('cr');
  if (!go && !no) return 0;
  if (!go) return n('cr') / no;
  const h = n('hit') / go;
  return no ? 0.6 * h + 0.4 * (n('cr') / no) : h;
}
/** Nejdelší souvislý úsek (s) bez přehlédnutí a bez unáhlené reakce. */
export function longestFocus(ev: Ev[], dur: number): number {
  let last = 0, best = 0;
  for (const e of [...ev].sort((a, b) => a.t - b.t)) if (e.k === 'miss' || e.k === 'fa') { best = Math.max(best, e.t - last); last = e.t; }
  return Math.max(best, dur - last);
}
export function measure(ev: Ev[], dur: number): Measures {
  const n = (k: EvKind) => ev.filter(e => e.k === k).length;
  const r = ev.filter(e => e.k === 'hit' && e.rt != null).map(e => e.rt!);
  const m = r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0;
  const sd = r.length > 1 ? Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)) : 0;
  return { hit: n('hit'), miss: n('miss'), fa: n('fa'), cr: n('cr'), quality: quality(ev), focus: Math.round(longestFocus(ev, dur)), rt: m, rtsd: sd, q1: quality(ev.filter(e => e.t < dur / 2)), q2: quality(ev.filter(e => e.t >= dur / 2)) };
}
export const starsFor = (q: number): 1 | 2 | 3 => (q >= 0.92 ? 3 : q >= 0.78 ? 2 : 1);

// ---------------------------------------------------------------- stav
export interface GameState { level: number; best: Record<number, number>; runs: number; low: number; ace: number; last: number; focus: number }
export interface RunRec { ts: number; d: string; g: GameId; l: number; s: number; q: number; dur: number; focus: number; rt: number; rtsd: number; q1: number; q2: number; hit: number; miss: number; fa: number; cr: number; assist: number }
export interface TimerRec { ts: number; d: string; min: number; how: 'sam' | 'pomoc' | 'ne' }
export interface Settings { limit: number; music: boolean; sfx: boolean; voice: boolean; calm: boolean; poster: boolean }
export interface State {
  v: 1; created: number; savedAt: number; intro: boolean;
  dragon: { name: string; color: 'smaragd' | 'ohen' | 'safir' | 'ametyst'; stage: number; hat: string; neck: string; flame: string };
  paint: string; xp: number; pearls: number; owned: string[]; creatures: string[]; fresh: string[];
  games: Record<GameId, GameState>;
  voyage: { d: string; list: GameId[]; done: number; chest: boolean };
  sky: { count: number; total: number; last: string };
  day: { d: string; ms: number; extra: number };
  timer: { min: number; recs: TimerRec[] };
  runs: RunRec[]; seen: Record<string, boolean>; settings: Settings;
}
const emptyGame = (): GameState => ({ level: 1, best: {}, runs: 0, low: 0, ace: 0, last: 0, focus: 0 });
export function newState(now = Date.now()): State {
  return {
    v: 1, created: now, savedAt: now, intro: false,
    dragon: { name: 'Jiskra', color: 'smaragd', stage: 0, hat: 'none', neck: 'none', flame: 'zlaty' },
    paint: 'cervena', xp: 0, pearls: 0, owned: ['hat:none', 'neck:none', 'flame:zlaty', 'paint:cervena'], creatures: [], fresh: [],
    games: Object.fromEntries(GAMES.map(g => [g, emptyGame()])) as Record<GameId, GameState>,
    voyage: { d: '', list: [], done: 0, chest: false }, sky: { count: 0, total: 0, last: '' }, day: { d: '', ms: 0, extra: 0 },
    timer: { min: 5, recs: [] }, runs: [], seen: {},
    settings: { limit: 20, music: true, sfx: true, voice: true, calm: false, poster: false },
  };
}
export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Načte cizí/starší data bezpečně: co nesedí, nahradí výchozí hodnotou. */
export function sanitize(raw: unknown, now = Date.now()): State {
  const b = newState(now);
  if (!raw || typeof raw !== 'object' || (raw as State).v !== 1) return b;
  const r = raw as Partial<State>, num = (v: unknown, d: number, lo = 0, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? cl(v, lo, hi) : d);
  const strs = (v: unknown, d: string[]) => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 300) as string[] : d);
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  b.created = num(r.created, b.created, 0, 1e14); b.savedAt = num(r.savedAt, b.savedAt, 0, 1e14); b.intro = !!r.intro;
  if (r.dragon && typeof r.dragon === 'object') {
    const q = r.dragon, s = (v: unknown, d: string) => (typeof v === 'string' && /^[\p{L}_]{1,16}$/u.test(v) ? v : d);
    b.dragon = { name: s(q.name, 'Jiskra'), color: (['smaragd', 'ohen', 'safir', 'ametyst'] as const).find(c => c === q.color) ?? 'smaragd', stage: Math.round(num(q.stage, 0, 0, 5)), hat: s(q.hat, 'none'), neck: s(q.neck, 'none'), flame: s(q.flame, 'zlaty') };
  }
  if (typeof r.paint === 'string') b.paint = r.paint.slice(0, 16);
  b.xp = Math.round(num(r.xp, 0)); b.pearls = Math.round(num(r.pearls, 0));
  b.owned = [...new Set([...b.owned, ...strs(r.owned, [])])]; b.creatures = strs(r.creatures, []); b.fresh = strs(r.fresh, []);
  for (const g of GAMES) {
    const q = r.games?.[g]; if (!q) continue;
    const best: Record<number, number> = {};
    for (const [k, v] of Object.entries(q.best ?? {})) if (+k >= 1 && +k <= MAX_LEVEL) best[+k] = Math.round(num(v, 0, 0, 3));
    b.games[g] = { level: Math.round(num(q.level, 1, 1, MAX_LEVEL)), best, runs: num(q.runs, 0), low: num(q.low, 0), ace: num(q.ace, 0), last: num(q.last, 0, 0, 1e14), focus: num(q.focus, 0) };
  }
  if (r.voyage) b.voyage = { d: String(r.voyage.d ?? ''), list: strs(r.voyage.list, []).filter(x => GAMES.includes(x as GameId)) as GameId[], done: num(r.voyage.done, 0, 0, 9), chest: !!r.voyage.chest };
  if (r.sky) b.sky = { count: num(r.sky.count, 0, 0, 4), total: num(r.sky.total, 0), last: String(r.sky.last ?? '') };
  if (r.day) b.day = { d: String(r.day.d ?? ''), ms: num(r.day.ms, 0), extra: num(r.day.extra, 0) };
  if (r.timer) b.timer = { min: Math.round(num(r.timer.min, 5, 3, 25)), recs: (Array.isArray(r.timer.recs) ? r.timer.recs : []).filter(x => x && typeof x.ts === 'number' && ['sam', 'pomoc', 'ne'].includes(x.how)).map(x => ({ ts: x.ts, d: String(x.d).slice(0, 10), min: num(x.min, 5, 1, 60), how: x.how })).slice(-200) };
  b.runs = (Array.isArray(r.runs) ? r.runs : []).filter(x => x && GAMES.includes(x.g) && typeof x.ts === 'number').map(x => ({ ts: x.ts, d: String(x.d).slice(0, 10), g: x.g, l: num(x.l, 1, 1, 20), s: num(x.s, 1, 1, 3), q: num(x.q, 0, 0, 1), dur: num(x.dur, 0), focus: num(x.focus, 0), rt: num(x.rt, 0), rtsd: num(x.rtsd, 0), q1: num(x.q1, 0, 0, 1), q2: num(x.q2, 0, 0, 1), hit: num(x.hit, 0), miss: num(x.miss, 0), fa: num(x.fa, 0), cr: num(x.cr, 0), assist: num(x.assist, 0) })).slice(-600);
  if (r.seen && typeof r.seen === 'object') for (const [k, v] of Object.entries(r.seen)) if (v === true) b.seen[k] = true;
  if (r.settings) { const s = r.settings, d = b.settings; b.settings = { limit: num(s.limit, 20, 0, 60), music: bool(s.music, d.music), sfx: bool(s.sfx, d.sfx), voice: bool(s.voice, d.voice), calm: bool(s.calm, d.calm), poster: bool(s.poster, d.poster) }; }
  return b;
}

// ---------------------------------------------------------------- strážce (celková úroveň)
export const xpFor = (n: number) => 90 + 22 * (n - 1);
export function keeper(xp: number): { n: number; into: number; need: number } {
  let n = 1, r = xp;
  while (r >= xpFor(n) && n < 60) { r -= xpFor(n); n++; }
  return { n, into: r, need: xpFor(n) };
}
export const RANKS: [number, string][] = [[1, 'Plavčík'], [4, 'Námořník'], [7, 'Lodivod'], [11, 'Strážce světla'], [15, 'Kapitán'], [20, 'Dračí jezdec'], [26, 'Admirál'], [32, 'Dračí mistr']];
export const rank = (n: number) => RANKS.filter(r => r[0] <= n).pop()![1];
/** Od které úrovně strážce čeká Velká bouře (zkouška), po níž dráček vyroste. */
export const STORMS = [3, 8, 13, 19, 26];
export const stormReady = (s: State) => s.dragon.stage < 5 && keeper(s.xp).n >= STORMS[s.dragon.stage];
export const nextStorm = (s: State) => (s.dragon.stage < 5 ? STORMS[s.dragon.stage] : 0);
export const stormLevel = (s: State) => cl(3 + s.dragon.stage * 3, 3, 16);

// ---------------------------------------------------------------- pomocný vítr
/** 0 = plná obtížnost; po opakované jedné hvězdě se úkol skrytě zjemní, číslo úrovně neklesá. */
export const assistOf = (g: GameState) => (g.low >= 3 ? 2 : g.low >= 2 ? 1.2 : 0);
export const effective = (g: GameState, level = g.level) => Math.max(1, level - (level === g.level ? assistOf(g) : 0));

// ---------------------------------------------------------------- denní výprava
export const GROUPS: Record<'mysl' | 'brzda' | 'hlidani', GameId[]> = { mysl: ['jeskyne', 'koraly'], brzda: ['let', 'trideni'], hlidani: ['hlidka', 'sepot'] };
export function planVoyage(s: State): GameId[] {
  if (!s.runs.length) return ['hlidka', 'let', 'jeskyne'];
  const pick = (a: GameId[]) => [...a].sort((x, y) => s.games[x].last - s.games[y].last)[0];
  return [pick(GROUPS.brzda), pick(GROUPS.mysl), pick(GROUPS.hlidani)];
}
export function rollDay(s: State, now = Date.now()): void {
  const d = dayKey(now);
  if (s.day.d !== d) s.day = { d, ms: 0, extra: 0 };
  if (s.voyage.d !== d) s.voyage = { d, list: planVoyage(s), done: 0, chest: false };
}
export const minutesLeft = (s: State) => (s.settings.limit ? Math.max(0, s.settings.limit + s.day.extra - s.day.ms / 60000) : Infinity);

// ---------------------------------------------------------------- vyhodnocení mise
export const CREATURE_LEVELS = [3, 7, 12, 20];
export interface Outcome { stars: 1 | 2 | 3; levelUp: boolean; jump: boolean; level: number; wind: boolean; xp: number; pearls: number; keeperFrom: number; keeperTo: number; rankUp: string | null; creatures: string[]; record: boolean; prevFocus: number; focus: number; improved: boolean; storm: boolean; voyageStep: boolean; voyageDone: boolean }
export function applyRun(s: State, g: GameId, level: number, m: Measures, dur: number, o: { now?: number; voyage?: boolean } = {}): Outcome {
  const now = o.now ?? Date.now(), gs = s.games[g], stars = starsFor(m.quality), current = level === gs.level, k0 = keeper(s.xp).n;
  const assist = current ? assistOf(gs) : 0, before = gs.best[level] ?? 0, wasReady = stormReady(s);
  gs.runs++; gs.last = now; gs.best[level] = Math.max(before, stars);
  let levelUp = false, jump = false, wind = false;
  const from = gs.level;
  if (current) {
    if (stars === 1) { gs.low++; gs.ace = 0; wind = assistOf(gs) > 0; }
    else {
      gs.low = 0; gs.ace = stars === 3 ? gs.ace + 1 : 0;
      if (gs.level < MAX_LEVEL) { levelUp = true; gs.level++; if (gs.ace >= 2 && gs.level < MAX_LEVEL) { gs.level++; gs.ace = 0; jump = true; } }
    }
  }
  const record = m.focus > gs.focus && gs.runs > 1 && m.focus >= 10, prevFocus = gs.focus;
  gs.focus = Math.max(gs.focus, m.focus);
  // Odměna je za úsilí i přesnost; opakování starých úrovní dává méně, ale nikdy nulu.
  const improved = stars > before && before > 0;
  let xp = 20 + stars * 8 + level * 2 + (record ? 12 : 0) + (improved ? 8 : 0);
  if (!current && !improved) xp = Math.round(xp * 0.5);
  let pearls = stars * 4 + (record ? 4 : 0);
  const creatures: string[] = [];
  CREATURE_LEVELS.forEach((need, i) => { const id = g + i; if (g !== 'dalekohled' && !s.creatures.includes(id) && ((need < MAX_LEVEL && gs.level >= need) || (need === MAX_LEVEL && (gs.best[MAX_LEVEL] ?? 0) >= 2))) { s.creatures.push(id); s.fresh.push(id); creatures.push(id); } });
  let voyageStep = false, voyageDone = false;
  if (o.voyage && s.voyage.list[s.voyage.done] === g) { s.voyage.done++; voyageStep = true; voyageDone = s.voyage.done >= s.voyage.list.length; if (voyageDone) xp += 25; }
  s.xp += xp; s.pearls += pearls;
  s.runs.push({ ts: now, d: dayKey(now), g, l: level, s: stars, q: +m.quality.toFixed(3), dur: Math.round(dur), focus: m.focus, rt: +m.rt.toFixed(3), rtsd: +m.rtsd.toFixed(3), q1: +m.q1.toFixed(3), q2: +m.q2.toFixed(3), hit: m.hit, miss: m.miss, fa: m.fa, cr: m.cr, assist });
  if (s.runs.length > 600) s.runs.splice(0, s.runs.length - 600);
  const k1 = keeper(s.xp).n;
  return { stars, levelUp, jump, level: gs.level, wind, xp, pearls, keeperFrom: k0, keeperTo: k1, rankUp: rank(k1) !== rank(k0) ? rank(k1) : null, creatures, record, prevFocus, focus: m.focus, improved, storm: !wasReady && stormReady(s), voyageStep, voyageDone: voyageDone && from >= 0 };
}
/** Truhla za denní výpravu. Souhvězdí se skládá z výprav v libovolných dnech – vynechaný den nic neruší. */
export function openChest(s: State): { pearls: number; constellation: boolean } {
  if (s.voyage.chest || s.voyage.done < s.voyage.list.length || !s.voyage.list.length) return { pearls: 0, constellation: false };
  s.voyage.chest = true;
  let pearls = 20, constellation = false;
  if (s.sky.last !== s.voyage.d) { s.sky.last = s.voyage.d; s.sky.count++; if (s.sky.count >= 5) { s.sky.count = 0; s.sky.total++; constellation = true; pearls += 60; } }
  s.pearls += pearls;
  return { pearls, constellation };
}
export function stormResult(s: State, stars: number): boolean {
  if (!stormReady(s) || stars < 2) return false;
  s.dragon.stage++; s.pearls += 40; s.xp += 40; return true;
}
export function timerResult(s: State, min: number, how: TimerRec['how'], now = Date.now()): { pearls: number; next: number } {
  s.timer.recs.push({ ts: now, d: dayKey(now), min, how });
  if (s.timer.recs.length > 200) s.timer.recs.shift();
  const pearls = how === 'sam' ? min + 5 : how === 'pomoc' ? Math.ceil(min / 2) + 3 : 0;
  if (how !== 'ne') s.xp += min * (how === 'sam' ? 5 : 3);
  s.pearls += pearls;
  if (min >= s.timer.min || how === 'ne') s.timer.min = cl(how === 'sam' ? min + 1 : how === 'ne' ? min - 1 : s.timer.min, 3, 25);
  return { pearls, next: s.timer.min };
}
export interface Item { id: string; kind: 'hat' | 'neck' | 'flame' | 'paint'; key: string; name: string; price: number }
const it = (kind: Item['kind'], key: string, name: string, price: number): Item => ({ id: `${kind}:${key}`, kind, key, name, price });
export const ITEMS: Item[] = [
  it('hat', 'none', 'Bez čepice', 0), it('hat', 'namornik', 'Námořnická čapka', 30), it('hat', 'kulich', 'Kulich', 45), it('hat', 'potapec', 'Potápěčské brýle', 60), it('hat', 'pirat', 'Pirátský klobouk', 80), it('hat', 'sluchatka', 'Sluchátka', 100), it('hat', 'kapitan', 'Kapitánská čepice', 130), it('hat', 'carodej', 'Kouzelný klobouk', 170), it('hat', 'koruna', 'Královská koruna', 260),
  it('neck', 'none', 'Bez ozdoby', 0), it('neck', 'motylek', 'Motýlek', 35), it('neck', 'sala', 'Šála', 50), it('neck', 'kompas', 'Kompas', 90), it('neck', 'medaile', 'Medaile', 150),
  it('flame', 'zlaty', 'Zlatý plamen', 0), it('flame', 'modry', 'Modrý plamen', 60), it('flame', 'zeleny', 'Zelený plamen', 80), it('flame', 'ruzovy', 'Růžový plamen', 80), it('flame', 'fialovy', 'Fialový plamen', 110), it('flame', 'duhovy', 'Duhový plamen', 200),
  it('paint', 'cervena', 'Červený maják', 0), it('paint', 'modra', 'Modrý maják', 70), it('paint', 'zelena', 'Zelený maják', 70), it('paint', 'fialova', 'Fialový maják', 90), it('paint', 'duhova', 'Duhový maják', 180), it('paint', 'zlata', 'Zlatý maják', 240),
];
export function buyOrWear(s: State, id: string): 'worn' | 'bought' | 'poor' {
  const item = ITEMS.find(i => i.id === id); if (!item) return 'poor';
  let r: 'worn' | 'bought' = 'worn';
  if (!s.owned.includes(id)) { if (s.pearls < item.price) return 'poor'; s.pearls -= item.price; s.owned.push(id); r = 'bought'; }
  if (item.kind === 'paint') s.paint = item.key; else s.dragon[item.kind] = item.key;
  return r;
}
// ---------------------------------------------------------------- plakát pro Dalekohled
export const POSTER_ROWS = ['ryba', 'krab', 'zelva', 'velryba'] as const;
export const POSTER_SYMBOLS = ['hvezda', 'srdce', 'kotva', 'klic', 'mesic', 'vlnka'] as const;
export type PSymbol = (typeof POSTER_SYMBOLS)[number];
/** Pevné rozložení plakátu 4 řady × 6 sloupců – musí se shodovat s tištěným PDF. */
export const POSTER: PSymbol[][] = [
  ['klic', 'hvezda', 'vlnka', 'srdce', 'kotva', 'mesic'],
  ['srdce', 'mesic', 'klic', 'kotva', 'hvezda', 'vlnka'],
  ['vlnka', 'kotva', 'srdce', 'mesic', 'klic', 'hvezda'],
  ['mesic', 'klic', 'hvezda', 'vlnka', 'srdce', 'kotva'],
];
/** Denní cíl, který dítě vidí: kolik úrovní chybí k dalšímu tvorovi. */
export function nextCreature(s: State, g: GameId): { index: number; level: number; left: number } | null {
  for (let i = 0; i < 4; i++) if (!s.creatures.includes(g + i) && g !== 'dalekohled') return { index: i, level: CREATURE_LEVELS[i], left: Math.max(1, CREATURE_LEVELS[i] - s.games[g].level) };
  return null;
}
