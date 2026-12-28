/* DEMO CONNECTION — replaces Firebase in the demo copy of the dealer site (site/demo/site/).
   Same calls as the real fb.js (window.claude.use('db' | 'user' | 'downloads') and window.cccFb), but everything stays in this
   browser tab (sessionStorage): forms, the cart, customer accounts and the personal area work, and NOTHING is sent anywhere —
   no lead reaches the CCC leads center and no e-mail is sent. The leads center (#admin) cannot be signed in to here. */
(function(){
  const KEY = 'ccc_demo_db';
  let store = {};
  try { store = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch(e) { store = {}; }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch(e) {} };
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const col = c => (store[c] = store[c] || {});
  const snap = (c, id) => ({id, exists: id in col(c), data: () => clone(col(c)[id])});
  function docRef(c, id){
    return {
      id, _c: c,
      async get(){ return snap(c, id); },
      async set(d, o){ col(c)[id] = o && o.merge ? Object.assign({}, col(c)[id] || {}, clone(d)) : clone(d); save(); },
      async update(d){ if (!(id in col(c))) throw Object.assign(new Error('not-found'), {code: 'not-found'}); Object.assign(col(c)[id], clone(d)); save(); },
      async delete(){ delete col(c)[id]; save(); }
    };
  }
  function query(c){
    const q = {
      doc: id => docRef(c, id || Math.random().toString(36).slice(2)),
      orderBy: () => q, limit: () => q, where: () => q,
      async get(){ return {docs: Object.keys(col(c)).map(id => snap(c, id)), size: Object.keys(col(c)).length}; },
      onSnapshot(cb){ setTimeout(() => cb({docs: Object.keys(col(c)).map(id => snap(c, id))}), 0); return () => {}; },
      async add(d){ const r = docRef(c, Math.random().toString(36).slice(2)); await r.set(d); return r; }
    };
    return q;
  }
  const db = {
    collection: query,
    async runTransaction(fn){
      const tx = {get: r => r.get(), set(r, d, o){ r.set(d, o); return tx; }, update(r, d){ r.update(d); return tx; }, delete(r){ r.delete(); return tx; }};
      return fn(tx);
    }
  };
  // one demo visitor id per tab
  let uid = null; try { uid = sessionStorage.getItem('ccc_demo_uid'); } catch(e) {}
  if (!uid){ uid = 'demo-' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('ccc_demo_uid', uid); } catch(e) {} }
  let current = null; const listeners = [];
  try { current = JSON.parse(sessionStorage.getItem('ccc_demo_user') || 'null'); } catch(e) {}
  const setUser = u => { current = u; try { sessionStorage.setItem('ccc_demo_user', JSON.stringify(u)); } catch(e) {} listeners.forEach(cb => { try { cb(u); } catch(e) {} }); return u; };
  const denied = () => Promise.reject(Object.assign(new Error('demo'), {code: 'auth/operation-not-allowed'}));
  const user = {async id(){ return uid; }, async isOwner(){ return false; }};
  const downloads = {async save(){}};
  window.cccFb = {
    OWNER: '', CFG: {}, NOTIFY: {serviceId: '', templateId: '', publicKey: ''},   // empty = no e-mail
    async init(){ return {db}; },
    isOwnerUser: () => false,
    // a customer account lives only in this tab
    async customerRegister(email){ return setUser({uid, email: String(email || ''), isAnonymous: false}); },
    async resetPassword(){},
    async onAuth(cb){ listeners.push(cb); setTimeout(() => cb(current), 0); return () => {}; },
    async current(){ return current; },
    async signIn(email){ if (current && current.email === email) return current; return denied(); },
    signUp: denied,
    async signOut(){ setUser(null); }
  };
  window.claude = {async use(kind){ return kind === 'db' ? db : kind === 'user' ? user : kind === 'downloads' ? downloads : null; }};
})();
