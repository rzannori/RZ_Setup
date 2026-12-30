const { test, expect } = require('@playwright/test');
const { modello, file, modelli } = require('./finto');
const importa = async (p, f) => { await p.setInputFiles('#f_jeti', f); await p.click('[data-a=doimport]'); };
const DOVE = { gen: 'modello', rif: 'modello', ele: 'setup', bfly: 'setup', note: 'modello', cdg: 'setup', esc: 'setup' };
const apri = async (p, s) => { await p.click(`#rail [data-v=${DOVE[s] || 'radio'}]`); if (await p.locator(`.chips [data-v=${s}]`).count()) await p.click(`.chips [data-v=${s}]`); await expect(p.locator(`section[data-s=${s}]`)).toBeVisible(); await tutto(p); };
/* Set Up: apre le caselle «Scrivi a mano» di tutta la pagina */
const mano = async p => { const b = p.locator('[data-a=mano][aria-pressed=false]'); await p.evaluate(() => { for (let b; (b = document.querySelector('[data-a=mano][aria-pressed=false]'));) b.click(); }); await expect(b).toHaveCount(0); await tutto(p); };
/* apre tutti gli elenchi richiudibili della pagina */
const tutto = p => p.evaluate(() => { const b = document.querySelector('.tutto'); if (b && b.textContent === 'Apri tutto') b.click(); });
const salva = async p => { await p.click('[data-a=salva]'); await expect(p.locator('#salva')).toBeHidden(); };
const csv = (name, txt) => ({ name, mimeType: 'text/csv', buffer: Buffer.from('\ufeff' + txt) });
const HB = 'data;ora;id_modello;modello;peso_g;cdg_mm;anteriore_g;posteriore_g;uid\r\n', HE = 'data;ora;id_modello;modello;superficie;R_mm;max_sx_mm;max_dx_mm;diff_max_mm;min_sx_mm;min_dx_mm;diff_min_mm;zero_dx_sx_mm;uid\r\n';
const db = p => p.evaluate(() => JSON.parse(localStorage.getItem('rzSetup')));
let errs;
test.beforeEach(async ({ page }) => { errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text())); await page.goto('./'); });
test.afterEach(() => expect(errs).toEqual([]));

test('importa: aggancia il modello di modelli.json e legge cp1252', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await importa(page, file());
  await expect(page.locator('h1')).toHaveText('Prova 1'); expect(page.url()).toContain('?m=mtest1');
  let t = ''; for (const b of await page.locator('.chips button').evaluateAll(l => l.map(x => x.dataset.v))) { await apri(page, b); t += await page.locator('#app').textContent(); }
  for (const x of ['Alettone 1', '-45%', 'Velocità', 'Temp. à', 'sopra 60,5 °C', 'L1 Freno', 'oltre il limite']) expect(t).toContain(x);
});
test('reimporta: i dati radio cambiano, nomi e note restano', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await importa(page, file()); await apri(page, 'servi');
  await page.click('[data-k="servo:257"]'); await page.fill('#e_n', 'Alettone sinistro'); await page.fill('#e_t', 'squadretta 12 mm'); await page.click('[data-a=saveedit]');
  await apri(page, 'note');
  await page.fill('#testo', 'baricentro ok'); await salva(page);
  const prima = (await db(page)).cards.mtest1.manuale;
  await page.setInputFiles('#f_jeti', file({ centro: -9 }));
  await expect(page.locator('.diff li')).toHaveCount(1); await expect(page.locator('.diff li')).toHaveText(/Centro: 7 → -9/);
  await page.click('[data-a=doimport]'); await page.reload(); await apri(page, 'servi');
  const c = (await db(page)).cards.mtest1; expect(c.manuale).toEqual(prima); expect(c.jeti.servos[0].mid).toBe(-9);
  const r = page.locator('tr', { has: page.locator('[data-k="servo:257"]') }); await expect(r).toContainText('Alettone sinistro'); await expect(r).toContainText('squadretta 12 mm'); await expect(r.locator('+ tr')).toContainText('-9');
  await apri(page, 'note'); await expect(page.locator('#testo')).toHaveValue('baricentro ok');
});
test('una nota resta anche se la voce sparisce dal file', async ({ page }) => {
  await importa(page, file()); await apri(page, 'servi'); await page.click('[data-k="servo:267"]'); await page.fill('#e_t', 'servo nuovo'); await page.click('[data-a=saveedit]');
  await importa(page, file({ servi: modello().Servos.Data.slice(0, 2) }));
  await apri(page, 'lost'); await expect(page.locator('section[data-s=lost]')).toContainText('servo nuovo');
});
test('scheda nata dal file, poi collegata al modello, con le note', async ({ page }) => {
  await importa(page, file()); await apri(page, 'note'); await page.fill('#testo', 'nota'); await salva(page); expect(Object.keys((await db(page)).cards)[0]).toMatch(/^rzs/);
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await apri(page, 'gen'); await page.click('[data-a=azioni]'); await page.click('[data-a=link]'); await expect(page.locator('#l_m')).toHaveValue('mtest1'); await page.click('[data-a=dolink]');
  const d = await db(page); expect(Object.keys(d.cards)).toEqual(['mtest1']); expect(d.cards.mtest1.manuale.testo).toBe('nota');
});
test('niente numeri di serie salvati', async ({ page }) => { await importa(page, file()); const s = JSON.stringify(await db(page)); expect(s).not.toContain('987654321'); expect(s).not.toContain('123454321') });
test('testi con HTML restano testo; file sbagliato rifiutato', async ({ page }) => {
  await importa(page, file({ nome: '<img src=x onerror=alert(1)>', logico: '<b id=male>x</b>' })); await expect(page.locator('#male')).toHaveCount(0); await expect(page.locator('main img')).toHaveCount(0);
  await page.setInputFiles('#f_jeti', { name: 'altro.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await expect(page.locator('#msg')).toContainText('Non importato');
});
test('backup: vince la scheda più recente', async ({ page }) => {
  await importa(page, file()); const vecchio = await db(page); await apri(page, 'note'); await page.waitForTimeout(5); await page.fill('#testo', 'nuovo'); await salva(page);
  const bak = o => ({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'rz-setup-backup', ...o })) });
  await page.setInputFiles('#f_bak', bak(vecchio)); const id = Object.keys(vecchio.cards)[0]; expect((await db(page)).cards[id].manuale.testo).toBe('nuovo');
  const buono = await db(page); await page.evaluate(() => localStorage.clear()); await page.reload(); await page.setInputFiles('#f_bak', bak(buono)); expect((await db(page)).cards[id].manuale.testo).toBe('nuovo');
});
test('link ?m= e uso offline; modello sconosciuto spiegato', async ({ page, context }) => {
  await importa(page, file()); const u = page.url(); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500);
  await context.setOffline(true); await page.goto(u); await expect(page.locator('h1')).toHaveText('PROVA 1');
  await page.goto('./?m=boh'); await expect(page.locator('h1')).toHaveText('Modello non trovato');
});
test('sullo schermo del telefono la pagina non scorre di lato', async ({ page }) => {
  const w = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth); expect(await w()).toBeLessThanOrEqual(0); await importa(page, file());
  for (const s of ['modello', 'setup', 'radio']) { await page.click(`#rail [data-v=${s}]`); for (const b of await page.locator('.chips button').evaluateAll(l => l.map(x => x.dataset.v))) { await page.click(`.chips [data-v=${b}]`); expect(await w(), b).toBeLessThanOrEqual(0); } }
});

