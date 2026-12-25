# Dračí maják

Hra pro Android tablet, ve které dítě zhruba od šesti let trénuje pozornost: vydržet, nenechat se vyrušit, počkat a pamatovat si. Dráček hlídá maják a jeho plamen sílí, když se hráč soustředí. Celá hra je česky, mluví, funguje bez internetu a nic nikam neposílá.

![Domovská obrazovka hry](docs/nahled.png)

Složka je samostatný projekt a s aplikací v kořeni repozitáře nesdílí žádný kód.

## Instalace na tablet

1. V tabletu otevřete v prohlížeči soubor [`release/draci-majak.apk`](release/draci-majak.apk) a stáhněte ho.
2. Klepněte na stažený soubor. Android se zeptá, jestli smí prohlížeč instalovat aplikace. Povolte to jen pro tuto instalaci a potom zase vypněte.
3. Google Play Protect může upozornit na neznámého vývojáře, protože aplikace není z obchodu.
4. Hlas: v Nastavení tabletu vyhledejte „Převod textu na řeč“ a stáhněte češtinu. Ve hře to ověříte v části Pro rodiče → Nastavení → Zkouška hlasu. Bez hlasu se věty ukazují jako titulky.

Vyžaduje Android 7 nebo novější. Jediné oprávnění jsou vibrace. Hru lze také spustit jako jeden soubor [`dist/index.html`](dist/index.html) v Chromu.

Do části pro rodiče vede zámek vpravo nahoře (příklad z násobilky). Je tam přehled, denní limit, výběr her, průvodce a záloha postupu.

## Co se trénuje

| Hra | Dovednost |
|---|---|
| Noční hlídka | dlouhé soustředění, neskočit na lákadlo |
| Dračí let | brzda: reagovat jen na správný signál, včas se zastavit |
| Hudební jeskyně | pracovní paměť, i pozpátku |
| Přístav pokladů | přepínání pravidel |
| Korálová zahrada | systematické hledání mezi podobnými |
| Šepot moře | pozornost sluchem, oči mohou odpočívat |
| Dalekohled | pohled střídavě na plakát a na tablet; zapíná rodič |

Racek Rušil prolétá hrami jako rušivý podnět. Kdo si ho nevšímá, udělal správnou věc.

**Tichá hlídka** je časovač na skutečnou práci mimo tablet, například na úkol. Když ji dítě zvládne samo, příště je o minutu delší. Když ne, o minutu se zkrátí.

Pro Dalekohled vytiskněte [plakát](docs/plakat-dalekohled.pdf) na A4 a pověste asi tři metry od dítěte. Pokud je dítě v péči zrakového specialisty, zeptejte se nejdřív jeho.

## Jak fungují úrovně

- Každá hra má 20 úrovní. S úrovní roste délka soustředění, počet rušivých podnětů a náročnost.
- Mise dává vždy aspoň jednu hvězdu. Dvě hvězdy (přesnost od 78 %) otevřou další úroveň. Tři hvězdy (od 92 %) dvakrát za sebou znamenají Dračí skok o úroveň navíc.
- Úroveň nikdy neklesá. Když se nedaří, hra úlohu tiše usnadní a po úspěchu pomoc zase ubere.
- Zkušenosti zvyšují hodnost strážce. Na úrovních 3, 8, 13, 19 a 26 přijde Velká bouře a po ní dráček vyroste.
- Denní výprava má tři mise a mezi nimi přestávky s pohledem do dálky. Za každou výpravu přibude hvězda do souhvězdí. Vynechaný den nic neruší.
- Dále je tu 24 tvorů do alba a krámek s ozdobami za perly. Nic se nekupuje za peníze.

Denní limit je na začátku 20 minut. Rozehraná výprava se vždy dohraje.

## Co hra neumí

- Není to zdravotnický prostředek ani léčba a nenahrazuje zrakový trénink.
- Děti se v podobných hrách spolehlivě zlepšují v tom, co hrají. Přenos do školy je v dosavadních studiích malý nebo neprokázaný. Proto je součástí Tichá hlídka u skutečné práce a průvodce pro rodiče.
- Hodnota „nejdelší soustředění“ je nejdelší úsek mise bez přehlédnutí a unáhlené reakce. Není to norma ani diagnostický údaj.

## Vývoj

```bash
npm ci
npm run build        # dist/index.html, jeden soubor bez závislostí
npm run typecheck
npm test             # pravidla úrovní, odměn a ukládání
npm run qa           # automatičtí hráči odehrají všechny hry a projdou obrazovky
npm run assets       # plakát a ikony
KEYSTORE=/cesta/klic.jks KEYPASS=heslo npm run apk
npm run qa:apk       # obsah APK a hra z něj proti napodobenému mostu do Androidu
```

Pravidla postupu jsou v `src/core/logic.ts`, hry v `src/games`, kresby v `src/art`. Obrázky, zvuky i hudba vznikají v kódu.

Podpisový klíč do repozitáře nepatří. APK podepsané jiným klíčem nejde nainstalovat přes stávající, nejdřív je nutné hru odinstalovat. Postup předtím uložte v části Pro rodiče → Záloha.

Testy běží v počítačovém prohlížeči. Zkoušku na skutečném tabletu nenahrazují.

Písmo Baloo 2 je pod licencí SIL Open Font License 1.1.
