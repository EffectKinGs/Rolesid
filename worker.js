// FTD Portal — Cloudflare Worker: static site + shared database (D1)
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const okName = (c) => /^[a-zA-Z0-9_]{1,40}$/.test(c);

const bumpStmt = (env, c) => env.DB.prepare('INSERT INTO meta (c, v) VALUES (?, 1) ON CONFLICT(c) DO UPDATE SET v = v + 1').bind(c);
const safeEq = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
const cut = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

/* ---------- مزامنة شخصيات البوت → صفحة Civilians ----------
   POST /api/bot/civilians   (Authorization: Bearer <BOT_KEY>)
   body: { users: [ { discordId, characters: [ { sonyId, name, gender, birth, place, job } ] } ] }
   لكل يوزر: يحذف سجلاته القديمة اللي جاية من البوت ثم يكتب الحالية (إضافة/تعديل/حذف/نقل حساب كلها تتغطى) */
const CIV = 'police_civilians';
async function botCivilians(request, env) {
  if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  const key = env.BOT_KEY || '';
  if (!key || !safeEq(request.headers.get('Authorization') || '', 'Bearer ' + key)) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'D1 binding "DB" is missing' }, 500);
  await init(env);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  if (b.prune) {
    const keep = new Set((Array.isArray(b.keep) ? b.keep : []).map(String));
    if (!keep.size) return json({ error: 'keep list required' }, 400);
    const { results } = await env.DB.prepare('SELECT id, data FROM docs WHERE c = ?').bind(CIV).all();
    const del = [];
    for (const r of results) {
      let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
      if (d.source !== 'bot' || !keep.has(String(d.discordId))) del.push(env.DB.prepare('DELETE FROM docs WHERE c = ? AND id = ?').bind(CIV, r.id));
    }
    if (del.length) { const n = del.length; del.push(bumpStmt(env, CIV)); await env.DB.batch(del); return json({ ok: true, pruned: n }); }
    return json({ ok: true, pruned: 0 });
  }
  const users = Array.isArray(b.users) ? b.users.slice(0, 50) : [];
  const stmts = []; let count = 0;
  const dids = new Set();
  for (const u of users) { const did = cut(u && u.discordId, 25); if (/^\d{5,25}$/.test(did)) dids.add(did); }
  // قراءة واحدة للمجموعة بدل مسح كامل لكل يوزر (يوفّر قراءات D1)
  if (dids.size) {
    const { results } = await env.DB.prepare('SELECT id, data FROM docs WHERE c = ?').bind(CIV).all();
    for (const r of results) {
      let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
      if (d.source === 'bot' && dids.has(String(d.discordId))) stmts.push(env.DB.prepare('DELETE FROM docs WHERE c = ? AND id = ?').bind(CIV, r.id));
    }
  }
  for (const u of users) {
    const did = cut(u && u.discordId, 25);
    if (!dids.has(did)) continue;
    for (const ch of (Array.isArray(u.characters) ? u.characters : []).slice(0, 20)) {
      const sonyId = cut(ch && ch.sonyId, 20);
      const safe = sonyId.replace(/[^a-zA-Z0-9_-]/g, '');
      if (!safe) continue;
      const id = 'bot_' + safe;
      const data = {
        id, source: 'bot', discordId: did, sonyId,
        name: cut(ch.name, 80) || 'Unknown',
        gender: cut(ch.gender, 20), birth: cut(ch.birth, 30), place: cut(ch.place, 60), job: cut(ch.job, 60),
        syncedAt: Date.now()
      };
      stmts.push(env.DB.prepare('INSERT OR REPLACE INTO docs (c, id, data) VALUES (?, ?, ?)').bind(CIV, id, JSON.stringify(data)));
      count++;
    }
  }
  if (!stmts.length) return json({ ok: true, users: 0, characters: 0 });
  stmts.push(bumpStmt(env, CIV));
  await env.DB.batch(stmts);
  return json({ ok: true, users: users.length, characters: count });
}

let ready = null;
const init = (env) => {
  if (!ready) {
    ready = env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS docs (c TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (c, id))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (c TEXT PRIMARY KEY, v INTEGER NOT NULL DEFAULT 0)')
    ]).catch((e) => { ready = null; throw e; });
  }
  return ready;
};

async function api(request, env) {
  if (!env.DB) return json({ error: 'D1 binding "DB" is missing' }, 500);
  await init(env);
  const u = new URL(request.url);
  const bump = (c) => env.DB.prepare('INSERT INTO meta (c, v) VALUES (?, 1) ON CONFLICT(c) DO UPDATE SET v = v + 1').bind(c);

  if (request.method === 'GET') {
    const vs = u.searchParams.get('versions');
    if (vs) {
      const names = vs.split(',').filter(okName);
      const { results } = await env.DB.prepare('SELECT c, v FROM meta').all();
      const out = {}; names.forEach((n) => { out[n] = 0; });
      results.forEach((r) => { if (r.c in out) out[r.c] = r.v; });
      return json(out);
    }
    const c = u.searchParams.get('c') || '';
    if (!okName(c)) return json({ error: 'bad collection' }, 400);
    const id = u.searchParams.get('id');
    if (id) {
      const row = await env.DB.prepare('SELECT data FROM docs WHERE c = ? AND id = ?').bind(c, id).first();
      return row ? new Response(row.data, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }) : json({ error: 'not found' }, 404);
    }
    const { results } = await env.DB.prepare('SELECT data FROM docs WHERE c = ?').bind(c).all();
    return json(results.map((r) => JSON.parse(r.data)));
  }

  if (request.method === 'POST') {
    const c = u.searchParams.get('c') || '';
    if (!okName(c)) return json({ error: 'bad collection' }, 400);
    let b; try { b = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
    const data = { ...(b.data || {}) }; delete data.id;
    const put = (id, obj) => env.DB.prepare('INSERT OR REPLACE INTO docs (c, id, data) VALUES (?, ?, ?)').bind(c, id, JSON.stringify({ ...obj, id }));
    if (b.op === 'add') { const id = rid(); await env.DB.batch([put(id, data), bump(c)]); return json({ id }); }
    if (!b.id) return json({ error: 'id required' }, 400);
    if (b.op === 'set') { await env.DB.batch([put(b.id, data), bump(c)]); return json({ id: b.id }); }
    if (b.op === 'update') {
      const cur = await env.DB.prepare('SELECT data FROM docs WHERE c = ? AND id = ?').bind(c, b.id).first();
      await env.DB.batch([put(b.id, { ...(cur ? JSON.parse(cur.data) : {}), ...data }), bump(c)]);
      return json({ id: b.id });
    }
    if (b.op === 'remove') {
      await env.DB.batch([env.DB.prepare('DELETE FROM docs WHERE c = ? AND id = ?').bind(c, b.id), bump(c)]);
      return json({ id: b.id });
    }
  }
  return json({ error: 'bad request' }, 400);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/db') {
      try { return await api(request, env); }
      catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }
    if (url.pathname === '/api/bot/civilians') {
      try { return await botCivilians(request, env); }
      catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
