// Ověří hotové APK bez zařízení: obsah balíčku a hru z něj spuštěnou proti napodobenému mostu MainActivity.Bridge.
// Nenahrazuje zkoušku na skutečném tabletu (hlas, vibrace, celá obrazovka, výkon).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), apk = `${root}/release/draci-majak.apk`, bad = []; let n = 0;
const ok = (c, m) => { n++; console.log(c ? 'ok   ' : 'CHYBA', m); if (!c) bad.push(m); };
const html = execFileSync('unzip', ['-p', apk, 'assets/index.html'], { maxBuffer: 1 << 24 }), info = execFileSync('aapt', ['dump', 'badging', apk]).toString();
ok(html.equals(readFileSync(`${root}/dist/index.html`)), 'APK obsahuje aktuální sestavení hry');
ok(!info.includes('android.permission.INTERNET') && (info.match(/uses-permission/g) ?? []).length === 1, 'jediné oprávnění jsou vibrace');
ok(info.includes("application-label:'Dračí maják'") && info.includes("targetSdkVersion:'34'"), 'název a cílová verze');
mkdirSync(`${root}/build/apk-qa`, { recursive: true }); writeFileSync(`${root}/build/apk-qa/index.html`, html);
const b = await pw.chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true }), p = await c.newPage(), store = { v: '' }, said = [];
p.on('pageerror', e => bad.push('JS: ' + e.message)); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) bad.push('síť: ' + r.url()); });
await p.exposeFunction('__said', t => { said.push(t); }); await p.exposeFunction('__saved', j => { store.v = j; });
const boot = async () => {
  await p.addInitScript(v => { let id = 0; localStorage.clear(); window.DraciMajak = { speak(t) { const k = ++id; window.__said(t); setTimeout(() => { if (k === id) window.__voiceDone(); }, 60); }, stop() { id++; }, voiceState: () => 'čeština připravena', save(j) { window.__last = j; window.__saved(j); }, load: () => window.__last ?? v, vibrate() {} }; }, store.v);
  await p.goto(`file://${root}/build/apk-qa/index.html#qa`); await p.waitForFunction(() => window.qa?.getScene());
};
await boot(); await p.waitForTimeout(300);
// úvod tak, jak ho projde dítě: vybrat vejce, vysedět ho podržením prstu, pojmenovat, rozsvítit maják
await p.tap('.splash .go'); await p.waitForTimeout(200); await p.touchscreen.tap(735, 600); await p.waitForTimeout(300); await p.mouse.move(640, 520); await p.mouse.down(); await p.waitForTimeout(5400); await p.mouse.up();
await p.waitForSelector('.nameb'); await p.tap('.nameb:nth-child(2)'); await p.tap('.names .go'); await p.waitForSelector('.nav', { timeout: 6000 }).catch(() => {});
ok(await p.isVisible('.nav'), 'úvod dojde až na domovskou obrazovku'); ok(said.length > 0, `mluví přes Android (${said.length} vět)`);
await p.evaluate(() => { qa.st().pearls = 77; qa.play('let'); }); await p.waitForSelector('.brief .go'); ok(await p.evaluate(() => window.__back() === true), 'Zpět ve hře zůstává v aplikaci'); ok(await p.isVisible('.panel'), 'Zpět = pauza');
await p.evaluate(() => { qa.home(); qa.play('let'); qa.getScene().count(); }); await p.waitForTimeout(300);
await p.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => window.__hid ?? false, configurable: true }); window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); window.__hid = false; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(200);
ok(await p.isVisible('.panel'), 'odchod na pozadí hru pozastaví'); ok(JSON.parse(store.v).pearls === 77, 'stav uložen do Androidu');
await boot(); ok(await p.evaluate(() => qa.st().pearls === 77), 'stav po restartu načten z Androidu, i když je webové úložiště prázdné'); await p.waitForTimeout(500);
await b.close(); console.log(`${n} kontrol, ${bad.length} chyb`); if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
