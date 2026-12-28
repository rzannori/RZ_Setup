// Google Drive FINTO: solo le chiamate usate dall'app. Nessuna prova tocca il Drive vero.
const { test, expect } = require('@playwright/test');
const crypto = require('crypto');
const { file, modello } = require('./finto');
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type,x-upload-content-type', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,OPTIONS' };
function drive() {
  const files = {}, scritti = []; let n = 0;
  const add = (name, parent, folder, data) => { const id = 'f' + (++n); files[id] = { id, name, parent, folder: !!folder, data: data || Buffer.alloc(0) }; return id; };
  const md5 = f => crypto.createHash('md5').update(f.data).digest('hex');
  const handler = async route => {
    const req = route.request(), u = new URL(req.url()), m = req.method(), out = (o, s) => route.fulfill({ status: s || 200, headers: CORS, contentType: 'application/json', body: Buffer.isBuffer(o) ? o : JSON.stringify(o) });
    if (m === 'OPTIONS') return out('', 200);
    if (req.headers().authorization !== 'Bearer TOK') return out({}, 401);
    if (m === 'GET' && u.pathname === '/drive/v3/files') {
      const q = u.searchParams.get('q'), nm = /name='([^']*)'/.exec(q), par = /'([^']+)' in parents/.exec(q)[1];
      return out({ files: Object.values(files).filter(f => f.parent === par && (!nm || f.name === nm[1]) && (!/apps\.folder/.test(q) || f.folder)).map(f => ({ id: f.id, name: f.name, modifiedTime: '2026-12-01T10:00:00Z', ...(f.folder ? {} : { md5Checksum: md5(f) }) })) });
    }
    if (m === 'POST' && u.pathname === '/drive/v3/files') { const b = JSON.parse(req.postData()); return out({ id: add(b.name, b.parents[0], true) }); }
    if (u.searchParams.get('uploadType') === 'resumable') { const b = JSON.parse(req.postData()), k = add(b.name, b.parents[0]); return route.fulfill({ status: 200, headers: { ...CORS, 'Access-Control-Expose-Headers': 'Location', Location: 'https://www.googleapis.com/upload/drive/v3/files/' + k }, body: '' }); }
    const id = u.pathname.split('/').pop(), buf = req.postDataBuffer();
    if (m === 'PUT') { files[id].data = buf; scritti.push(files[id].name); return out({ id }); }
    if (m === 'GET') return out(files[id].data);
    if (m === 'PATCH') { files[id].data = buf; scritti.push(files[id].name); return out({ id, md5Checksum: md5(files[id]) }); }
    const s = buf.toString('latin1'), b = /boundary=(\S+)/.exec(req.headers()['content-type'])[1], p1 = s.indexOf('\r\n\r\n') + 4, e1 = s.indexOf('\r\n--' + b, p1), meta = JSON.parse(Buffer.from(s.slice(p1, e1), 'latin1').toString()), h2 = s.indexOf('\r\n\r\n', e1) + 4;
    const k = add(meta.name, meta.parents[0], false, Buffer.from(s.slice(h2, s.lastIndexOf('\r\n--' + b + '--')), 'latin1')); scritti.push(meta.name); return out({ id: k, md5Checksum: md5(files[k]) });
  };
  const dir = add('RZ Dati', 'root', true), mod = add('modelli.json', dir, false, Buffer.from(JSON.stringify({ app: 'rz-dati', schema: 2, extra: 1, models: [{ id: 'pp', name: 'Prova 1', types: [{ name: 'A', w: 1 }], updatedAt: 5 }, { id: 'via1', deleted: true, updatedAt: 7 }] })));
  const leggi = nome => { const f = Object.values(files).find(x => x.name === nome); return f && JSON.parse(f.data.toString()); };
  return { files, scritti, add, dir, mod, leggi, handler };
}
test.use({ serviceWorkers: 'block' });
const db = p => p.evaluate(() => JSON.parse(localStorage.getItem('rzSetup')));
async function dispositivo(browser, d, info) {
  const c = await browser.newContext({ ...info.project.use, serviceWorkers: 'block' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.route('https://www.googleapis.com/**', d.handler); await p.goto('./'); await p.evaluate(() => localStorage.setItem('rzSetupDrive', JSON.stringify({ tok: 'TOK', exp: Date.now() + 36e5, on: 1 }))); return p;
}
const importa = async (p, f) => { await p.setInputFiles('#f_jeti', f); await p.click('[data-a=doimport]'); };
const sinc = async p => { await p.evaluate(() => gdSync(true)); expect(await p.evaluate(() => gdMsg)).toBe(''); };
const scrivi = (p, id, k, v) => p.evaluate(([id, k, v]) => { const c = DB.cards[id]; c.manuale.gen[k] = v; touch(c); }, [id, k, v]);
const conferma = async p => { await p.click('[data-a=dnuovi]'); await p.waitForFunction(() => !gdP && !(gd.add || []).length); };

test('collegamento: porta a Google e torna con il token; account senza «RZ Dati» spiegato', async ({ page }) => {
  await page.route('https://accounts.google.com/**', r => r.fulfill({ contentType: 'text/html', body: 'google' })); const d = drive(); d.files[d.dir].name = 'Altro'; await page.route('https://www.googleapis.com/**', d.handler);
  await page.goto('./?p=setup'); const [req] = await Promise.all([page.waitForRequest(/accounts\.google/), page.click('[data-a=dcol]')]); const q = new URL(req.url()).searchParams; expect(q.get('redirect_uri')).toMatch(/\/RZ_Setup\/$/);
  await page.goto('./#access_token=TOK&expires_in=3599&state=sbagliato'); await page.waitForFunction(() => !location.hash); expect(await page.evaluate(() => !!gd.tok)).toBe(false);
  await page.goto('./?p=setup'); const [r2] = await Promise.all([page.waitForRequest(/accounts\.google/), page.click('[data-a=dcol]')]);
  await page.goto('./#access_token=TOK&expires_in=3599&state=' + new URL(r2.url()).searchParams.get('state')); await expect(page).toHaveURL(/\?p=setup$/); await expect(page.locator('#drv')).toContainText('non c’è la cartella «RZ Dati»'); expect(d.scritti).toEqual([]);
});
test('modelli: chiede, collega quello già in elenco, aggiunge solo i nuovi senza toccare gli altri', async ({ browser }, info) => {
  const d = drive(), p = await dispositivo(browser, d, info), prima = d.leggi('modelli.json').models;
  await importa(p, [file(), file({ nome: 'NUOVO' }, 'b.jsn'), file({ nome: 'SOLO MIO' }, 'c.jsn'), file({ nome: 'PROVA 1 BIS' }, 'd.jsn')]); await p.reload(); await sinc(p); expect(d.leggi('modelli.json').models).toEqual(prima);
  const sel = n => p.getByLabel(n, { exact: true }); await expect(sel('PROVA 1')).toHaveValue('pp'); await expect(sel('NUOVO')).toHaveValue('+'); await sel('SOLO MIO').selectOption('!');
  await expect(sel('PROVA 1 BIS')).toHaveValue(''); await p.click('[data-a=dnuovi]'); await expect(p.locator('dialog')).toBeVisible(); await sel('PROVA 1 BIS').selectOption('!'); await conferma(p);
  const m = d.leggi('modelli.json'); expect(m.extra).toBe(1); expect(m.models.slice(0, 2)).toEqual(prima); expect(m.models).toHaveLength(3); expect(m.models[2]).toMatchObject({ name: 'NUOVO', types: [] }); expect(m.models[2].id).toMatch(/^rzs/);
  const c = (await db(p)).cards; expect(Object.keys(c)).toHaveLength(4); expect(c.pp.jeti).toBeTruthy(); expect(d.leggi('pp.json').jeti).toEqual(c.pp.jeti); expect(d.leggi(m.models[2].id + '.json').name).toBe('NUOVO');
  d.scritti.length = 0; await sinc(p); await expect(p.locator('dialog')).toBeHidden(); expect(d.scritti).toEqual([]); expect(JSON.stringify(Object.values(d.files).map(f => f.data.toString()))).not.toContain('TOK'); expect(p.errs).toEqual([]);
});
test('PC e telefono: modifiche, conflitto senza perdite, eliminazione, nomi dei comandi', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info); await a.reload(); await b.reload();
  await importa(a, file()); await sinc(a); await sinc(b); expect((await db(b)).cards.pp.jeti).toBeTruthy();
  await scrivi(b, 'pp', 'costruttore', 'Uno'); await b.evaluate(() => { DB.radio = { nomi: { 9: 'Leva' }, updatedAt: Date.now() }; save(); }); await sinc(b); await sinc(a); expect((await db(a)).cards.pp.manuale.gen.costruttore).toBe('Uno'); expect((await db(a)).radio.nomi).toEqual({ 9: 'Leva' });
  await scrivi(a, 'pp', 'link', 'a.it'); await a.waitForTimeout(5); await scrivi(b, 'pp', 'costruttore', 'Due'); await sinc(a); await sinc(b); await sinc(a);
  for (const p of [a, b]) expect((await db(p)).cards.pp.manuale.gen).toEqual({ costruttore: 'Due', link: 'a.it' });
  await a.evaluate(() => { const c = DB.cards.pp; delete c.manuale.gen.link; touch(c); }); await sinc(a); await sinc(b); expect((await db(b)).cards.pp.manuale.gen).toEqual({ costruttore: 'Due' });
  await a.goto('./?m=pp'); await a.click('[data-a=azioni]'); await a.click('[data-a=delcard]'); await expect(a.locator('dialog')).toContainText('anche sugli altri dispositivi'); await a.click('[data-a=dodel]'); await sinc(a); await sinc(b); await sinc(a);
  for (const p of [a, b]) { expect((await db(p)).cards).toEqual({}); expect(p.errs).toEqual([]); } expect(d.leggi('pp.json').deleted).toBe(true); expect(d.leggi('modelli.json').models[0].id).toBe('pp');
  await importa(a, file()); await sinc(a); await sinc(b); expect((await db(b)).cards.pp).toBeTruthy();
});
test('due dispositivi con la stessa copia: collegando su uno, l’altro non crea doppioni', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info);
  await importa(a, file()); await a.reload(); await a.waitForFunction(() => gd.last && !gdP); const s = await a.evaluate(() => localStorage.rzSetup), id = Object.keys(JSON.parse(s).cards)[0]; await b.evaluate(s => { localStorage.rzSetup = s; }, s); await b.reload();
  await scrivi(b, id, 'costruttore', 'Dal telefono'); await sinc(a); await conferma(a); await sinc(b); await expect(b.locator('dialog')).toBeHidden(); await sinc(a);
  for (const p of [a, b]) { const c = (await db(p)).cards; expect(Object.keys(c)).toEqual(['pp']); expect(c.pp.manuale.gen.costruttore).toBe('Dal telefono'); }
  await b.goto('./?m=' + id); await expect(b.locator('h1')).toHaveText('Prova 1');
});
test('bozza aperta: la sincronizzazione non la tocca; token scaduto e file radio dal Drive', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info); await a.reload(); await b.reload(); await importa(a, file()); await sinc(a); await sinc(b);
  await b.goto('./?m=pp'); await b.fill('#gen_costruttore', 'bozza'); await scrivi(a, 'pp', 'link', 'a.it'); await sinc(a); await sinc(b); await expect(b.locator('#gen_costruttore')).toHaveValue('bozza'); await b.click('[data-a=salva]'); await sinc(b);
  expect((await db(b)).cards.pp.manuale.gen).toEqual({ costruttore: 'bozza', link: 'a.it' });
  const j = d.add('jeti', d.dir, true); d.add('x.jsn', j, false, Buffer.from(JSON.stringify(modello()), 'latin1')); await b.goto('./?p=setup'); await b.waitForFunction(() => !gdP); await b.click('[data-a=dradio]'); await expect(b.locator('#msg')).toContainText('già aggiornati');
  d.add('y.jsn', j, false, Buffer.from(JSON.stringify(modello({ centro: -9 })), 'latin1')); await b.click('[data-a=dradio]'); await expect(b.locator('.diff li')).toHaveText(/7 → -9/); await b.click('dialog [data-a=close]');
  await b.evaluate(() => { gd.exp = 1; gdSave(); }); await b.goto('./'); await expect(b.locator('#drvh')).toHaveText('Drive: tocca per sincronizzare'); expect(await b.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect(b.errs).toEqual([]);
});
test('manuali in PDF: piccoli e grandi vanno in «RZ Dati/manuali» e arrivano sull’altro dispositivo', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info); await importa(a, file()); await a.reload(); await sinc(a); if (await a.locator('dialog [data-a=dnuovi]').count()) await conferma(a);
  await a.goto('./?m=pp'); const pdf = (name, n) => ({ name, mimeType: 'application/pdf', buffer: Buffer.alloc(n, 65) });
  for (const [f, n] of [['Istruzioni.pdf', 2000], ['Grande.pdf', 6e6]]) { await a.setInputFiles('#f_doc', pdf(f, n)); await expect(a.locator('#msg')).toContainText('Manuale caricato e salvato'); await expect(a.locator('.doc .lnk', { hasText: f.slice(0, -4) })).toBeVisible(); await expect(a.locator('#salva')).toBeHidden(); }
  const dir = Object.values(d.files).filter(f => f.name === 'manuali' && f.folder); expect(dir).toHaveLength(1); const M = Object.values(d.files).filter(f => f.parent === dir[0].id); expect(M.map(f => [f.name, f.data.length])).toEqual([['Prova 1 - Istruzioni.pdf', 2000], ['Prova 1 - Grande.pdf', 6e6]]);
  await sinc(a); await b.reload(); await sinc(b); await b.goto('./?m=pp'); await expect(b.locator('.doc .lnk')).toHaveText(['Istruzioni', 'Grande']); await expect(b.locator('.doc .lnk').first()).toHaveAttribute('href', 'https://drive.google.com/file/d/' + M[0].id + '/view'); expect([...a.errs, ...b.errs]).toEqual([]);
});
test('manuali: arrivano anche a chi li aveva saltati con una versione vecchia, e una versione vecchia non li cancella', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info); await a.reload(); await b.reload(); await importa(a, file()); await sinc(a); await a.evaluate(() => { const c = DB.cards.pp; c.manuale.doc = [{ n: 'Libretto', u: 'https://esempio.it/a.pdf' }]; c.manuale.nuovo = { x: 1 }; touch(c); }); await sinc(a); await sinc(b);
  const doc = async p => (await db(p)).cards.pp.manuale.doc.map(x => x.n); expect(await doc(b)).toEqual(['Libretto']);
  /* com’era dopo la V3.1: scheda letta senza manuali, segnata come aggiornata */
  await b.evaluate(() => { DB.cards.pp.manuale.doc = []; save(true); delete gd.ver; gdSave(); }); await b.reload(); await sinc(b); expect(await doc(b)).toEqual(['Libretto']);
  await scrivi(b, 'pp', 'costruttore', 'Uno'); await sinc(b); expect(d.leggi('pp.json').manuale.nuovo).toEqual({ x: 1 });
  /* un dispositivo V3.1 riscrive la scheda senza il campo dei manuali */
  const f = Object.values(d.files).find(x => x.name === 'pp.json'), o = JSON.parse(f.data); delete o.manuale.doc; o.manuale.gen.costruttore = 'Vecchia'; o.updatedAt = Date.now() + 5; f.data = Buffer.from(JSON.stringify(o));
  await sinc(a); await sinc(a); await sinc(b); for (const p of [a, b]) { expect(await doc(p)).toEqual(['Libretto']); expect((await db(p)).cards.pp.manuale.gen.costruttore).toBe('Vecchia'); } expect(d.leggi('pp.json').manuale.doc).toHaveLength(1);
  d.scritti.length = 0; await sinc(a); await sinc(b); expect(d.scritti).toEqual([]); expect([...a.errs, ...b.errs]).toEqual([]);
});
test('PDF non caricato: lo dice in una finestra; collegamento scaduto: dopo Google si riprende dal PDF', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info); await a.reload(); await importa(a, file()); await sinc(a); await a.goto('./?m=pp'); await a.waitForFunction(() => !gdP); const pdf = { name: 'Istruzioni.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(2000, 65) };
  await a.route('https://www.googleapis.com/upload/**', r => r.abort()); await a.setInputFiles('#f_doc', pdf); await expect(a.locator('dialog')).toContainText('PDF non caricato'); await expect(a.locator('dialog [data-a=pickdoc]')).toHaveText('Riprova'); await a.click('dialog [data-a=close]'); await expect(a.locator('.doc')).toHaveCount(0);
  await a.evaluate(() => { gd.exp = 1; gdSave(); }); await a.route('https://accounts.google.com/**', r => r.fulfill({ contentType: 'text/html', body: 'google' })); await a.click('[data-a=pickdoc]'); const [q] = await Promise.all([a.waitForRequest(/accounts\.google/), a.click('[data-a=dcoldoc]')]);
  await a.goto('./#access_token=TOK&expires_in=3599&state=' + new URL(q.url()).searchParams.get('state')); await expect(a).toHaveURL(/\?m=pp$/); await expect(a.locator('dialog')).toContainText('Ora scegli il PDF'); await a.reload(); await expect(a.locator('dialog')).toBeHidden(); expect(a.errs).toEqual([]);
});
test('misure dal Drive: entrano da sole nel modello giusto, senza doppioni; quelle dubbie si abbinano a mano', async ({ browser }, info) => {
  const d = drive(), a = await dispositivo(browser, d, info), b = await dispositivo(browser, d, info), m = d.add('misure', d.dir, true), bom = '\ufeff'; await a.reload(); await b.reload(); await importa(a, file()); await sinc(a); await sinc(b);
  const bil = d.add('bilancia.csv', m, false, Buffer.from(bom + 'data;ora;id_modello;modello;peso_g;cdg_mm;anteriore_g;posteriore_g;uid\r\n02/11/2026;10:00;pp;Prova 1;1500;96,5;900;600;hub-1\r\nsenza data;;via1;Eliminato;1;1;1;1;hub-x\r\n'));
  d.add('escursioni.csv', m, false, Buffer.from(bom + 'data;ora;id_modello;modello;superficie;R_mm;max_sx_mm;max_dx_mm;diff_max_mm;min_sx_mm;min_dx_mm;diff_min_mm;zero_dx_sx_mm;uid\r\n10/11/2026;11:00;;PROVA 1;Alettoni;50;12,5;12;-0,5;-8;-8,2;0,2;0;angle-1\r\n10/11/2026;11:00;;Prova;Alettoni;50;99;99;0;-9;-9;0;0;angle-2\r\n')); d.add('meteo.csv', m, false, Buffer.from('data;ora\r\n'));
  const mis = async p => { const x = (await db(p)).cards.pp.misure; return [x.cdg.map(y => y.uid), x.esc.map(y => y.uid)]; }; await sinc(a); await sinc(b); for (const p of [a, b]) expect(await mis(p)).toEqual([['hub-1'], ['angle-1']]);
  d.scritti.length = 0; await sinc(a); await sinc(b); await sinc(a); expect(d.scritti).toEqual([]);
  await a.goto('./?p=setup'); await a.waitForFunction(() => !gdP); await expect(a.locator('#mis')).toContainText('«Prova» (1)'); await a.click('[data-a=abbina]'); await a.selectOption('#t0', '!'); await a.click('[data-a=doimport]'); await expect(a.locator('#mis')).toBeEmpty(); await sinc(a); await expect(a.locator('#mis')).toBeEmpty(); expect(await mis(a)).toEqual([['hub-1'], ['angle-1']]);
  await b.goto('./?p=setup'); await b.waitForFunction(() => !gdP); await b.click('[data-a=abbina]'); await b.selectOption('#t0', 'pp'); await b.click('[data-a=doimport]'); await sinc(b); expect((await mis(b))[1].sort()).toEqual(['angle-1', 'angle-2']);
  /* bozza aperta: la misura nuova aspetta il salvataggio */
  await b.goto('./?m=pp'); await b.waitForFunction(() => !gdP); await b.fill('#gen_costruttore', 'X'); d.files[bil].data = Buffer.concat([d.files[bil].data, Buffer.from('03/11/2026;10:00;pp;Prova 1;1510;97;900;610;hub-2\r\n')]); await sinc(b); expect((await mis(b))[0]).toEqual(['hub-1']); await b.click('[data-a=salva]'); await sinc(b); expect((await mis(b))[0]).toEqual(['hub-2', 'hub-1']); expect((await db(b)).cards.pp.manuale.gen.costruttore).toBe('X'); expect([...a.errs, ...b.errs]).toEqual([]);
});
