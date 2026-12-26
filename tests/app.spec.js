const { test, expect } = require('@playwright/test');
const { modello, file, modelli } = require('./finto');
const importa = async (p, f) => { await p.setInputFiles('#f_jeti', f); await p.click('[data-a=doimport]'); };
const apri = (p, s) => p.click(`details[data-s=${s}] > summary`);
const csv = (name, txt) => ({ name, mimeType: 'text/csv', buffer: Buffer.from('\ufeff' + txt) });
const HB = 'data;ora;id_modello;modello;peso_g;cdg_mm;anteriore_g;posteriore_g;uid\r\n', HE = 'data;ora;id_modello;modello;superficie;R_mm;max_sx_mm;max_dx_mm;diff_max_mm;min_sx_mm;min_dx_mm;diff_min_mm;zero_dx_sx_mm;uid\r\n';
const db = p => p.evaluate(() => JSON.parse(localStorage.getItem('rzSetup')));
let errs;
test.beforeEach(async ({ page }) => { errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text())); await page.goto('./'); });
test.afterEach(() => expect(errs).toEqual([]));

test('importa: aggancia il modello di modelli.json e legge cp1252', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await importa(page, file());
  await expect(page.locator('h1')).toHaveText('Prova 1'); expect(page.url()).toContain('?m=mtest1');
  const t = await page.locator('#app').textContent();
  for (const x of ['Alettone 1', '-45%', 'Velocità', 'Temp. à', 'sopra 60,5 °C', 'L1 Freno', 'oltre il limite']) expect(t).toContain(x);
});
test('reimporta: i dati radio cambiano, nomi, note, controlli restano', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await importa(page, file()); await apri(page, 'servi');
  await page.click('[data-k="servo:257"]'); await page.fill('#e_n', 'Alettone sinistro'); await page.fill('#e_t', 'squadretta 12 mm'); await page.click('[data-a=saveedit]');
  await page.click('details[data-s=controlli] summary'); await page.fill('#nchk', 'Failsafe'); await page.click('[data-a=addchk]'); await page.locator('[data-c="0"]').check();
  await page.fill('#testo', 'baricentro ok');
  const prima = (await db(page)).cards.mtest1.manuale;
  await page.setInputFiles('#f_jeti', file({ centro: -9 }));
  await expect(page.locator('.diff li')).toHaveCount(1); await expect(page.locator('.diff li')).toHaveText(/Centro: 7 → -9/);
  await page.click('[data-a=doimport]'); await page.reload();
  const c = (await db(page)).cards.mtest1; expect(c.manuale).toEqual(prima); expect(c.jeti.servos[0].mid).toBe(-9);
  const r = page.locator('tr', { has: page.locator('[data-k="servo:257"]') }); await expect(r).toContainText('Alettone sinistro'); await expect(r).toContainText('squadretta 12 mm'); await expect(r.locator('+ tr')).toContainText('-9');
  await expect(page.locator('#testo')).toHaveValue('baricentro ok');
});
test('una nota resta anche se la voce sparisce dal file', async ({ page }) => {
  await importa(page, file()); await apri(page, 'servi'); await page.click('[data-k="servo:267"]'); await page.fill('#e_t', 'servo nuovo'); await page.click('[data-a=saveedit]');
  await importa(page, file({ servi: modello().Servos.Data.slice(0, 2) }));
  await expect(page.locator('details[data-s=lost]')).toContainText('servo nuovo');
});
test('scheda nata dal file, poi collegata al modello, con le note', async ({ page }) => {
  await importa(page, file()); await page.fill('#testo', 'nota'); expect(Object.keys((await db(page)).cards)[0]).toMatch(/^rzs/);
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await page.click('[data-a=link]'); await expect(page.locator('#l_m')).toHaveValue('mtest1'); await page.click('[data-a=dolink]');
  const d = await db(page); expect(Object.keys(d.cards)).toEqual(['mtest1']); expect(d.cards.mtest1.manuale.testo).toBe('nota');
});
test('niente numeri di serie salvati', async ({ page }) => { await importa(page, file()); const s = JSON.stringify(await db(page)); expect(s).not.toContain('987654321'); expect(s).not.toContain('123454321') });
test('testi con HTML restano testo; file sbagliato rifiutato', async ({ page }) => {
  await importa(page, file({ nome: '<img src=x onerror=alert(1)>', logico: '<b id=male>x</b>' })); await expect(page.locator('#male')).toHaveCount(0); await expect(page.locator('main img')).toHaveCount(0);
  await page.setInputFiles('#f_jeti', { name: 'altro.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await expect(page.locator('#msg')).toContainText('Non importato');
});
test('backup: vince la scheda più recente', async ({ page }) => {
  await importa(page, file()); const vecchio = await db(page); await page.fill('#testo', 'nuovo');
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
  await importa(page, file()); await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('la scheda nasce dalla bilancia, poi radio e RZ Angle la completano', async ({ page }) => {
  await importa(page, csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n09/11/2026;9:05;;PROVA 1;1510;98,25;905;605;hub-2\r\n'));
  const id = Object.keys((await db(page)).cards)[0]; await expect(page.locator('details[data-s=cdg] .big')).toContainText('98,25');
  for (const s of ['gen', 'cdg', 'esc', 'rif', 'ele', 'man', 'voli']) await expect(page.locator(`details[data-s=${s}]`)).toHaveCount(1);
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
test('riferimento: dice quanto e da che parte è spostato il baricentro', async ({ page }) => {
  await importa(page, csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n')); await apri(page, 'rif');
  await page.fill('#rif_cdg', '95'); await page.locator('#rif_cdg').press('Tab'); await expect(page.locator('#rif_tol')).toBeFocused(); await page.fill('#rif_tol', '1'); await page.locator('#rif_tol').blur();
  await expect(page.locator('details[data-s=cdg]')).toContainText('1,5 mm più indietro'); await expect(page.locator('details[data-s=cdg]')).toContainText('fuori tolleranza');
});
test('nome diverso: lo chiede una volta e poi lo ricorda; togliendolo richiede', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await page.setInputFiles('#f_jeti', file({ nome: 'XYZ' })); await expect(page.locator('#t0')).toHaveValue(''); await page.selectOption('#t0', 'mtest2'); await page.click('[data-a=doimport]');
  await page.goto('./'); await page.setInputFiles('#f_jeti', file({ nome: 'XYZ' })); await expect(page.locator('#t0')).toHaveValue('mtest2'); await page.click('[data-a=doimport]');
  await page.click('[data-a=alias]'); await page.click('[data-a=delalias]'); expect((await db(page)).cards.mtest2.alias).toEqual([]);
});
test('un modello eliminato nelle altre app non ricompare da solo', async ({ page }) => {
  await page.setInputFiles('#f_jeti', modelli); await expect(page.locator('#msg')).toContainText('Elenco dei modelli aggiornato'); await page.setInputFiles('#f_jeti', csv('bilancia.csv', HB + '02/11/2026;10:00;mvia;Vecchio;1500;96;900;600;hub-9\r\n'));
  await expect(page.locator('#t0')).toHaveValue('!'); await page.click('[data-a=doimport]'); expect((await db(page)).cards).toEqual({});
});
test('a mano: scheda nuova, elettronica, manutenzione e foto; il file radio non le tocca', async ({ page }) => {
  await page.click('[data-a=newcard]'); await page.fill('#n_n', 'Prova 1'); await page.click('[data-a=docreate]');
  await apri(page, 'ele'); await page.fill('#ele_motore', 'Motore X'); await apri(page, 'man'); await page.fill('#nlav', 'Cambiare cerniera'); await page.click('[data-a=addlav]'); await page.locator('[data-l="0"]').check();
  await page.setInputFiles('#f_foto', 'icons/icon-192.png'); await expect(page.locator('img.foto')).toBeVisible();
  const [a] = Object.values((await db(page)).cards); await importa(page, file()); await page.reload(); const [b] = Object.values((await db(page)).cards);
  expect(b.manuale).toEqual(a.manuale); expect(b.manuale.ele.motore).toBe('Motore X'); expect(b.manuale.lavori[0].ok).toBe(true); expect(b.foto).toBe(a.foto); expect(b.jeti).toBeTruthy();
});
test('una misura esclusa resta esclusa anche reimportando, e si può riammettere', async ({ page }) => {
  const f = csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n09/11/2026;9:05;;PROVA 1;1510;200;905;605;hub-2\r\n'), big = page.locator('details[data-s=cdg] .big');
  await importa(page, f); await expect(big).toContainText('200'); await page.click('[data-a=excl]'); await expect(big).toContainText('96,5');
  await importa(page, f); await expect(big).toContainText('96,5');
  await page.click('details.old summary'); await page.click('details.old [data-a=excl]'); await expect(big).toContainText('200');
});
test('un solo pulsante: elenco, radio e bilancia insieme; in elenco solo le schede', async ({ page }) => {
  await page.setInputFiles('#f_jeti', [file(), csv('bilancia.csv', HB + '02/11/2026;10:00;;PROVA 1;1500;96,5;900;600;hub-1\r\n'), modelli]); await page.click('[data-a=doimport]');
  const d = await db(page); expect(Object.keys(d.cards)).toEqual(['mtest1']); expect(d.cards.mtest1.jeti).toBeTruthy(); expect(d.cards.mtest1.misure.cdg).toHaveLength(1);
  await page.goto('./'); await expect(page.locator('.mod')).toHaveCount(1); await expect(page.locator('input[type=file]')).toHaveCount(3);
});
