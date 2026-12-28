/* CCC – Chick Chack Car: behaviour shared by every page (header, menu, hero video, reveal, lead forms).
   Lead forms save to CCC – LEAD CENTER (see window.CCCLeads below),
   the data the leads center (admin/) reads. Success is shown only after the save really succeeded. */
(function(){
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WA = '972545762802';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- header (transparent over the home hero) + WhatsApp button ---------- */
  const hdr = $('#hdr'), hero = $('.hero'), fab = $('#waFab');
  const onScroll = () => {
    if (hdr) hdr.classList.toggle('solid', !hero || scrollY > hero.offsetHeight - 80);
    if (fab) fab.classList.toggle('on', scrollY > (hero ? innerHeight * .8 : 200));
  };
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  /* ---------- mobile menu ---------- */
  const mb = $('#menuBtn');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); if (mb){ mb.setAttribute('aria-expanded', String(open)); mb.setAttribute('aria-label', open ? 'סגירת תפריט' : 'פתיחת תפריט'); } };
  if (mb) mb.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth > 1080) setMenu(false); });

  /* ---------- home hero video: plays once, stops on the last shot (the poster) ---------- */
  const vid = $('#heroVid');
  if (vid && !reduce && !(navigator.connection && navigator.connection.saveData)){
    vid.src = vid.dataset[matchMedia('(max-aspect-ratio: 1/1)').matches ? 'portrait' : 'wide'];
    vid.addEventListener('canplay', () => { vid.classList.add('on'); vid.play().catch(() => vid.classList.remove('on')); }, {once: true});
    vid.load();
  }

  /* ---------- reveal on scroll ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px', threshold: .08}) : null;
  $$('.rv, #aboutImg').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  /* ---------- FAQ: one answer open at a time ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('.faq details[open]').forEach(o => { if (o !== d) o.open = false; }); }));
  if (location.hash && $('.faq')){ const d = document.getElementById(location.hash.slice(1)); if (d && d.tagName === 'DETAILS') d.open = true; }


})();

/* CCC – LEAD CENTER: the one way every form on the site creates a lead.
   Saves to Firestore ccc_leads/<number> in one transaction with the counter (ccc_meta/counter) and the submission id
   (ccc_sids/<sid>): the same form can never create two leads. firestore.rules validate every field on the server.
   If the new rules are not published yet (permission denied), the lead is saved in the old leads collection instead,
   so no inquiry is lost; the leads center shows those under "ארכיון". Success is shown only after a real save. */