test('la scheda nasce dalla bilancia, poi radio e RZ Angle la completano', async ({ page }) => {
  await importa(page, csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n09/11/2026;9:05;;PROVA 1;1510;98,25;905;605;hub-2\r\n'));
  const id = Object.keys((await db(page)).cards)[0]; await expect(page.locator('section[data-s=cdg] .big')).toContainText('98,25');
  for (const s of ['gen', 'cdg', 'esc', 'bfly', 'rif', 'ele', 'note', 'servi']) await apri(page, s);
  await importa(page, file());
  await importa(page, csv('escursioni.csv', HE + '10/11/2026;11:00;;PROVA 1;Alettoni;50;12,5;12;-0,5;-8;-8,2;0,2;0;angle-1\r\n'));
  const d = await db(page); expect(Object.keys(d.cards)).toEqual([id]); const c = d.cards[id];
  expect(c.jeti.name).toBe('PROVA 1'); expect(c.misure.cdg.map(x => x.cdg)).toEqual([98.25, 96.5]); expect(c.misure.esc[0]).toMatchObject({ suS: 12.5, giuD: -8.2 });
});
test('le stesse misure non si ripetono e resta lo storico', async ({ page }) => {
  const r1 = '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n', r2 = '31/10/2026;10:00;;PROVA 1;1490;95;890;600;hub-0\r\n';
  await importa(page, csv('bilancia.csv', HB + r1)); await importa(page, csv('bilancia.csv', HB + r1 + r2));
  const c = Object.values((await db(page)).cards)[0]; expect(c.misure.cdg.map(x => x.cdg)).toEqual([96.5, 95]);
  await page.click('details.old summary'); await expect(page.locator('details.old tbody tr')).toHaveCount(1);
});
test('progetto: dice quanto e da che parte è spostato il baricentro', async ({ page }) => {
  await importa(page, csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n')); await apri(page, 'rif');
  await page.fill('#rif_cdg', '95'); await page.locator('#rif_cdg').press('Tab'); await expect(page.locator('#rif_tol')).toBeFocused(); await page.fill('#rif_tol', '1'); await salva(page); await apri(page, 'cdg');
  await expect(page.locator('section[data-s=cdg]')).toContainText('! +1,5 mm più indietro'); await expect(page.locator('section[data-s=cdg]')).toContainText('95 ± 1 mm');
});
test('nome diverso: lo chiede una volta e poi lo ricorda; togliendolo richiede', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await page.setInputFiles('#f_jeti', file({ nome: 'XYZ' })); await expect(page.locator('#t0')).toHaveValue(''); await page.selectOption('#t0', 'mtest2'); await page.click('[data-a=doimport]');
  await page.goto('./'); await page.setInputFiles('#f_jeti', file({ nome: 'XYZ' })); await expect(page.locator('#t0')).toHaveValue('mtest2'); await page.click('[data-a=doimport]');
  await apri(page, 'gen'); await page.click('[data-a=azioni]'); await page.click('[data-a=alias]'); await page.click('[data-a=delalias]'); expect((await db(page)).cards.mtest2.alias).toEqual([]);
});
test('un modello eliminato nelle altre app non ricompare da solo', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await page.setInputFiles('#f_jeti', csv('bilancia.csv', HB + '02/11/2026;10:00;mvia;Vecchio;1500;96;900;600;hub-9\r\n'));
  await expect(page.locator('#t0')).toHaveValue('!'); await page.click('[data-a=doimport]'); expect((await db(page)).cards).toEqual({});
});
test('a mano: scheda nuova, elettronica, note e foto; il file radio non le tocca', async ({ page }) => {
  await page.selectOption('#scegli', '+'); await page.fill('#n_n', 'Prova 1'); await page.click('[data-a=docreate]');
  await apri(page, 'ele'); await page.fill('#ele_motore', 'Motore X'); await salva(page); await apri(page, 'note'); await page.fill('#testo', 'Cambiare cerniera'); await salva(page);
  await apri(page, 'gen'); await page.setInputFiles('#f_foto', 'icons/icon-192.png'); await expect(page.locator('img.foto')).toBeVisible(); expect(Object.values((await db(page)).cards)[0].foto).toBe(''); await salva(page);
  const [a] = Object.values((await db(page)).cards); await importa(page, file()); await page.reload(); const [b] = Object.values((await db(page)).cards);
  expect(b.manuale).toEqual(a.manuale); expect(b.manuale.ele.motore).toBe('Motore X'); expect(b.manuale.testo).toBe('Cambiare cerniera'); expect(b.foto).toBe(a.foto); expect(b.jeti).toBeTruthy();
});
test('una misura esclusa resta esclusa anche reimportando, e si può riammettere', async ({ page }) => {
  const f = csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n09/11/2026;9:05;;PROVA 1;1510;200;905;605;hub-2\r\n'), big = page.locator('section[data-s=cdg] .big');
  await importa(page, f); await expect(big).toContainText('200'); await page.click('[data-a=excl]'); await expect(big).toContainText('96,5'); await salva(page);
  await importa(page, f); await expect(big).toContainText('96,5');
  await page.click('details.old summary'); await page.click('details.old [data-a=excl]'); await expect(big).toContainText('200');
});
test('un solo pulsante: elenco, radio e bilancia insieme; in elenco solo le schede', async ({ page }) => {
  await page.setInputFiles('#f_jeti', [file(), csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n'), modelli]); await page.click('[data-a=doimport]');
  const d = await db(page); expect(Object.keys(d.cards)).toEqual(['mtest1']); expect(d.cards.mtest1.jeti).toBeTruthy(); expect(d.cards.mtest1.misure.cdg).toHaveLength(1);
  await page.goto('./'); await expect(page.locator('#scegli option')).toHaveText([/1 modello/, 'Prova 1', /Nuova scheda/]); await expect(page.locator('input[type=file]')).toHaveCount(5);
});
test('benvenuto: la tendina apre il modello, Set up cambia aspetto e lo ricorda; niente controlli a terra', async ({ page }) => {
  await importa(page, file()); await page.click('#rail [data-a=home]'); await expect(page.locator('.wpil')).toBeVisible(); await expect(page.locator('.wkr button')).toHaveText(['Importa file', 'Salva backup', 'Apri backup', 'Set up']);
  expect(await page.locator('.wpil').evaluate(i => i.naturalWidth)).toBeGreaterThan(0);
  await page.selectOption('#scegli', { label: 'PROVA 1' }); await expect(page.locator('h1')).toHaveText('PROVA 1'); await expect(page.locator('#app')).not.toContainText('Controlli a terra');
  await page.goBack(); await page.click('[data-a=imp]'); await page.selectOption('#tema', 'light'); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'light'); await expect(page.locator('#tema')).toHaveValue('light');
});
test('menu Azioni, sito del costruttore, righe aggiunte e contatore aggiornato', async ({ page }) => {
  await importa(page, file()); await apri(page, 'gen'); const sum = page.locator('.sum'); await expect(sum).toHaveText('da completare');
  await page.fill('#gen_costruttore', 'X'); await expect(sum).toHaveText('1 compilato');
  await page.fill('#gen_link', 'javascript:alert(1)'); await expect(page.locator('.lnk')).toHaveCount(0); await page.fill('#gen_link', 'www.esempio.it/arcus'); await expect(page.locator('.lnk')).toHaveAttribute('href', 'https://www.esempio.it/arcus');
  await salva(page);
  const righe = async () => Object.values((await db(page)).cards)[0].manuale.righe;
  for (const s of ['gen', 'rif', 'ele']) { await apri(page, s); for (const n of ['Giroscopio', 'Seconda']) { await page.click('section [data-a=riga]:has-text("Aggiungi")'); await page.fill('#r_n', n); await page.click('[data-a=doriga]'); } await page.fill(`[data-x="${s}.0"]`, 'tipo ' + s); await expect(page.locator('.ren').first()).toHaveText('Giroscopio'); await salva(page); }
  await page.reload(); expect((await righe()).ele).toEqual([{ n: 'Giroscopio', v: 'tipo ele' }, { n: 'Seconda', v: '' }]); expect((await righe()).gen[0].v).toBe('tipo gen');
  await apri(page, 'ele'); await page.locator('.ren').first().click(); await page.fill('#r_n', 'Giro'); await page.click('[data-a=doriga]'); await expect(page.locator('[data-x="ele.0"]')).toHaveValue('tipo ele'); await page.locator('.ren').nth(1).click(); await page.click('[data-a=delriga]'); await salva(page); expect((await righe()).ele).toEqual([{ n: 'Giro', v: 'tipo ele' }]);
  await apri(page, 'gen'); await expect(page.locator('section [data-a=delcard]')).toHaveCount(0); await page.click('[data-a=azioni]'); await page.click('[data-a=delcard]'); await page.click('[data-a=dodel]'); expect((await db(page)).cards).toEqual({});
});
test('riferimento: i campi seguono ala e coda; cambiando tipo i valori restano', async ({ page }) => {
  await importa(page, file()); await apri(page, 'rif'); await expect(page.locator('#tipo_ali option:checked')).toHaveText('2 servi (dalla radio)');
  await expect(page.locator('#rif_su0')).toBeVisible(); await expect(page.locator('#rif_su1')).toBeVisible(); await expect(page.locator('#rif_su4')).toHaveCount(0); await page.fill('#rif_su0', '12');
  await page.selectOption('#tipo_ali', '4'); await tutto(page); await expect(page.locator('#rif_suae')).toBeVisible(); await expect(page.locator('#rif_suai')).toBeVisible(); await expect(page.locator('#rif_su0')).toHaveValue('12');
  await page.selectOption('#tipo_coda', 'v'); await tutto(page); await expect(page.locator('#rif_su4')).toBeVisible(); await expect(page.locator('#rif_su2')).toHaveCount(0); await expect(page.locator('section .warn')).toContainText('Alettoni: hai scelto «4 servi»'); await salva(page);
  await importa(page, file({ centro: 1 })); await apri(page, 'rif'); await expect(page.locator('#tipo_ali')).toHaveValue('4');
  await apri(page, 'servi'); await expect(page.locator('.warn')).toContainText('Coda: hai scelto «A V»'); await apri(page, 'rif');
  await page.click('[data-a=tiporadio]'); await expect(page.locator('#tipo_ali')).toHaveValue(''); await expect(page.locator('#rif_suae')).toHaveCount(0); await expect(page.locator('#rif_su0')).toHaveValue('12');
});
test('un servo per superficie, copia rapida, dati della V2.0 convertiti', async ({ page }) => {
  await importa(page, file()); await apri(page, 'ele'); await expect(page.locator('.srv')).toHaveCount(5);
  await page.fill('#srv_257', 'HS-125'); await page.locator('[data-a=copia]').first().click(); await expect(page.locator('#srv_258')).toHaveValue('HS-125'); await expect(page.locator('#srv_261')).toHaveValue(''); await salva(page);
  await page.evaluate(() => { const d = JSON.parse(localStorage.rzSetup), m = Object.values(d.cards)[0].manuale; m.ele.servi = 'vecchi'; m.ele.altro = 'x'; m.gen.peso = '6500'; m.gen.apertura = '1500'; m.gen.superficie = '21,4'; localStorage.rzSetup = JSON.stringify(d); });
  await page.reload(); await apri(page, 'ele'); await expect(page.locator('#ele_altro')).toHaveValue('x · Servi: vecchi'); await expect(page.locator('#srv_257')).toHaveValue('HS-125');
  await apri(page, 'rif'); await expect(page.locator('#rif_peso')).toHaveValue('6500'); await expect(page.locator('#rif_apertura')).toHaveValue('1500'); await expect(page.locator('#rif_superficie')).toHaveValue('21,4');
  await page.goto('./'); await page.selectOption('#scegli', '+'); await page.fill('#n_n', 'Senza radio'); await page.click('[data-a=docreate]'); await apri(page, 'rif'); await page.selectOption('#tipo_fla', '2'); await salva(page); await apri(page, 'ele'); await expect(page.locator('.srv')).toHaveCount(6);
});
test('Salva e Annulla: niente si registra prima, uscendo chiede, e la bozza si recupera', async ({ page }) => {
  await importa(page, file()); await apri(page, 'gen'); const man = async () => Object.values((await db(page)).cards)[0].manuale, dlg = page.locator('dialog'), u = page.url();
  await expect(page.locator('#salva')).toBeHidden(); await page.fill('#gen_costruttore', 'Uno'); await expect(page.locator('#salva')).toBeVisible(); expect((await man()).gen).toEqual({});
  await page.fill('#gen_costruttore', ''); await expect(page.locator('#salva')).toBeHidden();
  await page.fill('#gen_costruttore', 'Uno'); await page.click('[data-a=annulla]'); await expect(page.locator('#gen_costruttore')).toHaveValue(''); expect((await man()).gen).toEqual({});
  await page.fill('#gen_costruttore', 'Due'); await page.click('.chips [data-v=note]'); await expect(dlg).toContainText('Salvare le modifiche?'); await page.click('dialog [data-a=close]'); await expect(page.locator('#gen_costruttore')).toHaveValue('Due');
  await page.click('.chips [data-v=note]'); await page.click('[data-a=pno]'); await expect(page.locator('section[data-s=note]')).toBeVisible(); expect((await man()).gen).toEqual({}); await apri(page, 'ele');
  await page.fill('#ele_motore', 'M'); await page.click('#rail [data-a=home]'); await page.click('[data-a=psalva]'); await expect(page.locator('.wpil')).toBeVisible(); expect((await man()).ele.motore).toBe('M');
  await page.selectOption('#scegli', { index: 1 }); await expect(page.locator('section[data-s=gen]')).toBeVisible(); await page.fill('#gen_costruttore', 'Tre'); await page.goBack(); await expect(dlg).toContainText('Salvare le modifiche?'); await page.click('dialog [data-a=close]'); expect(page.url()).toBe(u); await expect(page.locator('#gen_costruttore')).toHaveValue('Tre');
  await page.goto('./'); await page.click('[data-a=precupera]'); await expect(page.locator('#gen_costruttore')).toHaveValue('Tre'); await expect(page.locator('h1')).toHaveText('PROVA 1'); await salva(page); expect((await man()).gen.costruttore).toBe('Tre');
  await page.reload(); await expect(dlg).toBeHidden(); await apri(page, 'note'); await page.fill('#testo', 'Cerniera'); await page.reload(); await page.click('[data-a=pbutta]'); expect((await man()).testo).toBe('');
});
test('il tipo scelto in Riferimento aggiorna Elettronica; i servi nascosti tornano', async ({ page }) => {
  await importa(page, file()); await apri(page, 'ele'); const cod = () => page.locator('.srv input').evaluateAll(l => l.map(x => x.dataset.s1).join()); expect(await cod()).toBe('256,257,258,261,262,267'.slice(await page.locator('#srv_256').count() ? 0 : 4));
  await page.fill('#srv_258', 'HS-125'); await page.fill('#srv_267', 'EL'); await salva(page); await apri(page, 'rif');
  await page.selectOption('#tipo_ali', '1'); await page.selectOption('#tipo_fla', '4'); await page.selectOption('#tipo_coda', 'v'); await salva(page); await apri(page, 'ele');
  expect((await cod()).replace('256,', '')).toBe('257,261,262,263,264,267,268'); await expect(page.locator('section')).toContainText('Alettone 2: HS-125'); await expect(page.locator('.srv', { has: page.locator('#srv_268') })).toContainText('Coda a V 2'); await expect(page.locator('.srv', { has: page.locator('#srv_257') })).toContainText('uscita 1');
  await apri(page, 'rif'); await page.click('[data-a=tiporadio]'); await salva(page); await apri(page, 'ele'); await expect(page.locator('#srv_258')).toHaveValue('HS-125'); await expect(page.locator('#srv_263')).toHaveCount(0);
});
test('Set Up: progetto in sola lettura, costruito a mano o dalle misure, differenza a colori', async ({ page }) => {
  await importa(page, file()); await apri(page, 'rif'); for (const [k, v] of [['peso', '1500'], ['cdg', '95'], ['tol', '+1'], ['su0', '20'], ['giu0', '10'], ['bf', '40'], ['be', '2']]) await page.fill('#rif_' + k, v); await salva(page);
  await expect(page.locator('.chips button')).toHaveText(['Dati generali', 'Progetto', 'Note']); await apri(page, 'cdg'); await expect(page.locator('.chips button')).toHaveText(['Baricentro e peso', 'Escursioni', 'Butterfly', 'Hardware']);
  const df = k => page.locator('#df_' + k); await mano(page); await page.fill('#cos_cdg', '94,5'); await expect(df('cdg')).toHaveText('✓ −0,5 mm più avanti'); await expect(df('cdg')).toHaveClass(/ok/); await expect(page.locator('section')).toContainText('95 ± 1 mm'); await page.fill('#cos_peso', '1625'); await expect(df('peso')).toHaveText('+125 g'); await salva(page);
  await apri(page, 'esc'); await mano(page); await expect(page.locator('section')).not.toContainText('V-tail'); await page.fill('#cos_su0S', '18,5'); await expect(df('su0S')).toHaveText('! −1,5 mm'); await expect(df('su0S')).toHaveClass(/fuori/); await page.fill('#cos_su0D', '20'); await expect(df('su0D')).toHaveText('✓ uguale'); await salva(page);
  await apri(page, 'bfly'); await mano(page); await page.fill('#cos_bf', '39'); await expect(df('bf')).toHaveText('✓ −1 mm'); await page.fill('#cos_be', '-2'); await expect(df('be')).toHaveText('! −4 mm'); await page.reload(); await page.click('[data-a=precupera]'); await expect(page.locator('section[data-s=bfly]')).toContainText('39 mm'); await mano(page); await expect(page.locator('section[data-s=bfly] #cos_bf')).toHaveValue('39'); await salva(page);
  await importa(page, csv('escursioni.csv', HE + '10/11/2026;11:00;;PROVA 1;Alettoni;50;12,5;21;-0,5;-8;-10;0,2;0;angle-1\r\n')); await apri(page, 'esc');
  await expect(page.locator('#cos_su0S')).toHaveCount(0); const s = page.locator('section'); await expect(s).toContainText('12,5'); await expect(s).toContainText('! −7,5 mm'); await expect(s).toContainText('a mano: +18,5'); await expect(s).toContainText('✓ uguale');
  await apri(page, 'rif'); await page.selectOption('#tipo_ali', '4'); await salva(page); await apri(page, 'esc'); await mano(page); await expect(page.locator('#cos_suaeS')).toBeVisible(); await expect(s).toContainText('non dice se è la coppia esterna o interna');
});
test('matrice per fase: fasi dalla radio, posizione fissa, scelta delle fasi, costruito per fase', async ({ page }) => {
  await importa(page, file()); await apri(page, 'rif'); const th = page.locator('.mx').first().locator('thead th'), M = async () => Object.values((await db(page)).cards)[0].manuale;
  await expect(th).toHaveText(['', 'Normale', 'Velocità']); await expect(page.locator('section')).not.toContainText('Tolleranza escursioni');
  for (const [k, v] of [['su0', '10'], ['giu0', '6'], ['po1', '0'], ['su0__vel', '8'], ['po0__vel', '-1'], ['su3', '7'], ['giu3', '6'], ['ballast', '1250'], ['libero', 'Dal manuale']]) await page.fill('#rif_' + k, v);
  await page.click('[data-a=fasi]'); await page.check('[data-fase=ter]'); await page.fill('#f_n', 'Pendio'); await page.click('[data-a=dofasi]'); await expect(th).toHaveText(['', 'Normale', 'Velocità', 'Termica', 'Pendio']); await page.fill('#rif_su0__cpendio', '9'); await salva(page);
  await page.reload(); expect((await M()).rif).toMatchObject({ su0: '10', su0__vel: '8', po0__vel: '-1', su0__cpendio: '9', ballast: '1250', libero: 'Dal manuale' });
  await apri(page, 'esc'); await mano(page); const df = k => page.locator('#df_' + k); await page.fill('#cos_su0S', '12'); await expect(df('su0S')).toHaveText('! +2 mm'); await page.click('[data-a=fase][data-v=vel]');
  await expect(page.locator('#cos_su0S')).toHaveCount(0); await page.fill('#cos_su0S__vel', '8,5'); await expect(df('su0S__vel')).toHaveText('✓ +0,5 mm'); await page.fill('#cos_po0D__vel', '1'); await expect(df('po0D__vel')).toHaveText('! +2 mm'); await salva(page);
  expect((await M()).cos).toEqual({ su0S: '12', su0S__vel: '8,5', po0D__vel: '1' });
  await importa(page, csv('escursioni.csv', HE + '10/11/2026;11:00;;PROVA 1;Alettoni;50;10,2;10;-0,2;-6;-6;0;0;angle-1\r\n')); await apri(page, 'esc'); await mano(page); await expect(page.locator('#cos_su0S__vel')).toHaveValue('8,5'); await page.click('[data-a=fase][data-v=norm]'); await expect(page.locator('section')).toContainText('10,2');
  await apri(page, 'rif'); await page.click('[data-a=fasi]'); await page.uncheck('[data-fase=vel]'); await page.click('[data-a=dofasi]'); await expect(page.locator('section')).toContainText('valori conservati: Velocità'); await salva(page);
  await page.click('[data-a=fasi]'); await page.click('[data-a=fasiradio]'); await expect(page.locator('#rif_su0__vel')).toHaveValue('8'); await expect(th).toHaveText(['', 'Normale', 'Velocità', 'pendio']);
});
test('dati della V3.0: kg in grammi, direzionale in due voci, foto del progetto', async ({ page }) => {
  await importa(page, file()); await page.evaluate(() => { const d = JSON.parse(localStorage.rzSetup), c = Object.values(d.cards)[0], m = c.manuale; c.schema = 1; m.tipo = { coda: 'v' }; Object.assign(m.rif, { pesokg: '6,5', vd: '7/6', su3: '5', tole: '2', su4: '5' }); m.cos.pesokg = '800'; localStorage.rzSetup = JSON.stringify(d); });
  await page.reload(); await apri(page, 'rif'); for (const [k, v] of [['peso', '6500'], ['vd', '7'], ['vdg', '6'], ['su4', '5']]) await expect(page.locator('#rif_' + k)).toHaveValue(v);
  await expect(page.locator('section')).not.toContainText('Come '); await page.fill('#rif_vdg', ''); await page.setInputFiles('#f_fotop', 'icons/icon-192.png'); await expect(page.locator('.fotop')).toBeVisible(); await salva(page); await page.reload();
  await expect(page.locator('section[data-s=gen]')).toBeVisible(); await apri(page, 'rif'); await expect(page.locator('.fotop')).toBeVisible(); await expect(page.locator('#rif_vdg')).toHaveValue(''); const c = Object.values((await db(page)).cards)[0]; expect(c.manuale.rif.pesokg).toBeUndefined(); expect(c.manuale.cos.peso).toBe('800'); expect(c.foto).toBe('');
  await page.click('[data-a=fotodlg][data-v=fotop]'); await page.click('dialog [data-a=delfotop]'); await salva(page); expect(Object.values((await db(page)).cards)[0].fotop).toBeUndefined();
});
test('i lavori della vecchia Manutenzione passano nelle Note, una volta sola', async ({ page }) => {
  await importa(page, file()); await page.evaluate(() => { const d = JSON.parse(localStorage.rzSetup), m = Object.values(d.cards)[0].manuale; m.testo = 'mia nota'; m.lavori = [{ d: '2026-11-02', t: 'Cerniera', ok: true }, { d: '', t: 'Vernice', ok: false }]; localStorage.rzSetup = JSON.stringify(d); });
  const atteso = 'mia nota\n- Cerniera (02/11/2026, fatto)\n- Vernice (da fare)'; await page.reload(); await apri(page, 'note'); await expect(page.locator('#testo')).toHaveValue(atteso);
  await page.fill('#testo', atteso + '!'); await salva(page); await page.reload(); await apri(page, 'note'); await expect(page.locator('#testo')).toHaveValue(atteso + '!');
});
test('Invio passa alla casella dopo, offset col segno, frecce, mm e Azioni solo in Dati generali', async ({ page }) => {
  await importa(page, file()); await apri(page, 'gen'); await expect(page.locator('[data-a=azioni]')).toBeVisible(); await apri(page, 'rif'); await expect(page.locator('[data-a=azioni]')).toHaveCount(0);
  const foc = () => page.evaluate(() => document.activeElement.id); await page.fill('#rif_ballast', '100'); await tutto(page); await page.click('#rif_po0'); await page.keyboard.type('2'); await page.keyboard.press('Enter'); expect(await foc()).toBe('rif_po0__vel'); await expect(page.locator('#rif_po0')).toHaveValue('+2');
  await page.keyboard.type('-1'); await page.keyboard.press('Enter'); expect(await foc()).toBe('rif_su0'); await page.keyboard.press('Shift+Enter'); expect(await foc()).toBe('rif_po0__vel'); await expect(page.locator('#rif_po0__vel')).toHaveValue('-1');
  await expect(page.locator('.mx').first()).toContainText('Corsa (mm)'); await expect(page.locator('.mx').first()).toContainText('↑'); await page.fill('#rif_su0', '10'); await salva(page);
  await apri(page, 'esc'); const s = page.locator('section'); await expect(s).toContainText('10 mm'); await expect(s).toContainText('+2 mm'); await expect(page.locator('.chips')).toContainText('Hardware');
  await apri(page, 'note'); await page.click('#testo'); await page.keyboard.type('a'); await page.keyboard.press('Enter'); await page.keyboard.type('b'); await expect(page.locator('#testo')).toHaveValue('a\nb');
  await page.click('.chips [data-v=gen]'); await page.click('[data-a=pno]'); await page.locator('section [data-a=riga]').click(); await page.fill('#r_n', 'Prova'); await page.keyboard.press('Enter'); await expect(page.locator('[data-x="gen.0"]')).toBeFocused();
});
test('il modello scelto resta nella pagina iniziale, anche dopo la chiusura', async ({ page }) => {
  await importa(page, file()); await page.click('#rail [data-a=home]'); const sel = page.locator('#scegli option:checked'); await expect(sel).toHaveText('PROVA 1'); await page.goto('./'); await expect(sel).toHaveText('PROVA 1');
  await page.selectOption('#scegli', '+'); await page.click('dialog [data-a=close]'); await expect(sel).toHaveText('PROVA 1'); await page.click('[data-a=apri]'); await expect(page.locator('section[data-s=gen]')).toBeVisible();
  await page.click('[data-a=azioni]'); await page.click('[data-a=delcard]'); await page.click('[data-a=dodel]'); await expect(page.locator('[data-a=apri]')).toHaveCount(0); await expect(sel).toHaveText(/Nessun modello/);
});
test('foto: avvisa di salvare, si cambia toccandola, in piccolo nelle altre pagine; chiudendo il browser avvisa', async ({ page }) => {
  await importa(page, file()); await apri(page, 'gen'); const scegli = async b => { const [f] = await Promise.all([page.waitForEvent('filechooser'), page.click(b)]); await f.setFiles('icons/icon-192.png'); };
  await scegli('.hero [data-a=pickfoto]'); await expect(page.locator('#msg')).toHaveText('Foto aggiunta: tocca «Salva».'); await expect(page.locator('#salva')).toBeInViewport(); await expect(page.locator('.hero [data-a=pickfoto]')).toHaveCount(0); expect(await page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; })).toBe(true); await salva(page);
  expect(await page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; })).toBe(false);
  for (const s of ['rif', 'esc', 'servi']) { await apri(page, s); await expect(page.locator('.mini img')).toBeVisible(); } await page.click('.mini'); await expect(page.locator('section[data-s=gen]')).toBeVisible(); await expect(page.locator('.mini')).toHaveCount(0);
  await page.click('[data-a=fotodlg]'); await page.click('dialog [data-a=delfoto]'); await salva(page); expect(Object.values((await db(page)).cards)[0].foto).toBe('');
});
test('manuali: link aggiunto, cambiato e tolto; indirizzi pericolosi rifiutati', async ({ page }) => {
  await importa(page, file()); await apri(page, 'gen'); await page.click('section [data-a=doc]'); await page.fill('#d_u', 'javascript:alert(1)'); await page.click('[data-a=dodoc]'); await expect(page.locator('dialog')).toBeVisible();
  await page.fill('#d_u', 'www.esempio.it/m.pdf'); await page.fill('#d_n', 'Istruzioni'); await page.keyboard.press('Enter'); await salva(page); await page.reload(); const l = page.locator('.doc .lnk'); await expect(l).toHaveText('Istruzioni'); await expect(l).toHaveAttribute('href', 'https://www.esempio.it/m.pdf');
  await page.click('[data-a=pickdoc]'); await expect(page.locator('dialog')).toContainText('Prima collega il Drive'); await page.click('dialog [data-a=close]');
  await page.click('.doc [data-a=doc]'); await page.click('[data-a=deldoc]'); await expect(l).toHaveCount(0); await salva(page); expect(Object.values((await db(page)).cards)[0].manuale.doc).toEqual([]);
});
test('elenchi richiudibili: esito nella riga, si apre ciò che è da rivedere, Apri tutto, Invio apre la parte dopo', async ({ page }) => {
  await importa(page, file()); await apri(page, 'rif'); await page.fill('#rif_su0', '20'); await page.fill('#rif_giu0', '10'); await page.fill('#rif_su1', '5'); await salva(page); await page.reload();
  const v = async (t, s) => { await page.click(`#rail [data-v=${t}]`); await page.click(`.chips [data-v=${s}]`); }, ac = k => page.locator(`.ac[data-ac="${k}"]`), open = k => ac(k).evaluate(d => d.open); await v('setup', 'esc');
  expect(await open('esc:0')).toBe(false); await expect(ac('esc:0').locator('summary')).toContainText('↑ +20 · ↓ −10 mm'); await expect(ac('esc:0').locator('.as')).toHaveText('da misurare'); await expect(ac('esc:2').locator('.as')).toHaveText('da compilare');
  for (const k of ['esc:1', 'esc:0']) { await ac(k).locator('summary').click(); await ac(k).locator('[data-a=mano]').click(); } await ac('esc:1').locator('summary').click(); for (const k of ['su0S', 'su0D', 'giu0S', 'giu0D']) await page.fill('#cos_' + k, k.startsWith('su') ? '20' : '10'); await expect(ac('esc:0').locator('.as')).toHaveText('✓ ok'); await page.fill('#cos_giu0D', '15'); await expect(ac('esc:0').locator('.as')).toHaveText('! 1 da rivedere');
  await page.locator('#cos_giu0D').press('Enter'); expect(await open('esc:1')).toBe(true); await salva(page); await page.reload(); await v('setup', 'esc'); expect(await open('esc:0')).toBe(true); expect(await open('esc:1')).toBe(false);
  await ac('esc:0').locator('summary').click(); await v('radio', 'fasi'); await v('setup', 'esc'); expect(await open('esc:0')).toBe(false);
  await page.click('.tutto'); await expect(page.locator('.tutto')).toHaveText('Chiudi tutto'); expect(await page.locator('.ac:not([open])').count()).toBe(0); await page.click('.tutto'); expect(await page.locator('.ac[open]').count()).toBe(0);
});
test('comandi sul disegno: numeri come sulla radio, tocco, retro ed elenco', async ({ page }) => {
  await importa(page, file()); await page.click('#rail [data-v=radio]'); await page.click('.chips [data-v=comandi]'); const g = n => page.locator(`g[role=button][data-v="${n}"]`), det = page.locator('#det');
  await expect(g(3)).toHaveAttribute('aria-label', /^P4: .*Elevatore/); await expect(g(5)).toHaveCount(0); await g(3).focus(); await page.keyboard.press('Enter'); await expect(det).toContainText('P4'); await expect(det).toContainText('Elevatore'); await expect(g(3)).toBeFocused();
  await det.locator('[data-a=edit]').click(); await page.fill('#e_n', 'Cloche'); await page.fill('#e_t', 'molla dura'); await page.click('[data-a=saveedit]'); await expect(det).toContainText('P4 · Cloche'); await expect(det).toContainText('molla dura');
  await page.click('[data-a=lato][data-v=l]'); await expect(page.locator('.ac', { hasText: 'Cloche' })).toHaveCount(1); await page.setViewportSize({ width: 390, height: 800 }); await page.click('[data-a=lato][data-v=b]'); await expect(page.locator('svg.rad')).toBeVisible();
  await page.setViewportSize({ width: 1400, height: 900 }); await expect(page.locator('svg.rad')).toHaveCount(2);
});
test('le altre app si aprono dalla pagina iniziale e dai dati relativi', async ({ page }) => {
  await expect(page.locator('.dia a b')).toHaveText(['Ballast Archive', 'RZ Angle', 'Flight Dashboard']); await expect(page.locator('.dia a').first()).toHaveAttribute('href', 'https://rzannori.github.io/RZBallastArchive/'); expect(await page.evaluate(() => [...document.images].every(i => i.complete && i.naturalWidth))).toBe(true); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await importa(page, file()); await apri(page, 'esc'); await expect(page.locator('section a', { hasText: 'Apri RZ Angle' })).toHaveAttribute('href', 'bluefy://open?url=' + encodeURIComponent('https://rzannori.github.io/RZ_Setup/angle/'));
  await page.setViewportSize({ width: 1500, height: 900 }); for (const s of ['gen', 'rif', 'esc', 'ele', 'fasi']) { await apri(page, s); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect((await page.locator('section').boundingBox()).x + (await page.locator('section').boundingBox()).width).toBeGreaterThan(1400); }
});
test('miscelazioni in mm per fase, D/R ed Expo confrontati con la radio', async ({ page }) => {
  await importa(page, file()); await apri(page, 'rif'); const man = async () => Object.values((await db(page)).cards)[0].manuale, ac = k => page.locator(`.ac[data-ac="${k}"]`), as = k => ac(k).locator('.as');
  await expect(page.locator('.ac[data-ac^="mix:"] .at')).toHaveText(['Alettoni → Flap', 'Flap → Alettoni', 'Elevatore → Flap', 'Alettoni → Direzionale']); await expect(as('mix:mfa')).toHaveText('facoltativa');
  for (const [k, v] of [['mafs', '5'], ['mafg', '3'], ['mafs__vel', '2'], ['ex0', '35'], ['ex0__vel', '10'], ['dr0', '70 / 34'], ['su0', '10'], ['giu0', '6']]) await page.fill('#rif_' + k, v);
  await expect(as('mix:maf')).toHaveText('3 valori'); await expect(as('rif:0')).toHaveText('2 di 6'); await salva(page);
  await apri(page, 'esc'); await expect(ac('mix:maf')).toContainText('↑ 5 · ↓ 3 mm · -45% nella radio'); await expect(ac('mix:mfa')).toContainText('non presente nella radio');
  await expect(ac('esc:0').locator('tr', { hasText: 'Expo' })).toContainText(/35%.*35% dalla radio.*✓ uguale/); await expect(ac('esc:0').locator('tr', { hasText: 'D/R' })).toContainText(/70 \/ 34%.*100% dalla radio.*! diverso/); await expect(as('esc:0')).toHaveText('! 1 da rivedere');
  await mano(page); await page.fill('#cos_mafsS', '5,5'); await page.fill('#cos_mafsD', '8'); await expect(page.locator('#df_mafsS')).toHaveText('✓ +0,5 mm'); await expect(as('mix:maf')).toHaveText('! 1 da rivedere'); await salva(page); expect((await man()).cos).toEqual({ mafsS: '5,5', mafsD: '8' });
  await page.click('[data-a=fase][data-v=vel]'); await expect(ac('mix:maf')).toContainText('0% nella radio'); await expect(ac('esc:0').locator('tr', { hasText: 'Expo' })).toContainText('! diverso');
  await apri(page, 'rif'); await page.selectOption('#tipo_fla', '0'); await tutto(page); await expect(page.locator('.ac[data-ac^="mix:"]')).toHaveCount(1); await expect(page.locator('#rif_mafs')).toHaveValue('5'); await salva(page); await page.click('[data-a=tiporadio]'); await expect(page.locator('.ac[data-ac^="mix:"]')).toHaveCount(4);
  await page.click('[data-a=pno], [data-a=salva]'); await page.goto('./'); await page.selectOption('#scegli', '+'); await page.fill('#n_n', 'Senza radio'); await page.click('[data-a=docreate]'); await apri(page, 'rif'); await page.fill('#rif_dr0', '70/34'); await salva(page); await apri(page, 'esc'); await mano(page); await page.fill('#cos_dr0', '70 / 34'); await expect(page.locator('#df_dr0')).toHaveText('✓ uguale'); await page.fill('#cos_dr0', '80'); await expect(page.locator('#df_dr0')).toHaveText('! diverso');
});
test('Set Up si legge soltanto: riepilogo, fasi con qualcosa da rivedere, Scrivi a mano come riserva', async ({ page }) => {
  await importa(page, file()); await apri(page, 'esc'); const s = page.locator('section'); await expect(s).toContainText('scrivi prima i valori del costruttore'); await apri(page, 'rif');
  for (const [k, v] of [['cdg', '95'], ['tol', '1'], ['su0', '20'], ['giu0', '10'], ['su0__vel', '15'], ['bf', '40']]) await page.fill('#rif_' + k, v); await salva(page); await apri(page, 'esc');
  await expect(page.locator('section input')).toHaveCount(0); await expect(page.locator('.rie')).toHaveText(/^4 voci da misurarein tutto il Set Up$/); await page.click('[data-a=fase][data-v=vel]'); const b = page.locator('[data-a=mano][data-v="esc:0"]'); await b.click(); await expect(page.locator('section input').first()).toBeFocused(); await page.fill('#cos_su0S__vel', '12'); await salva(page);
  await expect(page.locator('section input')).toHaveCount(0); await expect(page.locator('.ac[data-ac="esc:0"]')).toContainText('12 mm! −3 mma mano'); await expect(page.locator('.rie')).toContainText('! 1 da rivedere'); await expect(page.locator('[data-a=fase][data-v=vel] .al')).toHaveText('1'); await expect(page.locator('.chips .al')).toHaveCount(1);
  await importa(page, csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;95,5;900;600;hub-1\r\n')); await expect(page.locator('.rie')).toContainText('✓ 1 ok');
});
test('Aggiorna dalla radio nella scheda: avvisa se il file è di un altro modello', async ({ page }) => {
  await importa(page, [file(), file({ nome: 'ALTRO' }, 'b.jsn')]); const id = Object.values((await db(page)).cards).find(c => c.name === 'PROVA 1').id; await page.goto('./?m=' + id); await page.click('#rail [data-v=radio]');
  const [f] = await Promise.all([page.waitForEvent('filechooser'), page.click('.hero [data-a=agg]')]); await f.setFiles(file({ nome: 'ALTRO' }, 'b.jsn')); await expect(page.locator('dialog .warn')).toContainText('questo file è di «ALTRO», non di «PROVA 1»'); await page.click('dialog [data-a=close]');
  await apri(page, 'esc'); const [g] = await Promise.all([page.waitForEvent('filechooser'), page.click('section [data-a=agg]')]); await g.setFiles(file({ centro: -9 })); await expect(page.locator('dialog .warn')).toHaveCount(0); await expect(page.locator('.diff li')).toHaveText(/7 → -9/); await page.click('[data-a=doimport]'); expect((await db(page)).cards[id].jeti.servos[0].mid).toBe(-9);
});
