// Data store: JSON files under data/ in a private GitHub repo.
// Reads are cached and writes are queued in localStorage, so the app works offline.
const Store = (() => {
  const API = 'https://api.github.com';
  const BRANCH = 'web-app';                    // data branch; plans and docs on the default branch stay untouched
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem('ta-' + k)) ?? d; } catch { return d; } };
  const put = (k, v) => localStorage.setItem('ta-' + k, JSON.stringify(v));
  const cfg = () => get('cfg', null);          // {repo, token}
  const subs = [];
  let status = { state: 'idle', text: '' }, onStatus = () => {}, running = null, again = false;
  const say = (state, text) => { status = { state, text }; onStatus(status); };

  class ApiError extends Error { constructor(code) { super('GitHub ' + code); this.code = code; } }
  async function api(path, opt = {}, c = cfg()) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(API + '/repos/' + c.repo + path, {
        ...opt, cache: 'no-store', signal: ctl.signal,
        headers: { Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + c.token, 'X-GitHub-Api-Version': '2022-11-28' },
      });
      if (!r.ok) throw new ApiError(r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const explain = e => ({
    401: 'Der Token ist ungültig oder abgelaufen. Bitte neu verbinden.',
    403: 'GitHub hat den Zugriff abgelehnt. Der Token braucht «Contents: Read and write», oder das Abruflimit ist erreicht.',
    404: 'Repo nicht gefunden, oder der Token hat keinen Zugriff darauf.',
  })[e.code] || (e.code ? 'GitHub meldet Fehler ' + e.code + '.' : 'Keine Verbindung.');

  const enc = o => { let s = ''; for (const b of new TextEncoder().encode(JSON.stringify(o, null, 1) + '\n')) s += String.fromCharCode(b); return btoa(s); };
  // files: {path: {sha, data}}, queue: {path: {id, type, data}}
  const view = () => {
    const out = {};
    for (const [p, f] of Object.entries(get('files', {}))) out[p] = f.data;
    for (const [p, q] of Object.entries(get('queue', {}))) {
      if (q.type === 'del') delete out[p]; else out[p] = q.type === 'merge' ? { ...out[p], ...q.data } : q.data;
    }
    return out;
  };
  const emit = () => { const v = view(); for (const f of subs) f(v); };

  async function pull() {
    let tree;
    try { tree = (await api('/git/trees/' + encodeURIComponent(BRANCH + ':data') + '?recursive=1')).tree; }
    catch (e) { if (e.code !== 404) throw e; await api(''); tree = []; }
    const old = get('files', {}), next = {}, todo = [];
    for (const t of tree) {
      if (t.type !== 'blob' || !t.path.endsWith('.json')) continue;
      const p = t.path.slice(0, -5);
      if (old[p]?.sha === t.sha) next[p] = old[p]; else todo.push([p, t.sha]);
    }
    const bad = [];
    const work = async () => { for (let j; (j = todo.pop());) {
      try { next[j[0]] = { sha: j[1], data: await api('/git/blobs/' + j[1], { raw: true }) }; }
      catch (e) { if (!(e instanceof SyntaxError)) throw e; bad.push(j[0]); if (old[j[0]]) next[j[0]] = old[j[0]]; }
    } };
    await Promise.all(Array.from({ length: 6 }, work));
    put('files', next); put('loaded', true);
    return bad;
  }

  const label = p => { const [c, id] = p.split('/'); return ({ strength: 'Krafttraining', settings: 'Einstellung' })[c] + ' ' + id; };
  async function push() {
    for (const [p, q] of Object.entries(get('queue', {}))) {
      for (let n = 0; ; n++) {
        const files = get('files', {}), f = files[p], url = '/contents/data/' + p + '.json', base = { branch: BRANCH, message: label(p) + (q.type === 'del' ? ' gelöscht' : ''), ...(f && { sha: f.sha }) };
        try {
          if (q.type === 'del') { if (f) await api(url, { method: 'DELETE', body: JSON.stringify(base) }); delete files[p]; }
          else {
            const data = q.type === 'merge' ? { ...f?.data, ...q.data } : q.data;
            const r = await api(url, { method: 'PUT', body: JSON.stringify({ ...base, content: enc(data) }) });
            files[p] = { sha: r.content.sha, data };
          }
          put('files', files);
          const now = get('queue', {}); if (now[p]?.id === q.id) { delete now[p]; put('queue', now); }
          break;
        } catch (e) { // someone else committed: fetch the current versions and retry
          if (n < 3 && (e.code === 409 || e.code === 422 || (e.code === 404 && f))) { await new Promise(r => setTimeout(r, 400 * (n + 1))); await pull(); } else throw e;
        }
      }
    }
  }
  async function once() {
    say('busy', 'Synchronisiere …');
    try {
      await push(); const bad = await pull(); emit();
      const t = new Date().toTimeString().slice(0, 5), n = Object.keys(get('queue', {})).length;
      if (bad.length) say('error', 'Nicht lesbar: ' + bad.join(', '));
      else say(n ? 'wait' : 'ok', n ? n + ' Einträge warten auf den Upload' : 'Synchronisiert um ' + t);
    } catch (e) {
      const n = Object.keys(get('queue', {})).length; emit();
      const full = e.name === 'QuotaExceededError';
      say('error', (full ? 'Der Speicher dieses Browsers ist voll.' : explain(e)) + (n ? ` ${n} ${n === 1 ? 'Eintrag wartet' : 'Einträge warten'} auf diesem Gerät.` : ''));
    }
  }
  const locked = f => navigator.locks ? navigator.locks.request('ta-sync', f) : f();
  function sync() {
    if (!cfg()) return Promise.resolve();
    if (running) { again = true; return running; }
    running = (async () => { do { again = false; await locked(once); } while (again); })().finally(() => { running = null; });
    return running;
  }
  function write(p, type, data) {
    const q = get('queue', {}), prev = q[p];
    if (type === 'merge' && prev && prev.type !== 'del') { type = prev.type; data = { ...prev.data, ...data }; }
    q[p] = { id: Math.random().toString(36).slice(2), type, data };
    put('queue', q); emit(); sync();
  }
  return {
    cfg, sync, explain, view,
    loaded: () => get('loaded', false),
    pending: () => Object.keys(get('queue', {})).length,
    status: f => { onStatus = f; f(status); },
    subscribe: f => { subs.push(f); f(view()); },
    async connect(repo, token) {
      const r = await api('', {}, { repo, token });
      if (!r.private) { const e = new Error(); e.text = 'Dieses Repo ist öffentlich. Bitte ein privates Repo verwenden.'; throw e; }
      const old = cfg(); if (old && old.repo !== repo) { put('files', {}); put('queue', {}); }
      put('cfg', { repo, token }); sync();
    },
    disconnect() { for (const k of ['cfg', 'files', 'queue', 'loaded']) localStorage.removeItem('ta-' + k); },
    doc: p => ({ set: async d => write(p, 'set', d), update: async d => write(p, 'merge', d), delete: async () => write(p, 'del') }),
  };
})();