window.CCCLeads = (function(){
  const WA = '972545762802';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const newSid = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map(b => b.toString(36).padStart(2, '0')).join('').replace(/[^a-z0-9]/gi, '').slice(0, 20).padEnd(16, 'x'); };
  const phoneOk = v => /^0(5\d|[2-4]|[89]|7\d)\d{7}$/.test(v);
  const mailOk = v => !v || /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(v);
  const SOURCES = {contact: 'טופס יצירת קשר', quote: 'בקשת הצעת מחיר', package: 'בחירת חבילה', home: 'עמוד הבית', services: 'עמוד השירותים',
    demo: 'עמוד ההדגמה', process: 'עמוד תהליך העבודה', pricing: 'עמוד החבילות', about: 'עמוד אודות', faq: 'עמוד השאלות'};

  async function settings(db){ try { const d = await db.collection('ccc_meta').doc('settings').get(); return d.exists ? d.data() : {}; } catch(e) { return {}; } }
  function notify(a, num){
    try { const N = window.cccFb && cccFb.NOTIFY;
      if (N && N.publicKey && N.serviceId && N.templateId) fetch('https://api.emailjs.com/api/v1.0/email/send', {method: 'POST', headers: {'Content-Type': 'application/json'}, keepalive: true,
        body: JSON.stringify({service_id: N.serviceId, template_id: N.templateId, user_id: N.publicKey, template_params: {name: a.name, phone: a.phone,
          car: (num ? 'ליד #' + num + ' · ' : '') + [a.business, a.bizType, a.service || a.pkg].filter(Boolean).join(' · '),
          type: SOURCES[a.source] || a.source, time: new Date().toLocaleString('he-IL'), link: 'https://www.chiccheckcar.co.il/admin/'}})}).catch(() => {});
    } catch(e) {}
  }
  // the old way (leads/<uid> with a request list): used only while the new rules are not published
  async function saveLegacy(db, uid, a){
    const ref = db.collection('leads').doc(uid), now = new Date().toISOString(), rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const detail = ('פנייה מאתר CCC: ' + [a.business, a.bizType, a.service, a.pkg].filter(Boolean).join(' · ')).slice(0, 300);
    await db.runTransaction(async tx => {
      const ex = await tx.get(ref), cur = ex.exists ? (ex.data() || {}) : {};
      if ((cur.reqs || []).some(q => q.sid === a.sid)) return;
      const rq = {rid, sid: a.sid, ts: now, src: 'agency', car: '', detail, name: a.name, phone: a.phone, city: '', status: 'new', note: '', unseen: true,
        agency: {name: a.name, agency: a.business, phone: a.phone, email: a.email, bizType: a.bizType, service: a.service, pkg: a.pkg, source: a.source, page: a.page, msg: a.msg}};
      const data = {name: a.name, phone: a.phone, src: 'agency', ts: now, last: detail, unseen: true,
        history: (cur.history || []).concat([{ts: now, src: 'agency', car: '', detail}]).slice(-40), reqs: (cur.reqs || []).concat([rq]).slice(-60)};
      if (ex.exists){ if (!cur.status || ['cold', 'lost', 'noans'].includes(cur.status)) data.status = 'new'; tx.update(ref, data); }
      else tx.set(ref, Object.assign({status: 'new', city: '', car: ''}, data));
    });
  }
  async function submit(a){
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const uid = await user.id();
    const lead = {name: a.name, business: a.business || '', phone: a.phone, email: a.email || '', bizType: a.bizType, service: a.service || '',
      pkg: a.pkg || '', source: a.source, page: a.page, msg: a.msg || '', status: 'new', notes: '', sid: a.sid, createdBy: uid,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      history: [{ts: new Date().toISOString(), by: 'אתר', action: 'הפנייה התקבלה מ' + (SOURCES[a.source] || a.source) + ' (' + a.page + ')'}]};
    if (a.extra && (a.extra.stock || a.extra.hasSite)) lead.extra = {stock: a.extra.stock || '', hasSite: a.extra.hasSite || ''};
    if (a.test) lead.test = true;
    let num = 0, again = false;
    try {
      const sidRef = db.collection('ccc_sids').doc(a.sid), ctr = db.collection('ccc_meta').doc('counter');
      num = await db.runTransaction(async tx => {
        const s = await tx.get(sidRef); if (s.exists){ again = true; return s.data().num; }   // already saved: never twice
        const c = await tx.get(ctr); const n = (c.exists ? c.data().n : 0) + 1;
        tx.set(ctr, {n}); tx.set(db.collection('ccc_leads').doc(String(n)), Object.assign({num: n}, lead)); tx.set(sidRef, {num: n});
        return n;
      });
    } catch(e) {
      if (!e || e.code !== 'permission-denied') throw e;
      await saveLegacy(db, uid, a);                                                   // new rules not published yet
    }
    if (!again){ const st = await settings(db); if (st.emailNotify !== false) notify(a, num); }   // one e-mail per lead
    return num;
  }

  function wire(form){
    const q = n => form.querySelector('[name="' + n + '"]');
    const msg = form.querySelector('.form-msg'), send = form.querySelector('[type=submit]'), label = send.textContent;
    const source0 = form.dataset.source || 'contact';
    let sid = newSid();
    // a package or service chosen on another page arrives as ?service=... / ?pkg=...
    try { const u = new URLSearchParams(location.search);
      const sv = u.get('service'), pk = u.get('pkg');
      if (sv && q('service') && [...q('service').options].some(o => o.value === sv)) q('service').value = sv;
      if (pk && q('pkg') && [...q('pkg').options].some(o => o.value === pk)) q('pkg').value = pk;
    } catch(e) {}
    const source = () => { try { const u = new URLSearchParams(location.search); if (u.get('pkg')) return 'package'; if (u.get('service')) return 'quote'; } catch(e) {} return source0; };
    function err(n, t){ const p = form.querySelector('[data-e="' + n + '"]'); if (p) p.textContent = t || ''; const i = q(n); if (i && i.type !== 'radio' && i.type !== 'checkbox') i.classList.toggle('bad', !!t); return !t; }
    form.addEventListener('input', e => { if (e.target.name) err(e.target.name, ''); });
    form.addEventListener('change', e => { if (e.target.name) err(e.target.name, ''); });
    form.addEventListener('submit', async e => {
      e.preventDefault(); if (send.disabled) return;
      const v = n => (q(n) && q(n).type !== 'radio' ? q(n).value : (form.querySelector('[name="' + n + '"]:checked') || {}).value || '').trim();
      const a = {name: v('name').slice(0, 80), business: v('business').slice(0, 100), phone: v('phone').replace(/\D/g, '').replace(/^972/, '0'),
        email: v('email').slice(0, 120), bizType: v('bizType'), service: v('service').slice(0, 100), pkg: v('pkg'), msg: v('msg').slice(0, 2000),
        extra: {stock: v('stock'), hasSite: v('hasSite')}, source: source(), page: (location.pathname.replace(/index\.html$/, '') || '/').slice(0, 120), sid};
      const checks = [
        err('name', a.name.split(/\s+/).filter(Boolean).length >= 2 ? '' : 'כתבו שם פרטי ושם משפחה.'),
        q('business') && q('business').required ? err('business', a.business.length >= 2 ? '' : 'כתבו את שם העסק.') : true,
        err('phone', phoneOk(a.phone) ? '' : 'הזינו מספר טלפון תקין, לדוגמה 0501234567.'),
        q('email') ? err('email', mailOk(a.email) ? '' : 'הזינו כתובת דוא"ל תקינה, או השאירו ריק.') : true,
        err('bizType', a.bizType ? '' : 'בחרו את סוג העסק.'),
        q('service') && q('service').required ? err('service', a.service ? '' : 'בחרו שירות.') : true,
        form.querySelector('[name=hasSite]') ? err('hasSite', a.extra.hasSite ? '' : 'בחרו כן או לא.') : true,
        err('ok', q('ok').checked ? '' : 'צריך לאשר את מדיניות הפרטיות כדי לשלוח.')
      ].every(Boolean);
      if (!ok_(checks)) return;
      send.disabled = true; send.textContent = 'שולחים…'; if (msg) msg.textContent = '';
      try {
        const num = await Promise.race([submit(a), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 20000))]);
        form.innerHTML = '<div class="form-done" role="status" tabindex="-1"><svg viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="none" stroke="#000" stroke-width="1.5"/><path d="m18 29 7 7 14-15" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
          + '<h3>הפנייה התקבלה.</h3><p>תודה, ' + esc(a.name.split(/\s+/)[0]) + '. נחזור אליכם בהקדם למספר <span class="ltr">' + esc(a.phone) + '</span>.' + (num ? ' מספר הפנייה: <b class="ltr">#' + num + '</b>.' : '') + '</p>'
          + '<a class="btn btn-l" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('שלום, השארתי פרטים באתר CCC' + (num ? ' (פנייה #' + num + ')' : '') + '.') + '" target="_blank" rel="noopener">רוצים מענה מהיר? כתבו לנו ב-WhatsApp</a></div>';
        form.querySelector('.form-done').focus();
      } catch(x) {
        send.disabled = false; send.textContent = label;              // same sid: a retry can never create a second lead
        const t = 'שלום, אני ' + a.name + (a.business ? ' מ' + a.business : '') + '.\nטלפון: ' + a.phone + (a.bizType ? '\nסוג העסק: ' + a.bizType : '') + (a.service ? '\nשירות: ' + a.service : '') + (a.pkg ? '\nחבילה: ' + a.pkg : '') + (a.msg ? '\n' + a.msg : '');
        if (msg) msg.innerHTML = 'הפנייה לא נשמרה בגלל תקלת חיבור. אפשר לנסות שוב, או <a href="https://wa.me/' + WA + '?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">לשלוח את הפרטים ב-WhatsApp</a>.';
      }
    });
    function ok_(good){ if (good) return true; const f = form.querySelector('.err:not(:empty)'); const i = f && f.closest('.f').querySelector('input,select,textarea'); if (i) i.focus(); return false; }
  }
  return {submit, wire, SOURCES};
})();
/* every form with data-lead-form -> CCC – LEAD CENTER */
document.querySelectorAll('form[data-lead-form]').forEach(f => window.CCCLeads.wire(f));


/* demo frame: desktop / mobile switch */
document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => {
  const box = b.closest('[data-demo-wrap]') || document;
  box.querySelectorAll('[data-dev]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const d = box.querySelector('.device'); if (d) d.classList.toggle('mobile', b.dataset.dev === 'mobile');
}));

/* scrollable nav bar: bring the current page into view */
(function(){ const a = document.querySelector('.subnav [aria-current="page"]'); if (a) a.scrollIntoView({block: 'nearest', inline: 'center'}); })();
