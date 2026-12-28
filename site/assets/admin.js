/* Leads center (team only, index.html#admin). Moved unchanged from the dealer site (branch backup/dealer-site). */
(function(){
  const $a = id => document.getElementById(id);
  const panel = $a('adm'), fab = $a('leadsFab');
  const STATUS = [
    ['new','חדש','#2f6fed'],['work','בטיפול','#e08a00'],['meet','פגישה נקבעה','#7c4ddb'],['quote','הצעת מחיר נשלחה','#0c97b8'],
    ['uw','בתהליך חיתום','#c2417a'],['won','עסקה נסגרה','#18965a'],['lost','לא רלוונטי','#8b9098'],['noans','אין מענה','#d64545'],['cold','לקוח קר','#6b8aa6']];
  const SC = Object.fromEntries(STATUS.map(s => [s[0], s[2]]));
  const ICON = {
    wa: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="M9 9h10v11H9zM5 15V4h10"/></svg>',
    ok: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/></svg>'};
  const initials = n => { const p = String(n||'').trim().split(/\s+/).filter(Boolean); return p.length ? (p[0][0] + (p[1] ? p[1][0] : '')) : '?'; };
  const hue = s => { let x = 0; for (const c of String(s||'')) x = (x*31 + c.charCodeAt(0)) % 360; return x; };
  const avatar = n => { const a = el('span','adm-av', initials(n)); a.style.setProperty('--h', hue(n)); a.setAttribute('aria-hidden','true'); return a; };
  const dot = k => { const d = el('i','adm-dot'); d.style.background = k ? SC[k] : 'var(--a-acc)'; return d; };
  const SL = Object.fromEntries(STATUS.map(s => [s[0], s[1]]));
  let db = null, user = null, myId = null, owner = false, ownerIn = false, ownerHas = false, agent = null, rows = [], unsub = null, view = 'list', filt = '', listening = false;
  let accts = {}, apprs = {}, accListening = false, loadErr = '', raw = {};
  const fmtPhone = p => { p = String(p||''); return p.length === 10 ? p.slice(0,3)+'-'+p.slice(3) : p; };
  const intl = p => { p = String(p||'').replace(/\D/g,''); return p.startsWith('0') ? '972' + p.slice(1) : p; };
  const when = ts => ts ? new Date(ts).toLocaleString('he-IL',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'}) : '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const st = r => SL[r.status] ? r.status : 'new';
  const SRCL = {gate:'מסך כניסה', promo:'מודעת Lynk & Co (מסך כניסה)', form:'טופס פנייה', cart:'סל קניות', car:'עמוד רכב', wa:'וואטסאפ', me:'אזור אישי', agency:'פנייה מסוכנות (אתר CCC)', manual:'הוזן ידנית', finance:'מחשבון מימון', loan:'בדיקת זכאות'};
  const srcL = s => SRCL[s] || 'מסך כניסה';
  const hist = r => Array.isArray(r.history) ? r.history : [];
  const nisA = n => '₪' + Math.round(+n || 0).toLocaleString('he-IL');
  function loanBox(r){
    const L = r.loan; if (!L || !L.idn) return null;
    const box = el('div','adm-loan'); box.append(el('b', null, 'בדיקת זכאות למימון · ' + when(L.ts)));
    const dl = el('dl');
    [['רכב', L.car], ['סכום מימון', L.amount ? nisA(L.amount) : ''], ['ת"ז', L.idn], ['תאריך לידה', L.dob ? L.dob.split('-').reverse().join('/') : ''], ['אימייל', L.email], ['תעסוקה', L.emp], ['הכנסה נטו', L.income ? nisA(L.income) : ''], ['בנק', L.bank]].forEach(([k, v]) => { if (v){ dl.append(el('dt', null, k), el('dd', null, String(v))); } });
    box.append(dl); return box;
  }
  function histBox(r, n){
    const hs = hist(r).slice(-n).reverse(); if (!hs.length) return null;
    const ul = el('ul','adm-hist');
    for (const x of hs){ const li = el('li'); li.append(el('span','adm-hist-t', when(x.ts)), el('span', null, x.detail || ((srcL(x.src)) + (x.car ? ' · ' + x.car : '')))); ul.append(li); }
    return ul;
  }
  view = 'list'; try { localStorage.removeItem('ccc_adm_view'); } catch(e) {}

  function listen(){
    if (listening) return; listening = true;
    unsub = db.collection('leads').orderBy('ts','desc').limit(1000).onSnapshot(snap => { loadErr = '';
      raw = {}; snap.docs.forEach(d => raw[d.id] = d.data() || {});
      // leads merged in the System Audit (audit.html) stay in the database but are not listed twice
      rows = snap.docs.filter(d => { const x = d.data() || {}; return !x.mergedInto && !x.test; }).flatMap(d => { const x = d.data() || {}, rq = (Array.isArray(x.reqs) ? x.reqs : []).filter(q => !q.mergedInto);
        if (!rq.length) return [Object.assign({}, x, {id: d.id, _doc: d.id})];
        return rq.map(q => Object.assign({}, x, {loan: null, car: '', last: ''}, q, {id: d.id + '~' + q.rid, _doc: d.id, _rid: q.rid, name: q.name || x.name, phone: q.phone || x.phone, city: q.city || x.city, last: q.detail, status: q.status || 'new', note: q.note || '', unseen: !!q.unseen, ts: q.ts})); })
        .sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
      tryPendLead();
      if (drId && !$a('admDr').hidden && !($a('drBody').contains(document.activeElement) && document.activeElement.matches('textarea'))) drawDrawer();
      refreshFab();
      if (!panel.hidden) draw();
    }, () => { loadErr = (agent && !owner) ? 'agent' : 'err'; listening = false; if (!panel.hidden) draw(); });
    // purchase-process stage per request (progress/<customerUid>), shown to the customer in the personal area
    db.collection('progress').onSnapshot(s => { PROG = {}; progErr = ''; s.docs.forEach(d => PROG[d.id] = d.data() || {}); if (drId && !$a('admDr').hidden) drawDrawer(); },
      e => { progErr = (e && e.code) || 'err'; });
  }
  let PROG = {}, progErr = '';
  function stageBox(r){
    const S = window.CCC_STAGES, L = window.CCC_STAGE_LABEL, box = el('div','adm-stage');
    const p = ((PROG[r._doc] || {}).reqs || {})[r._rid] || null, cur = p && p.stage ? +p.stage : 2, res = p && p.result || '';
    const sel = document.createElement('select'); sel.className = 'adm-stage-sel'; sel.setAttribute('aria-label', 'שלב בתהליך הרכישה');
    for (let n = 1; n <= 12; n++){
      if (n === 7){ [['approved','המימון אושר'], ['rejected','המימון נדחה']].forEach(([v, t]) => { const o = new Option('7. ' + t, '7:' + v); if (cur === 7 && res === v) o.selected = true; sel.add(o); }); continue; }
      const o = new Option(n + '. ' + S[n], String(n)); if (n === cur) o.selected = true; sel.add(o);
    }
    if (!owner){ sel.disabled = true; sel.title = 'רק הבעלים (ankermeir2005@gmail.com) יכול לשנות סטטוס של לקוח.'; }
    sel.addEventListener('change', async () => {
      if (!owner){ toast('רק הבעלים (ankermeir2005@gmail.com) יכול לשנות סטטוס של לקוח.'); return; }
      const [st, rs] = sel.value.split(':'), stage = +st, result = rs || null, ts = new Date().toISOString(); let by = ''; try { by = ((await cccFb.current()) || {}).email || ''; } catch(_) {}
      try { await db.collection('progress').doc(r._doc).set({updatedAt: ts, reqs: {[r._rid]: {stage, result, ts, by, log: firebase.firestore.FieldValue.arrayUnion({stage, result, ts, by})}}}, {merge: true});
        toast('השלב עודכן. הלקוח יראה אותו באזור האישי.'); }
      catch(e){ toast(e && e.code === 'permission-denied' ? 'אין הרשאה: יש לפרסם ב-Firebase את כללי האבטחה המעודכנים (firestore.rules), ולהיות מחוברים כבעלים.' : 'העדכון נכשל. נסו שוב.'); sel.value = cur === 7 ? '7:' + res : String(cur); }
    });
    box.append(sel);
    if (!p) box.append(el('p','adm-muted','עדיין לא עודכן שלב. הלקוח רואה: "' + S[2] + '".'));
    if (!owner) box.append(el('p','adm-muted','רק הבעלים (ankermeir2005@gmail.com) יכול לשנות סטטוס של לקוח.'));
    const log = p && Array.isArray(p.log) ? p.log.slice(-4).reverse() : [];
    if (log.length){ const ul = el('ul','adm-hist'); log.forEach(x => { const li = el('li'); li.append(el('span','adm-hist-t', when(x.ts)), el('span', null, L(+x.stage, x.result) + (x.by ? ' · ' + x.by : ''))); ul.append(li); }); box.append(ul); }
    if (progErr) box.append(el('p','adm-muted', progErr === 'permission-denied' ? 'כדי לשמור שלבים יש לפרסם ב-Firebase את כללי האבטחה המעודכנים (הקובץ firestore.rules).' : 'לא ניתן לקרוא את שלבי התהליך כרגע.'));
    return box;
  }
  // ---- staff accounts (owner side) ----
  function listenAccounts(){
    if (accListening || !owner) return; accListening = true;
    db.collection('accounts').onSnapshot(s => { accts = {}; s.docs.forEach(d => accts[d.id] = d.data() || {}); refreshFab(); if (!panel.hidden) draw(); }, () => {});
    db.collection('approvals').onSnapshot(s => { apprs = {}; s.docs.forEach(d => apprs[d.id] = d.data() || {}); refreshFab(); if (!panel.hidden) draw(); }, () => {});
  }
  // an account is pending while no decision was made after its latest request
  const accState = id => { const a = accts[id], p = apprs[id]; if (!a || a.role === 'owner') return null; if (!p || (a.ts && p.ts && a.ts > p.ts)) return 'pending'; return p.status === 'approved' ? 'approved' : 'rejected'; };
  const pendingAcc = () => Object.keys(accts).filter(id => accState(id) === 'pending');
  function refreshFab(){
    const n = rows.filter(r => st(r) === 'new').length, a = pendingAcc().length;
    fab.textContent = 'ניהול לידים' + (n ? ' (' + n + ' חדשים)' : '') + (a ? ' · ' + a + ' בקשות חשבון' : '');
  }
  async function decide(id, status){
    try { await db.collection('approvals').doc(id).set({status, ts: new Date().toISOString()}); toast(status === 'approved' ? 'החשבון אושר' : 'הבקשה בוטלה'); }
    catch(e){ toast('הפעולה נכשלה, נסו שוב.'); }
  }
  // ---- staff auth (visitor side) ----
  function authMsg(m, ok){ const n = $a('authMsg'); n.textContent = m; n.hidden = !m; n.classList.toggle('ok', !!ok); }
  function authTab(t){ document.querySelectorAll('[data-auth]').forEach(b => b.classList.toggle('on', b.dataset.auth === t)); $a('authLogin').hidden = t !== 'login'; $a('authReg').hidden = t !== 'reg'; authMsg(''); }
  const noAccess = 'אין חיבור למערכת כרגע. בדקו את החיבור לאינטרנט ונסו שוב.';
  const fbErr = c => ({'auth/email-already-in-use': 'כבר קיים חשבון עם האימייל הזה. עברו ל"התחברות".', 'auth/weak-password': 'הסיסמה צריכה להכיל לפחות 6 תווים.', 'auth/invalid-email': 'האימייל לא תקין.', 'auth/too-many-requests': 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.'})[c];
  // staff account: Firebase Auth user + accounts/<uid>; the owner approves it in the leads center
  async function register(e){
    e.preventDefault();
    const name = $a('arName').value.trim(), email = $a('arEmail').value.trim().toLowerCase(), phone = $a('arPhone').value.replace(/\D/g,''), pw = $a('arPw').value, pw2 = $a('arPw2').value;
    if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return authMsg('יש למלא שם ואימייל תקין.');
    if (pw.length < 6) return authMsg('הסיסמה צריכה להכיל לפחות 6 תווים.');
    if (pw !== pw2) return authMsg('הסיסמאות לא תואמות.');
    if (!db || !window.cccFb) return authMsg(noAccess);
    try {
      const u = await cccFb.signUp(email, pw); myId = u.uid;
      const doc = {name, email, phone, ts: new Date().toISOString()};
      if (cccFb.isOwnerUser(u)){
        doc.role = 'owner'; await db.collection('accounts').doc(myId).set(doc);
        owner = true; ownerIn = true; e.target.reset(); return showApp();
      }
      await db.collection('accounts').doc(myId).set(doc);
      await cccFb.signOut(); myId = null;
      e.target.reset(); authTab('login'); $a('alEmail').value = email;
      authMsg('הבקשה נשלחה למנהל. אחרי שהחשבון יאושר אפשר יהיה להתחבר.', true);
    } catch(err){ authMsg(fbErr(err && err.code) || noAccess); }
  }
  async function login(e){
    e.preventDefault();
    const email = $a('alEmail').value.trim().toLowerCase(), pw = $a('alPw').value;
    if (!email || !pw) return authMsg('יש להזין אימייל וסיסמה.');
    if (!db || !window.cccFb) return authMsg(noAccess);
    let u;
    try { u = await cccFb.signIn(email, pw); }
    catch(err){ return authMsg(err && err.code === 'auth/too-many-requests' ? fbErr(err.code) : (err && err.code === 'auth/network-request-failed' ? noAccess : 'אימייל או סיסמה שגויים.')); }
    myId = u.uid; $a('alPw').value = '';
    if (cccFb.isOwnerUser(u)){ owner = true; ownerIn = true; return showApp(); }
    try {
      const [a, p] = await Promise.all([db.collection('accounts').doc(myId).get(), db.collection('approvals').doc(myId).get()]);
      const acc = a.exists ? a.data() : null, ap = p.exists ? p.data() : null;
      let m = '';
      if (!acc) m = 'לחשבון הזה אין גישה לאזור הצוות.';
      else if (!ap || (acc.ts && ap.ts && acc.ts > ap.ts)) m = 'החשבון שלך ממתין לאישור מנהל.';
      else if (ap.status !== 'approved') m = 'בקשת פתיחת החשבון לא אושרה.';
      if (m){ await cccFb.signOut(); myId = null; return authMsg(m); }
      agent = {name: acc.name, email};
      showApp();
    } catch(_) { authMsg('ההתחברות נכשלה, נסו שוב.'); }
  }
  async function restoreAgent(){
    try {
      const [a, p] = await Promise.all([db.collection('accounts').doc(myId).get(), db.collection('approvals').doc(myId).get()]);
      const acc = a.exists ? a.data() : null, ap = p.exists ? p.data() : null;
      if (acc && ap && ap.status === 'approved' && !(acc.ts > ap.ts)) agent = {name: acc.name, email: acc.email};
    } catch(_) {}
  }
  async function logout(){ try { await cccFb.signOut(); } catch(_) {} location.hash = ''; location.reload(); }
  function ownerMode(){
    $a('admAuthT').textContent = 'אזור אישי לצוות';
    $a('admAuthSub').textContent = 'כניסה למנהל, לסוכנים ולעובדי Chick Chack Car';
    $a('admAuthTabs').hidden = false;
    $a('arSubmit').textContent = 'שליחת בקשה לפתיחת חשבון';
    $a('arNote').hidden = false;
  }
  function showApp(){
    $a('admLocked').hidden = true; $a('admApp').hidden = false;
    $a('admWho').hidden = !(agent || ownerIn); $a('admWho').textContent = agent ? agent.name : 'מנהל';
    $a('admLogout').hidden = !(agent || ownerIn);
    listen(); listenAccounts(); draw(); tryPendLead();
  }
  function openAdmin(){
    panel.hidden = false; document.documentElement.style.overflow = 'hidden';
    if ((owner && ownerIn) || agent) return showApp();
    $a('admApp').hidden = true; $a('admLocked').hidden = false; $a('admWho').hidden = true; $a('admLogout').hidden = true;
    ownerMode(); authTab('login'); $a('alEmail').focus();
  }
  function closeAdmin(){ panel.hidden = true; document.documentElement.style.overflow = ''; }

  function filtered(){
    const q = $a('admSearch').value.trim().toLowerCase();
    return rows.filter(r => (!filt || st(r) === filt) && (!q || [r.name, r.phone, fmtPhone(r.phone), r.city, r.car, r.note, r.last, r.loan && r.loan.idn, r.loan && r.loan.email].join(' ').toLowerCase().includes(q)));
  }
  function drawSide(){
    const nav = $a('admSide'), fq = $a('admSideQ').value.trim();
    const items = [['', 'כל הלידים', '00', rows.length]].concat(STATUS.map(([k,l], i) => [k, l, '0' + (i+1), rows.filter(r => st(r) === k).length]));
    if (owner) items.push(['acc', 'בקשות לפתיחת חשבון', '', pendingAcc().length]);
    nav.replaceChildren(...items.filter(it => !fq || it[1].includes(fq)).map(([k, l, num, n]) => {
      const b = el('button', 'adm-nav' + (k === filt ? ' on' : '') + (k === 'acc' ? ' adm-nav-acc' + (n ? ' hot' : '') : '')); b.type = 'button';
      if (SC[k]) b.style.setProperty('--c', SC[k]);
      const t = el('span', 'adm-nav-t');
      if (k === 'acc'){ const ic = el('span','adm-nav-ic'); ic.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M15 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 3 17.5V19M9 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19 8v6M16 11h6"/></svg>'; t.append(ic, document.createTextNode(l)); }
      else t.append(dot(k), el('span','adm-nav-num', num), document.createTextNode(l));
      b.append(t, el('span', 'adm-nav-n', String(n)));
      b.addEventListener('click', () => { filt = k; draw(); });
      return b;
    }));
  }
  function statusSelect(r){
    const s = el('select','adm-sel'); s.setAttribute('aria-label','סטטוס');
    STATUS.forEach(([v,l]) => { const o = el('option', null, l); o.value = v; if (v === st(r)) o.selected = true; s.append(o); });
    s.style.setProperty('--c', SC[st(r)]);
    s.addEventListener('click', e => e.stopPropagation());
    s.addEventListener('change', () => { s.style.setProperty('--c', SC[s.value]); save(r.id, {status: s.value}); });
    if (!owner){ s.disabled = true; s.title = 'רק הבעלים (ankermeir2005@gmail.com) יכול לשנות סטטוס של לקוח.'; }
    return s;
  }
  function actions(r){
    const box = el('div','adm-acts');
    const wa = el('a','adm-ibtn wa'); wa.innerHTML = ICON.wa; wa.title = 'וואטסאפ'; wa.setAttribute('aria-label','שליחת וואטסאפ'); wa.href = 'https://wa.me/' + intl(r.phone) + '?text=' + encodeURIComponent('שלום ' + (r.name||'') + ', כאן Chick Chack Car. ראינו שהשארת פרטים באתר, נשמח לעזור.'); wa.target = '_blank'; wa.rel = 'noopener';
    const cp = el('button','adm-ibtn'); cp.type = 'button'; cp.innerHTML = ICON.copy; cp.title = 'העתקת טלפון'; cp.setAttribute('aria-label','העתקת טלפון');
    cp.addEventListener('click', async e => { e.stopPropagation(); try { await navigator.clipboard.writeText(String(r.phone||'')); cp.innerHTML = ICON.ok; cp.classList.add('done'); } catch(_) { toast(String(r.phone||'')); } setTimeout(() => { cp.innerHTML = ICON.copy; cp.classList.remove('done'); }, 1500); });
    box.append(wa, cp); return box;
  }
  function noteBox(r){
    const n = el('textarea','adm-note'); n.placeholder = 'הערה פנימית…'; n.value = r.note || ''; n.rows = 2;
    let t = 0; n.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => save(r.id, {note: n.value.slice(0, 500)}), 700); });
    return n;
  }
  function empty(){ const d = el('div','adm-empty'); const ill = el('span','adm-empty-ill'); ill.innerHTML = '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><rect x="10" y="14" width="44" height="38" rx="8" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M10 26h44M22 36h20M22 43h12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>'; d.append(ill); d.append(el('b', null, 'לא נמצאו רשומות'), el('span', null, 'התחל להוסיף רשומות על ידי לחיצה על הכפתור "חדש" למעלה')); return d; }

  const intlPlus = p => { const d = String(p||'').replace(/\D/g,''); return d ? '+' + (d.startsWith('0') ? '972' + d.slice(1) : d) : ''; };
  const ST_IC = {new:'NEW', work:'☎', meet:'📅', quote:'₪', uw:'✎', won:'✓', lost:'✕', noans:'⊘', cold:'❄'};
  function drawList(list){
    const wrap = el('div','adm-tablewrap adm-simple'), t = el('table','adm-table');
    const hr = el('tr'); const thc = el('th','adm-ckc'); const all = el('input'); all.type = 'checkbox'; all.setAttribute('aria-label','סימון כל הלידים ברשימה'); all.checked = list.length > 0 && list.every(r => selected.has(r.id)); all.addEventListener('change', () => { list.forEach(r => all.checked ? selected.add(r.id) : selected.delete(r.id)); draw(); }); thc.append(all); hr.append(thc);
    ['שם','טלפון','סטטוס','רכב / פעולה אחרונה'].forEach(h => hr.append(el('th', null, h)));
    const thead = el('thead'); thead.append(hr); t.append(thead);
    const tb = el('tbody');
    const nkey = r => String(r.name || '').trim().replace(/\s+/g,' ').toLowerCase(), pkey = r => String(r.phone || '').replace(/\D/g,'').replace(/^972/,'0');
    const nCount = {}, pCount = {}, pDocs = {}; rows.forEach(r => { const n = nkey(r), p = pkey(r); if (n) nCount[n] = (nCount[n] || 0) + 1; if (p){ pCount[p] = (pCount[p] || 0) + 1; (pDocs[p] = pDocs[p] || new Set()).add(r._doc); } });
    for (const r of list){
      const tr = el('tr','s-' + st(r));
      const c = v => { const td = el('td'); if (v instanceof Node) td.append(v); else td.textContent = v || ''; tr.append(td); return td; };
      const tdc = el('td','adm-ckc'); const ck = el('input'); ck.type = 'checkbox'; ck.checked = selected.has(r.id); ck.setAttribute('aria-label','סימון ' + (r.name || 'ליד')); ck.addEventListener('change', () => { ck.checked ? selected.add(r.id) : selected.delete(r.id); updSel(); tr.classList.toggle('sel', ck.checked); }); tdc.append(ck); tr.append(tdc); if (ck.checked) tr.classList.add('sel');
      const nm = el('span','adm-sname'); const nmT = el('span','adm-snt'); nmT.append(el('span', null, r.name || 'ללא שם'));
      const sameName = nCount[nkey(r)] > 1, samePhone = pkey(r) && pCount[pkey(r)] > 1;
      if (sameName) nmT.append(el('small','adm-sdist', [r.city, pkey(r) ? 'טל׳ ' + pkey(r).slice(-4) : '', when(r.ts)].filter(Boolean).join(' · ')));
      nm.append(nmT);
      if (samePhone){ const same = pDocs[pkey(r)].size === 1; const dp = el('span','adm-dup-badge', same ? 'פנייה חוזרת' : 'טלפון כפול'); dp.title = same ? 'אותו לקוח השאיר כמה פניות. כל פנייה מופיעה בנפרד.' : 'יש עוד ליד עם אותו מספר טלפון. ייתכן שזה אותו לקוח.'; nm.append(dp); } if (r.unseen){ nm.append(el('span','adm-new-badge','פנייה חדשה')); nm.style.setProperty('--nb','block'); } c(nm).className = 'adm-cname';
      const ph = el('a','adm-sphone'); ph.append(el('span','ph-i', intlPlus(r.phone)), el('span','ph-l', fmtPhone(r.phone))); ph.dir = 'ltr'; ph.href = 'https://wa.me/' + intl(r.phone); ph.target = '_blank'; ph.rel = 'noopener'; ph.title = 'פתיחת וואטסאפ'; c(ph);
      const s = el('span','adm-sstat'); const ic = el('i','adm-sic', ST_IC[st(r)] || ''); ic.style.background = SC[st(r)]; s.append(ic, document.createTextNode(SL[st(r)])); c(s);
      const what = [r.car, r.loan && r.loan.idn ? 'בדיקת זכאות ' + nisA(r.loan.amount) : '', r.loan && r.loan.trade ? 'טרייד-אין' : '', !r.car ? r.last : ''].filter(Boolean).join(' · ') || srcL(r.src);
      const w = c(what); w.className = 'adm-swhat'; w.title = hist(r).map(x => when(x.ts) + ' · ' + (x.detail || srcL(x.src))).join('\n') || what;
      tr.dataset.id = r.id; tr.tabIndex = 0;
      tb.append(tr);
    }
    t.append(tb); wrap.append(t); setTimeout(updSel, 0); return wrap;
  }
  function drawBoard(list){
    const b = el('div','adm-board');
    for (const [k,l] of STATUS){
      const col = el('section','adm-col'); col.dataset.s = k; col.style.setProperty('--c', SC[k]);
      const items = list.filter(r => st(r) === k);
      const h = el('header'); const ht = el('span','adm-nav-t'); ht.append(dot(k), document.createTextNode(l)); h.append(ht, el('span','adm-nav-n', String(items.length)));
      col.append(h);
      for (const r of items){
        const c = el('article','adm-mini'); c.draggable = true; c.dataset.id = r.id;
        const mh = el('div','adm-person'); mh.append(avatar(r.name), el('b', null, r.name || 'ללא שם')); c.append(mh, el('span','adm-ltr adm-mphone', fmtPhone(r.phone)));
        const sub = [r.city, r.car].filter(Boolean).join(' · '); if (sub) c.append(el('small', null, sub));
        c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', r.id); c.classList.add('drag'); });
        c.addEventListener('dragend', () => c.classList.remove('drag'));
        col.append(c);
      }
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', e => { e.preventDefault(); col.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); const r = rows.find(x => x.id === id); if (r && st(r) !== k) save(id, {status: k}); });
      b.append(col);
    }
    return b;
  }
  function drawCards(list){
    const g = el('div','adm-cards');
    for (const r of list){
      const c = el('article','adm-lead'); c.style.setProperty('--c', SC[st(r)]); c.dataset.id = r.id;
      const top = el('div','adm-top'); const who = el('div','adm-person'); const wt = el('div'); wt.append(el('b', null, r.name || 'ללא שם'), el('span','adm-meta', [r.city, when(r.ts)].filter(Boolean).join(' · ')));
      if (r.unseen) wt.prepend(el('span','adm-new-badge','פנייה חדשה'));
      who.append(avatar(r.name), wt); top.append(who, statusSelect(r));
      const ph = el('div','adm-phone'); ph.append(el('span','adm-num adm-ltr', fmtPhone(r.phone)), actions(r));
      c.append(top, ph);
      if (r.car) c.append(el('div','adm-meta', 'רכב: ' + r.car));
      const lb = loanBox(r); if (lb) c.append(lb);
      const hb = histBox(r, 5); if (hb){ const d = el('details','adm-histwrap'); const sm = el('summary', null, 'פעילות באתר (' + hist(r).length + ')'); d.append(sm, hb); c.append(d); }
      c.append(noteBox(r));
      const more = el('button','adm-more','פרטי לקוח מלאים ›'); more.type = 'button'; more.dataset.open = r.id; c.append(more);
      g.append(c);
    }
    return g;
  }
  function drawAccounts(){
    const wrap = el('div','adm-accs');
    const ids = Object.keys(accts).sort((a, b) => String(accts[b].ts||'').localeCompare(String(accts[a].ts||'')));
    const groups = [['pending','מעוניינים בפתיחת חשבון'],['approved','סוכנים מאושרים'],['rejected','בקשות שבוטלו']];
    for (const [g, title] of groups){
      const list = ids.filter(id => accState(id) === g);
      if (g !== 'pending' && !list.length) continue;
      const sec = el('section','adm-accsec'); const hh = el('h3'); hh.append(document.createTextNode(title), el('span','adm-nav-n', String(list.length))); sec.append(hh);
      if (!list.length){ sec.append(el('p','adm-muted','אין בקשות חדשות. כשמישהו ירצה לפתוח חשבון, הבקשה תופיע כאן.')); wrap.append(sec); continue; }
      const grid = el('div','adm-cards');
      for (const id of list){
        const a = accts[id], c = el('article','adm-lead adm-req ' + g);
        c.style.setProperty('--c', g === 'pending' ? '#e08a00' : g === 'approved' ? '#18965a' : '#8b9098');
        const top = el('div','adm-person'), wt = el('div'); wt.append(el('b', null, a.name || 'ללא שם'), el('span','adm-meta', (g === 'pending' ? 'ביקש/ה לפתוח חשבון · ' : 'נרשם/ה · ') + when(a.ts)));
        top.append(avatar(a.name), wt); c.append(top);
        const dl = el('div','adm-reqinfo'); dl.append(el('span','adm-ltr', a.email || '')); if (a.phone) dl.append(el('span','adm-ltr', fmtPhone(a.phone))); c.append(dl);
        const acts = el('div','adm-reqacts');
        const ok = el('button','adm-new', g === 'rejected' ? 'אשר בכל זאת' : 'אשר'); ok.type = 'button'; ok.addEventListener('click', () => decide(id, 'approved'));
        const no = el('button','adm-ghost adm-danger', g === 'approved' ? 'בטל גישה' : 'בטל'); no.type = 'button'; no.addEventListener('click', () => decide(id, 'rejected'));
        if (g === 'pending') acts.append(ok, no); else if (g === 'approved') acts.append(no); else acts.append(ok);
        c.append(acts); grid.append(c);
      }
      sec.append(grid); wrap.append(sec);
    }
    return wrap;
  }
  // ---- delete leads ----
  const selected = new Set();
  function updSel(){ const b = $a('admDelSel'); const n = [...selected].filter(id => rows.some(r => r.id === id)).length; b.hidden = !n; b.textContent = 'מחיקה (' + n + ')'; }
  let pendingDel = [];
  function askDelete(ids){
    pendingDel = ids.filter(id => rows.some(r => r.id === id)); if (!pendingDel.length) return;
    const one = pendingDel.length === 1 ? rows.find(r => r.id === pendingDel[0]) : null;
    $a('cfP').textContent = one ? 'למחוק את הליד של ' + (one.name || 'ללא שם') + (one.car ? ' (' + one.car + ')' : '') + '? אי אפשר לשחזר אותו אחרי המחיקה.' : 'למחוק ' + pendingDel.length + ' לידים? אי אפשר לשחזר אותם אחרי המחיקה.';
    $a('cfYes').textContent = one ? 'מחיקה' : 'מחיקת ' + pendingDel.length + ' לידים';
    $a('admConfirm').hidden = false; $a('cfNo').focus();
  }
  async function doDelete(){
    const ids = pendingDel; pendingDel = []; $a('admConfirm').hidden = true; $a('cfYes').disabled = false;
    const byDoc = {}; ids.forEach(id => { const r = rows.find(x => x.id === id); if (!r) return; (byDoc[r._doc] = byDoc[r._doc] || []).push(r._rid || null); });
    let ok = 0, bad = 0;
    for (const [docId, rids] of Object.entries(byDoc)){
      try {
        const ref = db.collection('leads').doc(docId);
        if (rids.includes(null)) { await ref.delete(); }
        else {
          const snap = await ref.get(), cur = snap.exists ? (snap.data() || {}) : {};
          const left = (Array.isArray(cur.reqs) ? cur.reqs : []).filter(q => !rids.includes(q.rid));
          if (!left.length) await ref.delete(); else await ref.update({reqs: left, unseen: left.some(q => q.unseen)});
        }
        ok += rids.length;
      } catch(e){ bad += rids.length; }
    }
    ids.forEach(id => selected.delete(id)); updSel();
    if (drId && ids.includes(drId)) closeDrawer();
    toast(bad ? 'חלק מהלידים לא נמחקו, נסו שוב.' : ok === 1 ? 'הליד נמחק' : ok + ' לידים נמחקו');
  }
  $a('admDelSel').addEventListener('click', () => askDelete([...selected]));
  $a('cfNo').addEventListener('click', () => { pendingDel = []; $a('admConfirm').hidden = true; });
  $a('cfYes').addEventListener('click', () => { $a('cfYes').disabled = true; doDelete(); });
  // ---- customer details drawer ----
  let drId = null;
  const SRCD = s => srcL(s);
  function drSection(title, body){ const s = el('section','adm-dr-sec'); s.append(el('h4', null, title)); if (body) s.append(body); return s; }
  function drGrid(pairs){ const dl = el('dl','adm-dr-dl'); pairs.forEach(([k, v, ltr]) => { if (v === undefined || v === null || v === '') return; dl.append(el('dt', null, k)); const dd = el('dd', ltr ? 'adm-ltr' : null, String(v)); dl.append(dd); }); return dl; }
  function drawDrawer(){
    const r = rows.find(x => x.id === drId); const B = $a('drBody');
    if (!r){ B.replaceChildren(el('p','adm-muted','הליד לא נמצא.')); return; }
    const L = r.loan && r.loan.idn ? r.loan : null, H = hist(r);
    const D = raw[r._doc] || {}, LP = L || (D.loan && D.loan.idn ? D.loan : null) || ((D.reqs || []).map(q => q.loan).filter(x => x && x.idn).pop() || null);
    const top = el('div','adm-dr-top'); const who = el('div','adm-pt'); who.append(el('h3', null, r.name || 'ללא שם')); who.firstChild.id = 'drName';
    who.append(el('small', null, [r.city, 'ליד מ-' + srcL(r._rid ? r.src : (H[0] || r).src), when(r._rid ? r.ts : (H.length ? H[0].ts : r.ts))].filter(Boolean).join(' · ')));
    top.append(avatar(r.name), who, statusSelect(r));
    const ph = el('div','adm-phone'); ph.append(el('span','adm-num adm-ltr', fmtPhone(r.phone)), actions(r));
    const parts = [top, ph];
    const PF = D.profile || {}; const idn = (LP && LP.idn) || PF.idn, dob = (LP && LP.dob) || PF.dob, mail = (LP && LP.email) || PF.email;
    if (r.agency){ const A = r.agency; parts.push(drSection('פרטי הסוכנות', drGrid([['שם הסוכנות', A.agency], ['כמות רכבים במלאי', A.stock], ['אתר קיים', A.hasSite], ['שירות מבוקש', A.service], ['הודעה', A.msg]]))); }
    parts.push(drSection('פרטים אישיים', drGrid([['שם מלא', r.name], ['שם משתמש', PF.username, 1], ['ת"ז', idn, 1], ['תאריך לידה', dob ? dob.split('-').reverse().join('/') : '', 1], ['טלפון', fmtPhone(r.phone), 1], ['אימייל', mail, 1], ['עיר', r.city], ['תעסוקה', LP && LP.emp], ['הכנסה חודשית נטו', LP && LP.income ? nisA(LP.income) : ''], ['בנק', LP && LP.bank]])));
    const cars = [...new Set(H.map(x => x.car).filter(Boolean).flatMap(c => c.split(', ')))];
    const want = el('div','adm-dr-want');
    const mainCar = (L && L.car) || r.car;
    if (L) want.append(drGrid([['רכב מבוקש', mainCar], ['מחיר הרכב', L.price ? nisA(L.price) : ''], ['סכום מימון', L.amount ? nisA(L.amount) + (L.price ? ' (' + Math.round(L.amount / L.price * 100) + '%)' : '') : ''], ['בקשת מימון נשלחה', when(L.ts)]]));
    else if (mainCar) want.append(drGrid([['רכב מבוקש', mainCar]]));
    if (L && L.trade){ const T = L.trade; want.append(el('div','adm-dr-sub','רכב לטרייד-אין')); const pl = el('div','adm-plate'); pl.append(el('span','adm-plate-il','IL'), el('span', null, T.plate)); want.append(pl, drGrid([['יצרן ודגם', T.model], ['שנת עלייה לכביש', T.year], ['קילומטראז\'', T.km != null ? Number(T.km).toLocaleString('he-IL') + ' ק"מ' : '']])); }
    else if (L) want.append(el('div','adm-dr-sub','טרייד-אין: ללא'));
    const others = cars.filter(c => c !== mainCar);
    if (others.length){ want.append(el('div','adm-dr-sub','רכבים נוספים שהתעניין בהם')); const ul = el('ul','adm-dr-cars'); others.forEach(c => ul.append(el('li', null, c))); want.append(ul); }
    const reqs = H.filter(x => ['form','car','cart','loan'].includes(x.src) && /בקשה|השאיר|ביקש|שלח/.test(x.detail || '')).slice(-3).reverse();
    if (reqs.length){ want.append(el('div','adm-dr-sub','הפניות האחרונות')); const ul = el('ul','adm-hist'); reqs.forEach(x => { const li = el('li'); li.append(el('span','adm-hist-t', when(x.ts)), el('span', null, x.detail)); ul.append(li); }); want.append(ul); }
    if (!want.childNodes.length) want.append(el('p','adm-muted','הלקוח עדיין לא ביקש רכב מסוים.'));
    parts.push(drSection('מה הלקוח רוצה', want));
    if (r._rid) parts.push(drSection('שלב בתהליך הרכישה', stageBox(r)));
    { const np = x => String(x.phone || '').replace(/\D/g,'').replace(/^972/,'0'), nn = x => String(x.name || '').trim().replace(/\s+/g,' ').toLowerCase();
      const sims = rows.filter(x => x.id !== r.id && ((np(r) && np(x) === np(r)) || (nn(r) && nn(x) === nn(r))));
      if (sims.length){ const ul = el('ul','adm-dr-sims'); sims.forEach(x => { const li = el('li'); const b = el('button', null, (x.name || 'ללא שם') + ' · ' + fmtPhone(x.phone) + (x.city ? ' · ' + x.city : '')); b.type = 'button'; b.addEventListener('click', () => openDrawer(x.id)); li.append(b, el('small', null, np(x) === np(r) ? 'אותו טלפון, ייתכן שזה אותו לקוח' : 'אותו שם, טלפון אחר')); ul.append(li); }); parts.push(drSection('לקוחות עם אותו שם או טלפון (' + sims.length + ')', ul)); } }
    parts.push(drSection('הערה פנימית', noteBox(r)));
    const hb = histBox(r, 60); parts.push(drSection('היסטוריית פעילות באתר (' + H.length + ')', hb || el('p','adm-muted','אין פעולות רשומות.')));
    const cp = el('button','adm-ghost adm-dr-copy','העתקת כל הפרטים'); cp.type = 'button';
    cp.addEventListener('click', async () => {
      const t = ['שם: ' + (r.name || ''), 'טלפון: ' + (r.phone || ''), r.city && 'עיר: ' + r.city, L && 'ת"ז: ' + L.idn, L && L.dob && 'תאריך לידה: ' + L.dob.split('-').reverse().join('/'), L && 'אימייל: ' + L.email, L && L.car && 'רכב: ' + L.car, L && 'סכום מימון: ' + nisA(L.amount), L && 'תעסוקה: ' + L.emp, L && 'הכנסה נטו: ' + nisA(L.income), L && 'בנק: ' + L.bank, L && L.trade && ('טרייד-אין: ' + L.trade.model + ', ' + L.trade.year + ', ' + L.trade.km + ' ק"מ, מספר ' + L.trade.plate), 'סטטוס: ' + SL[st(r)], r.note && 'הערה: ' + r.note].filter(Boolean).join('\n');
      try { await navigator.clipboard.writeText(t); toast('הפרטים הועתקו'); } catch(_) { toast('לא ניתן להעתיק מהתצוגה הזו'); } });
    parts.push(cp);
    const del = el('button','adm-ghost adm-danger adm-dr-copy','מחיקת הליד'); del.type = 'button'; del.addEventListener('click', () => askDelete([r.id])); parts.push(del);
    B.replaceChildren(...parts);
  }
  const LEAD_H = '#admin/lead/';
  function openDrawer(id, fromUrl){ drId = id; { const r = rows.find(x => x.id === id); if (r && r.unseen) save(id, {unseen: false}); } drawDrawer(); $a('admDr').hidden = false; $a('drBody').scrollTop = 0;
    const h = LEAD_H + encodeURIComponent(id); if (!fromUrl && location.hash !== h){ if (location.hash.startsWith(LEAD_H)) history.replaceState(null, '', h); else history.pushState({fromList: true}, '', h); }
    $a('admDr').querySelector('.adm-dr-back').focus(); }
  function closeDrawer(fromUrl){ $a('admDr').hidden = true; drId = null; pendLead = null;
    if (!fromUrl && location.hash.startsWith(LEAD_H)){ if (history.state && history.state.fromList) history.back(); else history.replaceState(null, '', '#admin'); } }
  let pendLead = null;
  function leadFromUrl(){ if (!location.hash.startsWith(LEAD_H)) return false; pendLead = decodeURIComponent(location.hash.slice(LEAD_H.length)); tryPendLead(); return true; }
  function tryPendLead(){ if (pendLead && rows.some(x => x.id === pendLead) && !$a('admApp').hidden){ const id = pendLead; pendLead = null; openDrawer(id, true); } }
  addEventListener('popstate', () => { if (location.hash.startsWith(LEAD_H)){ if (panel.hidden) openAdmin(); leadFromUrl(); } else if (!$a('admDr').hidden) closeDrawer(true); });
  $a('admDr').addEventListener('click', e => { if (e.target.closest('[data-dr-close]')) closeDrawer(); });
  $a('admView').addEventListener('click', e => {
    if (e.target.closest('select, textarea, input, a, .adm-ibtn, .adm-ckc')) return;
    const b = e.target.closest('[data-open]'); if (b) return openDrawer(b.dataset.open);
    const t = e.target.closest('tr[data-id], .adm-mini[data-id], .adm-lead[data-id]'); if (t && !e.target.closest('.adm-histwrap')) openDrawer(t.dataset.id);
  });
  $a('admView').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr[data-id]')) openDrawer(e.target.dataset.id); });
  function draw(){
    drawSide();
    if (filt === 'acc' && !owner) filt = '';
    if (filt === 'acc'){
      $a('admTitle').textContent = 'בקשות לפתיחת חשבון - מנהל';
      $a('admKpi').replaceChildren(); $a('admView').replaceChildren(drawAccounts()); return;
    }
    const cur = filt ? STATUS.findIndex(s => s[0] === filt) + 1 : 0;
    $a('admTitle').textContent = '0' + cur + '. ' + (filt ? SL[filt] : 'כל הלידים') + ' - מנהל';
    document.querySelectorAll('.adm-vtab').forEach(b => b.classList.toggle('on', b.dataset.v === view));
    const day = 864e5, now = Date.now();
    const kpi = (n, l, c) => { const d = el('div','adm-kpi'); if (c) d.style.setProperty('--c', c); d.append(el('b', null, String(n)), el('span', null, l)); return d; };
    $a('admKpi').replaceChildren(kpi(rows.length, 'סה״כ לידים'), kpi(rows.filter(r => r.ts && now - new Date(r.ts) < day).length, 'ב-24 שעות האחרונות', '#2f6fed'),
      kpi(rows.filter(r => st(r) === 'new' || r.unseen).length, 'ממתינים לטיפול', '#e08a00'), kpi(rows.filter(r => st(r) === 'won').length, 'עסקאות שנסגרו', '#18965a'));
    if (loadErr){ const d = el('div','adm-empty'); if (loadErr === 'agent') d.append(el('b', null, 'החשבון שלך מאושר'), el('span', null, 'כדי לראות את הלידים, בעל האתר צריך לשתף איתך את האתר בהרשאת עריכה.'));
      else { d.append(el('b', null, 'לא ניתן לטעון את הלידים כרגע'), el('span', null, 'בדקו את החיבור לאינטרנט ונסו שוב.')); const rb = el('button','adm-ghost','לנסות שוב'); rb.type = 'button'; rb.addEventListener('click', () => { loadErr = ''; listen(); draw(); }); d.append(rb); }
      $a('admView').replaceChildren(d); return; }
    const pa = owner ? pendingAcc().length : 0;
    if (pa){ const bn = el('button','adm-alert'); bn.type = 'button'; bn.append(el('b', null, pa === 1 ? 'בקשה חדשה לפתיחת חשבון' : pa + ' בקשות חדשות לפתיחת חשבון'), el('span', null, 'מעוניינים בפתיחת חשבון · לאישור או ביטול')); bn.addEventListener('click', () => { filt = 'acc'; draw(); }); $a('admKpi').append(bn); }
    const list = filtered();
    $a('admView').replaceChildren(!list.length && view !== 'board' ? empty() : view === 'board' ? drawBoard(list) : view === 'cards' ? drawCards(list) : drawList(list));
  }
  async function save(id, data){
    // only the owner changes a customer's status (owner, 2026-10-25); approved staff can still work the lead (notes, seen)
    if ('status' in data && !owner){ toast('רק הבעלים (ankermeir2005@gmail.com) יכול לשנות סטטוס של לקוח.'); if (!panel.hidden) draw(); return; }
    try {
      const r = rows.find(x => x.id === id), docId = r ? r._doc : id;
      if (r && r._rid){
        // transaction: a customer sending a new request at the same moment is not overwritten
        const ref = db.collection('leads').doc(docId);
        await db.runTransaction(async tx => {
          const snap = await tx.get(ref), cur = snap.exists ? (snap.data() || {}) : {};
          const reqs = (Array.isArray(cur.reqs) ? cur.reqs : []).map(q => q.rid === r._rid ? Object.assign({}, q, data) : q);
          const docPatch = {reqs}; if ('unseen' in data && !reqs.some(q => q.unseen)) docPatch.unseen = false;
          tx.update(ref, docPatch); });
        if ('status' in data) await syncStage(r, data.status);
      } else await db.collection('leads').doc(docId).update(data);
    } catch(e){ toast('השמירה נכשלה, נסו שוב.'); }
  }
  // The lead status also moves the purchase stage the customer sees (owner, 2026-10-29). Only forward; "לא רלוונטי" closes the request
  // for the customer ("הבקשה נסגרה"), and moving it back to an active status reopens it. "אין מענה" / "לקוח קר" don't change what the customer sees.
  const STATUS_STAGE = {work: 5, meet: 5, quote: 5, uw: 6, won: 9};
  async function syncStage(r, status){
    if (!owner || !r || !r._rid) return;
    const p = ((PROG[r._doc] || {}).reqs || {})[r._rid] || null, cur = p && p.stage ? +p.stage : 2, curRes = (p && p.result) || null;
    let stage = cur, result = curRes;
    if (status === 'lost') result = 'closed';
    else { if (curRes === 'closed') result = null; const to = STATUS_STAGE[status]; if (to && to > cur){ stage = to; result = null; } }
    if (stage === cur && result === curRes) return;
    const ts = new Date().toISOString(); let by = ''; try { by = ((await cccFb.current()) || {}).email || ''; } catch(_) {}
    try { await db.collection('progress').doc(r._doc).set({updatedAt: ts, reqs: {[r._rid]: {stage, result, ts, by, log: firebase.firestore.FieldValue.arrayUnion({stage, result, ts, by})}}}, {merge: true});
      toast('הסטטוס נשמר. הלקוח רואה עכשיו: "' + window.CCC_STAGE_LABEL(stage, result) + '".'); }
    catch(e){ toast('הסטטוס נשמר, אבל השלב שהלקוח רואה לא עודכן. אפשר לעדכן אותו ידנית בפרטי הלקוח.'); }
  }
  function toast(m){ const n = $a('admToast'); n.textContent = m; n.hidden = false; setTimeout(() => n.hidden = true, 2500); }

  async function exportCsv(){
    const head = ['שם','טלפון','עיר','רכב','מקור','סטטוס','הערה','עדכון אחרון','היסטוריית פעולות','סכום מימון','ת"ז','תאריך לידה','אימייל','תעסוקה','הכנסה נטו','בנק','טרייד-אין: מספר רכב','טרייד-אין: דגם','טרייד-אין: שנה','טרייד-אין: ק"מ'];
    // a value a customer typed that starts with = + - @ could run as a formula in Excel: prefix it with ' so it stays plain text
    const esc = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g,'""') + '"'; };
    const lines = [head.map(esc).join(',')].concat(filtered().map(r => [r.name, r.phone, r.city, r.car, srcL(r.src), SL[st(r)], r.note, when(r.ts), hist(r).map(x => when(x.ts) + ' ' + (x.detail || srcL(x.src))).join(' | '), ...(r.loan ? [r.loan.amount, r.loan.idn, r.loan.dob ? r.loan.dob.split('-').reverse().join('/') : '', r.loan.email, r.loan.emp, r.loan.income, r.loan.bank, ...(r.loan.trade ? [r.loan.trade.plate, r.loan.trade.model, r.loan.trade.year, r.loan.trade.km] : ['','','',''])] : ['','','','','','','','','','',''])].map(esc).join(',')));
    try { const dl = await claude.use('downloads'); if (!dl) throw 0; await dl.save({filename: 'leads-chiccheckcar.csv', data: '﻿' + lines.join('\r\n')}); }
    catch(e){ toast('לא ניתן להוריד את הקובץ מהתצוגה הזו.'); }
  }
  // "New" lead
  $a('admNew').addEventListener('click', () => { $a('admNewBox').hidden = false; $a('nlName').focus(); });
  $a('nlCancel').addEventListener('click', () => { $a('admNewBox').hidden = true; });
  $a('admNewForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $a('nlName').value.trim(), phone = $a('nlPhone').value.replace(/\D/g,'');
    if (!name && !phone){ toast('יש להזין שם או טלפון'); return; }
    const id = 'manual_' + Date.now().toString(36);
    try {
      await db.collection('leads').doc(id).set({name, phone, city: $a('nlCity').value.trim(), car: $a('nlCar').value.trim(), note: $a('nlNote').value.trim(), status: filt || 'new', src: 'manual', ts: new Date().toISOString()});
      e.target.reset(); $a('admNewBox').hidden = true; toast('הליד נוסף');
    } catch(_) { toast('ההוספה נכשלה'); }
  });

  document.addEventListener('click', e => { if (e.target.closest('[data-admin]')){ e.preventDefault(); openAdmin(); } });
  $a('admClose').addEventListener('click', closeAdmin); $a('admClose2').addEventListener('click', closeAdmin);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden){ if (!$a('admConfirm').hidden){ pendingDel = []; $a('admConfirm').hidden = true; } else if (!$a('admNewBox').hidden) $a('admNewBox').hidden = true; else if (!$a('admDr').hidden) closeDrawer(); else closeAdmin(); } });
  $a('admSearch').addEventListener('input', draw); $a('admSideQ').addEventListener('input', drawSide);
  $a('admCsv').addEventListener('click', exportCsv);
  $a('admSideToggle').addEventListener('click', () => { const m = matchMedia('(max-width:800px)').matches; $a('adm').classList.toggle(m ? 'side-open' : 'side-off'); });
  $a('admSide').addEventListener('click', () => { if (matchMedia('(max-width:800px)').matches) $a('adm').classList.remove('side-open'); });
  document.querySelectorAll('.adm-vtab').forEach(b => b.addEventListener('click', () => { view = b.dataset.v; try { localStorage.setItem('ccc_adm_view', view); } catch(e) {} draw(); }));
  fab.addEventListener('click', openAdmin);
  document.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', () => authTab(b.dataset.auth)));
  $a('authLogin').addEventListener('submit', login); $a('authReg').addEventListener('submit', register);
  $a('admLogout').addEventListener('click', logout);

  (async function(){
    try { db = await claude.use('db'); } catch(e) {}
    let u = null; try { u = window.cccFb ? await cccFb.current() : null; } catch(e) {}
    if (db && u && !u.isAnonymous){
      myId = u.uid;
      if (cccFb.isOwnerUser(u)){ owner = true; ownerIn = true; }
      else await restoreAgent();
    }
    if (location.hash === '#admin') openAdmin();
    else if (location.hash.startsWith('#admin/lead/')){ openAdmin(); leadFromUrl(); }
  })();
  // "כניסת מנהל" in the footer: opens the leads center also when clicked on this page (same-page #admin link)
  addEventListener('hashchange', () => { if (location.hash === '#admin' && panel.hidden) openAdmin(); });
})();
