// Google Drive FINTO: solo le chiamate usate dalle app. Nessuna prova tocca il Drive vero.
const crypto = require('crypto');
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
module.exports = { drive };
