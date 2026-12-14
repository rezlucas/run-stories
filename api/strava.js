// Conexão com o Strava (função da Vercel).
// O Client ID e o Client Secret ficam só nas variáveis de ambiente STRAVA_CLIENT_ID e STRAVA_CLIENT_SECRET.
// Os códigos de acesso do Strava ficam em cookies HttpOnly: o código da página não consegue lê-los.
const crypto = require('crypto');

const AUTH = 'https://www.strava.com/oauth';
const API = 'https://www.strava.com/api/v3';
const DAY = 86400;

const readCookies = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(c => {
  const i = c.indexOf('=');
  return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))];
}));
const cookie = (name, value, age) => `${name}=${encodeURIComponent(value)}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
const CLEAR = [cookie('rs_rt', '', 0), cookie('rs_at', '', 0)];

async function token(body) {
  const r = await fetch(`${AUTH}/token`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  if (!r.ok) return null;
  const t = await r.json();
  return t.access_token && t.refresh_token ? t : null;
}
const keep = t => [
  cookie('rs_rt', t.refresh_token, 180 * DAY),
  cookie('rs_at', `${t.expires_at}:${t.access_token}`, Math.max(60, t.expires_at - Math.floor(Date.now() / 1000)))
];

/* só o que o app usa: o detalhe do treino traz muita coisa (segmentos, voltas) */
const ACT = ['id', 'name', 'sport_type', 'type', 'workout_type', 'start_date_local', 'distance', 'moving_time', 'elapsed_time',
  'total_elevation_gain', 'average_heartrate', 'max_heartrate', 'calories', 'average_cadence', 'average_watts', 'splits_metric', 'location_city', 'description'];
const slim = a => {
  const o = {};
  for (const k of ACT) if (a[k] !== undefined && a[k] !== null) o[k] = a[k];
  if (a.map) o.map = {polyline: a.map.polyline || null, summary_polyline: a.map.summary_polyline || null};
  if (a.gear && a.gear.name) o.gear = {name: a.gear.name};
  if (Array.isArray(o.splits_metric)) o.splits_metric = o.splits_metric.map(s => ({distance: s.distance, moving_time: s.moving_time, elapsed_time: s.elapsed_time}));
  return o;
};

module.exports = async (req, res) => {
  const id = process.env.STRAVA_CLIENT_ID, secret = process.env.STRAVA_CLIENT_SECRET;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0];
  const base = `${proto}://${host}`;
  const u = new URL(req.url, base), a = u.searchParams.get('a');
  const send = (code, body, set = []) => {
    res.statusCode = code;
    res.setHeader('Cache-Control', 'no-store');
    if (set.length) res.setHeader('Set-Cookie', set);
    if (code === 302) { res.setHeader('Location', body); return res.end(); }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  };

  if (!id || !secret) return a === 'status' ? send(200, {ready: false, connected: false}) : send(503, {error: 'config'});
  const c = readCookies(req);

  if (a === 'status') return send(200, {ready: true, connected: !!c.rs_rt});

  if (a === 'login') {
    const state = crypto.randomBytes(16).toString('hex');
    const q = new URLSearchParams({client_id: id, response_type: 'code', redirect_uri: `${base}/api/strava?a=cb`,
      approval_prompt: 'auto', scope: 'read,activity:read_all', state});
    return send(302, `${AUTH}/authorize?${q}`, [cookie('rs_st', state, 600)]);
  }

  if (a === 'cb') {
    const code = u.searchParams.get('code'), state = u.searchParams.get('state'), scope = u.searchParams.get('scope') || '';
    const done = [cookie('rs_st', '', 0)];
    if (u.searchParams.get('error')) return send(302, '/?strava=cancelado', done);
    if (!code || !state || state !== c.rs_st) return send(302, '/?strava=erro', done);
    if (!/activity:read/.test(scope)) return send(302, '/?strava=permissao', done);
    const t = await token({client_id: id, client_secret: secret, code, grant_type: 'authorization_code'}).catch(() => null);
    if (!t) return send(302, '/?strava=erro', done);
    return send(302, '/?strava=ok', [...done, ...keep(t)]);
  }

  /* daqui para baixo precisa estar conectado */
  let at = null, set = [];
  const [exp, tok] = (c.rs_at || '').split(':');
  if (tok && +exp > Date.now() / 1000 + 60) at = tok;
  else if (c.rs_rt) {
    const t = await token({client_id: id, client_secret: secret, refresh_token: c.rs_rt, grant_type: 'refresh_token'}).catch(() => null);
    if (t) { at = t.access_token; set = keep(t); }
  }

  if (a === 'logout') {
    if (at) await fetch(`${AUTH}/deauthorize`, {method: 'POST', headers: {Authorization: `Bearer ${at}`}}).catch(() => {});
    return send(200, {ok: true}, CLEAR);
  }
  if (!at) return send(401, {error: 'login'}, CLEAR);

  const get = async path => {
    const r = await fetch(API + path, {headers: {Authorization: `Bearer ${at}`}});
    if (!r.ok) throw Object.assign(new Error('strava'), {status: r.status});
    return r.json();
  };
  try {
    if (a === 'list') {
      const page = Math.max(1, Math.min(50, parseInt(u.searchParams.get('page'), 10) || 1));
      const l = await get(`/athlete/activities?per_page=20&page=${page}`);
      return send(200, l.map(x => ({id: String(x.id), name: x.name, sport_type: x.sport_type || x.type, start_date_local: x.start_date_local,
        distance: x.distance, moving_time: x.moving_time, elapsed_time: x.elapsed_time})), set);
    }
    if (a === 'act') {
      const aid = u.searchParams.get('id') || '';
      if (!/^\d{1,20}$/.test(aid)) return send(400, {error: 'id'}, set);
      const [act, st] = await Promise.all([
        get(`/activities/${aid}`),
        get(`/activities/${aid}/streams?keys=distance,altitude&key_by_type=true`).catch(() => ({}))
      ]);
      const streams = {};
      for (const k of ['distance', 'altitude']) if (st && st[k] && Array.isArray(st[k].data)) streams[k] = st[k].data;
      return send(200, {act: slim(act), streams}, set);
    }
    return send(400, {error: 'acao'}, set);
  } catch (e) {
    if (e.status === 401) return send(401, {error: 'login'}, CLEAR);
    if (e.status === 429) return send(429, {error: 'limite'}, set);
    if (e.status === 404) return send(404, {error: 'nao-encontrado'}, set);
    return send(502, {error: 'strava'}, set);
  }
};
