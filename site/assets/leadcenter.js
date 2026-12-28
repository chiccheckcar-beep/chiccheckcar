/* CCC – LEAD CENTER (admin/). The real, live leads center: reads ccc_leads from Firestore in real time.
   Who can do what is enforced by firestore.rules on the server: only the owner and approved staff read leads,
   only the owner changes a status or deletes. This file only shows the matching controls. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const STATUS = [['new','חדש'],['contacted','נוצר קשר'],['waiting','ממתין לתשובה'],['quote','נשלחה הצעת מחיר'],['negotiation','במשא ומתן'],['won','נסגר – לקוח'],['lost','לא רלוונטי']];
  const SL = Object.fromEntries(STATUS);
  const BIZ = ['סוכנות רכב','מגרש רכבים','טרייד-אין','מוסך','מרכז שירות','דיטיילינג ושטיפת רכבים','אביזרי רכב','צמיגייה','ליסינג והשכרה','עסק אחר בתחום הרכב'];
  const SVC = ['אתר לסוכנות רכב','אתר למגרש מכוניות וטרייד-אין','אתר למוסך או למרכז שירות','אתר לדיטיילינג ושטיפת רכבים','אתר לאביזרי רכב ושדרוגים','אתר לחברת ליסינג או השכרה','מערכת ניהול מלאי','מערכת קבלת לידים','תחזוקה ושירות חודשי','פתרון דיגיטלי אחר','עוד לא בטוחים, נשמח לייעוץ'];
  const PKG = ['CCC STARTER','CCC PROFESSIONAL','CCC PREMIUM','לא בטוחים עדיין'];
  const SRC = {contact:'טופס יצירת קשר', quote:'בקשת הצעת מחיר', package:'בחירת חבילה', home:'עמוד הבית', services:'עמוד השירותים', demo:'עמוד ההדגמה', process:'עמוד תהליך העבודה', pricing:'עמוד החבילות', about:'עמוד אודות', faq:'עמוד השאלות'};
  const DAY = 864e5;
  const S = {db: null, user: null, owner: false, staff: false, leads: new Map(), first: true, unsub: null, open: null, kpi: '', accts: {}, apprs: {}, unseenNew: 0, legacy: null};

  const when = d => d ? d.toLocaleString('he-IL', {day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit'}) : '—';
  const tsOf = l => l.createdAt && l.createdAt.toDate ? l.createdAt.toDate() : null;
  const intl = p => { p = String(p || '').replace(/\D/g, ''); return p.startsWith('0') ? '972' + p.slice(1) : p; };
  const fmtPhone = p => { p = String(p || ''); return p.length === 10 ? p.slice(0, 3) + '-' + p.slice(3) : p; };
  function toast(t, onClick){ const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; if (onClick) el.onclick = () => { onClick(); el.remove(); }; $('toasts').append(el); setTimeout(() => el.remove(), 7000); }
  const msg = (t, bad) => { const m = $('lockMsg'); m.textContent = t || ''; m.classList.toggle('bad', !!bad); };

  /* ---------------- sign-in ---------------- */
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    $('fIn').hidden = b.dataset.tab !== 'in'; $('fReg').hidden = b.dataset.tab !== 'reg'; msg('');
  });
  const fbErr = c => ({'auth/invalid-credential':'דוא"ל או סיסמה שגויים.','auth/wrong-password':'דוא"ל או סיסמה שגויים.','auth/user-not-found':'דוא"ל או סיסמה שגויים.','auth/invalid-email':'כתובת הדוא"ל לא תקינה.','auth/too-many-requests':'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.','auth/email-already-in-use':'כבר קיים חשבון עם הדוא"ל הזה. עברו ל"כניסה".','auth/weak-password':'הסיסמה צריכה להכיל לפחות 6 תווים.','auth/network-request-failed':'אין חיבור לשרת. בדקו את החיבור ונסו שוב.'})[c] || 'הפעולה לא הצליחה. נסו שוב.';
  $('fIn').onsubmit = async e => { e.preventDefault(); msg('מתחברים…');
    try { await cccFb.signIn($('inMail').value.trim(), $('inPw').value); } catch(x) { msg(fbErr(x && x.code), true); } };
  $('forgot').onclick = async () => { const m = $('inMail').value.trim(); if (!m) return msg('כתבו את כתובת הדוא"ל ואז לחצו שוב.', true);
    try { await cccFb.resetPassword(m); msg('אם קיים חשבון עם הדוא"ל הזה, נשלח אליו קישור לבחירת סיסמה חדשה.'); } catch(x) { msg(fbErr(x && x.code), true); } };
  $('fReg').onsubmit = async e => { e.preventDefault();
    const name = $('rgName').value.trim(), email = $('rgMail').value.trim(), phone = $('rgPhone').value.replace(/\D/g, ''), pw = $('rgPw').value;
    if (name.length < 2) return msg('כתבו שם מלא.', true); if (pw.length < 6) return msg('הסיסמה צריכה להכיל לפחות 6 תווים.', true);
    msg('שולחים בקשה…');
    try { const u = await cccFb.signUp(email, pw); const {db} = await cccFb.init();
      await db.collection('accounts').doc(u.uid).set({name, email, phone, ts: new Date().toISOString()});
      msg('הבקשה נשלחה לבעל המערכת. אחרי אישור תוכלו להיכנס.'); } catch(x) { msg(fbErr(x && x.code), true); } };
  $('logout').onclick = async () => { try { await cccFb.signOut(); } catch(e) {} location.reload(); };

  async function start(){
    const {db} = await cccFb.init(); S.db = db;
    cccFb.onAuth(async u => {
      if (S.unsub){ S.unsub(); S.unsub = null; }
      S.user = u && !u.isAnonymous ? u : null; S.owner = !!(S.user && cccFb.isOwnerUser(S.user)); S.staff = false;
      if (!S.user){ $('app').hidden = true; $('lock').hidden = false; return; }
      if (!S.owner){
        let ap = null; try { const d = await db.collection('approvals').doc(S.user.uid).get(); ap = d.exists ? d.data() : null; } catch(e) {}
        if (!ap || ap.status !== 'approved'){ $('app').hidden = true; $('lock').hidden = false;
          msg(ap && ap.status === 'rejected' ? 'הבקשה שלכם לא אושרה.' : 'מחוברים, אבל החשבון עדיין ממתין לאישור של בעל המערכת.', true); return; }
        S.staff = true;
      }
      $('lock').hidden = true; $('app').hidden = false; msg('');
      $('who').textContent = S.user.email + (S.owner ? ' · בעלים' : ' · צוות');
      document.querySelectorAll('[data-owner]').forEach(el => el.hidden = !S.owner);
      listen(); if (S.owner) listenTeam();
      route();
    });
  }

  /* ---------------- data ---------------- */
  function listen(){
    S.first = true; S.leads.clear();
    S.unsub = S.db.collection('ccc_leads').orderBy('num', 'desc').limit(5000).onSnapshot(snap => {
      $('dbAlert').hidden = true;
      snap.docChanges().forEach(ch => {
        if (ch.type === 'removed') S.leads.delete(ch.doc.id);
        else { S.leads.set(ch.doc.id, Object.assign({id: ch.doc.id}, ch.doc.data({serverTimestamps: 'estimate'})));
          if (ch.type === 'added' && !S.first){ const l = S.leads.get(ch.doc.id); if (!l.test){ S.unseenNew++; announce(l); } } }
      });
      S.first = false; render();
      // refresh an open lead card, but never while the manager is typing in it (unsaved text would be lost)
      if (S.open){ const f = document.activeElement; if (!(f && $('dBody').contains(f) && /INPUT|TEXTAREA|SELECT/.test(f.tagName))) drawLead(); }
    }, err => {
      $('dbAlert').hidden = false;
      $('dbAlert').textContent = err && err.code === 'permission-denied'
        ? 'אין הרשאה לקרוא את הלידים. אם זו הפעם הראשונה: צריך לפרסם את כללי האבטחה החדשים (firestore.rules) במסוף Firebase. עד אז הפניות נשמרות בארכיון.'
        : 'אין חיבור למסד הנתונים כרגע. הנתונים יתעדכנו כשהחיבור יחזור.';
    });
  }
  function announce(l){
    const t = 'ליד חדש #' + l.num + ': ' + l.name + (l.business ? ' · ' + l.business : '');
    toast(t, () => openLead(l.id));
    document.title = '(' + S.unseenNew + ') CCC – LEAD CENTER';
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('CCC – LEAD CENTER', {body: t}); } catch(e) {}
  }
  addEventListener('focus', () => { S.unseenNew = 0; document.title = 'CCC – LEAD CENTER | מרכז ניהול הפניות'; });
  $('notifBtn').onclick = async () => { if (!('Notification' in window)) return toast('הדפדפן הזה לא תומך בהתראות.');
    const p = await Notification.requestPermission(); toast(p === 'granted' ? 'התראות בדפדפן הופעלו: תקבלו הודעה על כל ליד חדש כשהעמוד פתוח.' : 'ההתראות לא הופעלו.'); };

  /* ---------------- filters + KPIs ---------------- */
  const fill = (id, list, lab) => { const s = $(id); list.forEach(v => { const o = document.createElement('option'); o.value = Array.isArray(v) ? v[0] : v; o.textContent = Array.isArray(v) ? v[1] : (lab ? lab(v) : v); s.append(o); }); };
  fill('fStatus', STATUS); fill('fType', BIZ); fill('fService', SVC.concat(PKG)); fill('fSource', Object.entries(SRC));
  ['q','fStatus','fType','fService','fSource','fTest','dFrom','dTo'].forEach(id => $(id).addEventListener('input', () => { if (id === 'fStatus') S.kpi = ''; render(); }));
  $('fDate').onchange = () => { $('range').hidden = $('fDate').value !== 'custom'; render(); };
  $('fClear').onclick = () => { ['q','fStatus','fType','fService','fSource','fDate','dFrom','dTo'].forEach(id => $(id).value = ''); $('fTest').checked = false; $('range').hidden = true; S.kpi = ''; render(); };

  const isProgress = s => ['contacted','waiting','negotiation'].includes(s);
  const age = l => { const d = tsOf(l); return d ? Date.now() - d.getTime() : 0; };
  const KPI = [
    ['all','סך כל הלידים', () => true, 'k'],
    ['fresh','לידים חדשים (24 שעות)', l => l.status === 'new' && age(l) < DAY],
    ['progress','בטיפול', l => isProgress(l.status)],
    ['quote','הצעות מחיר שנשלחו', l => l.status === 'quote'],
    ['won','עסקאות שנסגרו', l => l.status === 'won'],
    ['untreated','לא טופלו (מעל 24 שעות)', l => l.status === 'new' && age(l) >= DAY],
    ['conv','אחוז המרה', null]];
  function filtered(ignoreKpi){
    const q = $('q').value.trim().toLowerCase(), st = $('fStatus').value, ty = $('fType').value, sv = $('fService').value, so = $('fSource').value, test = $('fTest').checked;
    let from = 0, to = Infinity; const dv = $('fDate').value;
    if (dv === 'custom'){ if ($('dFrom').value) from = new Date($('dFrom').value + 'T00:00:00').getTime(); if ($('dTo').value) to = new Date($('dTo').value + 'T23:59:59').getTime(); }
    else if (dv){ const d = new Date(); d.setHours(0, 0, 0, 0); from = d.getTime() - (+dv - 1) * DAY; }
    const k = !ignoreKpi && S.kpi && KPI.find(x => x[0] === S.kpi);
    return [...S.leads.values()].filter(l => (test || !l.test)
      && (!st || l.status === st) && (!ty || l.bizType === ty) && (!sv || l.service === sv || l.pkg === sv) && (!so || l.source === so)
      && (() => { const t = tsOf(l); const ms = t ? t.getTime() : Date.now(); return ms >= from && ms <= to; })()
      && (!q || [l.name, l.business, l.phone, fmtPhone(l.phone), l.email, l.msg, l.notes, '#' + l.num].join(' ').toLowerCase().includes(q))
      && (!k || !k[2] || k[2](l))).sort((a, b) => b.num - a.num);
  }
  function render(){
    const base = filtered(true), all = base.length, won = base.filter(l => l.status === 'won').length;
    const newCount = [...S.leads.values()].filter(l => !l.test && l.status === 'new').length;
    $('newBadge').hidden = !newCount; $('newBadge').textContent = newCount;
    $('kpis').innerHTML = KPI.map(([id, label, fn, cls]) => {
      const v = id === 'conv' ? (all ? Math.round(won / all * 1000) / 10 + '%' : '—') : base.filter(fn).length;
      return `<button type="button" class="kpi ${cls || ''} ${S.kpi === id ? 'on' : ''}" data-kpi="${id}" ${id === 'conv' ? 'title="עסקאות שנסגרו מתוך כל הלידים בסינון"' : ''}><b class="ltr">${v}</b><span>${label}</span></button>`; }).join('');
    const L = filtered(false);
    $('count').textContent = L.length + ' לידים' + (L.length !== S.leads.size ? ' (מתוך ' + S.leads.size + ')' : '');
    $('rows').innerHTML = L.map(l => `<tr data-id="${esc(l.id)}" class="${l.status === 'new' ? 'isnew' : ''}" tabindex="0">
      <td class="c-num n">#${l.num}</td><td class="c-date">${when(tsOf(l))}</td>
      <td class="c-name">${esc(l.name)}<span class="sub ltr">${esc(fmtPhone(l.phone))}</span></td>
      <td class="c-biz">${esc(l.business || '—')}</td><td class="c-type">${esc(l.bizType || '')}</td>
      <td class="c-svc">${esc([l.service, l.pkg].filter(Boolean).join(' · ') || '—')}</td><td class="c-src">${esc(SRC[l.source] || l.source || '')}</td>
      <td class="c-status"><span class="pill ${esc(l.status)}">${esc(SL[l.status] || l.status)}</span>${l.test ? '<span class="pill test">בדיקה</span>' : ''}</td></tr>`).join('');
    $('empty').hidden = !!L.length || S.first;
  }
  $('kpis').onclick = e => { const b = e.target.closest('[data-kpi]'); if (!b || b.dataset.kpi === 'conv') return; S.kpi = S.kpi === b.dataset.kpi || b.dataset.kpi === 'all' ? '' : b.dataset.kpi; $('fStatus').value = ''; render(); };
  $('rows').onclick = e => { const r = e.target.closest('tr[data-id]'); if (r) openLead(r.dataset.id); };
  $('rows').onkeydown = e => { if (e.key === 'Enter'){ const r = e.target.closest('tr[data-id]'); if (r) openLead(r.dataset.id); } };

  /* ---------------- lead card ---------------- */
  function openLead(id){ S.open = id; lastMsg = null; drawLead(); $('drawer').hidden = false; document.body.style.overflow = 'hidden'; history.replaceState(null, '', '#lead/' + id); }
  function closeLead(){ S.open = null; $('drawer').hidden = true; document.body.style.overflow = ''; history.replaceState(null, '', location.pathname); }
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeLead);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('drawer').hidden) closeLead(); });
  const sel = (name, list, cur, allowEmpty) => `<select name="${name}">${allowEmpty ? '<option value="">—</option>' : ''}${list.map(v => `<option${v === cur ? ' selected' : ''}>${esc(v)}</option>`).join('')}${cur && !list.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}</select>`;
  function drawLead(){
    const l = S.leads.get(S.open); const B = $('dBody');
    if (!l){ B.innerHTML = '<p class="mut">הליד לא נמצא (אולי נמחק).</p>'; return; }
    $('dNum').textContent = 'ליד #' + l.num;
    const wa = 'https://wa.me/' + intl(l.phone) + '?text=' + encodeURIComponent('שלום ' + l.name.split(' ')[0] + ', כאן CCC. קיבלנו את הפנייה שלך' + (l.business ? ' עבור ' + l.business : '') + '.');
    const hist = (l.history || []).slice().reverse();
    B.innerHTML = `
      <div class="lead-h"><div><h2 id="dName">${esc(l.name)}</h2><p>${esc(l.business || '')}${l.business && l.bizType ? ' · ' : ''}${esc(l.bizType || '')}</p></div>
        <span class="pill ${esc(l.status)}">${esc(SL[l.status] || l.status)}</span></div>
      <div class="quick"><a class="btn k" href="${wa}" target="_blank" rel="noopener">WhatsApp</a><a class="btn l" href="tel:${esc(l.phone)}">חיוג</a><button type="button" class="btn l" id="dCopy">העתקת פרטים</button></div>
      <dl class="ro"><dt>מספר ליד</dt><dd class="ltr" style="text-align:right">#${l.num}</dd><dt>התקבל</dt><dd>${when(tsOf(l))}</dd><dt>מקור</dt><dd>${esc(SRC[l.source] || l.source)}</dd><dt>עמוד</dt><dd class="ltr" style="text-align:right">${esc(l.page || '')}</dd>
        ${l.extra && l.extra.stock ? `<dt>מלאי</dt><dd>${esc(l.extra.stock)}</dd>` : ''}${l.extra && l.extra.hasSite ? `<dt>אתר קיים</dt><dd>${esc(l.extra.hasSite)}</dd>` : ''}
        ${l.updatedAt ? `<dt>עודכן</dt><dd>${when(l.updatedAt.toDate ? l.updatedAt.toDate() : null)}</dd>` : ''}${l.test ? '<dt>סימון</dt><dd>ליד של בדיקה</dd>' : ''}</dl>
      <p class="sec-t">סטטוס הטיפול</p>
      <div class="statusbar">${sel('status', STATUS.map(s => s[1]), SL[l.status])}${S.owner ? '<button type="button" class="btn k sm" id="dStatusSave">שמירת סטטוס</button>' : '<span class="mut small">רק בעל המערכת משנה סטטוס.</span>'}</div>
      <p class="sec-t">פרטי הליד</p>
      <form class="grid2" id="dEdit">
        <label>שם מלא<input name="name" value="${esc(l.name)}" maxlength="80" required></label>
        <label>שם העסק<input name="business" value="${esc(l.business || '')}" maxlength="100"></label>
        <label>טלפון<input name="phone" value="${esc(l.phone)}" dir="ltr" maxlength="10" required></label>
        <label>דוא"ל<input name="email" value="${esc(l.email || '')}" dir="ltr" maxlength="120"></label>
        <label>סוג העסק${sel('bizType', BIZ, l.bizType)}</label>
        <label>שירות מבוקש${sel('service', SVC, l.service, true)}</label>
        <label>חבילה מבוקשת${sel('pkg', PKG, l.pkg, true)}</label>
        <label class="full">הודעת הלקוח<textarea name="msg" maxlength="2000">${esc(l.msg || '')}</textarea></label>
        <div class="full row-acts"><button type="submit" class="btn l sm">שמירת פרטים</button></div>
      </form>
      <p class="sec-t">הערות מנהל</p>
      <textarea class="notes" id="dNotes" maxlength="5000">${esc(l.notes || '')}</textarea>
      <div class="row-acts"><button type="button" class="btn l sm" id="dNotesSave">שמירת הערות</button></div>
      <p class="sec-t">היסטוריית פעולות</p>
      <ul class="hist">${hist.map(h => `<li>${esc(h.action)}<small>${esc(new Date(h.ts).toLocaleString('he-IL'))} · ${esc(h.by || '')}</small></li>`).join('')}</ul>
      ${S.owner ? '<div class="row-acts" style="margin-top:28px"><button type="button" class="btn danger sm" id="dDel">מחיקת הליד</button></div>' : ''}
      <p class="msg${lastMsg && lastMsg.bad && Date.now() < lastMsg.until ? ' bad' : ''}" id="dMsg" role="status" aria-live="polite">${lastMsg && Date.now() < lastMsg.until ? esc(lastMsg.t) : ''}</p>`;
    $('dCopy').onclick = async () => { const t = [l.name, l.business, fmtPhone(l.phone), l.email].filter(Boolean).join('\n');
      try { await navigator.clipboard.writeText(t); dmsg('הפרטים הועתקו.'); } catch(e) { dmsg(t); } };
    if (S.owner){ $('dStatusSave').onclick = () => { const v = STATUS.find(s => s[1] === B.querySelector('[name=status]').value)[0];
      if (v === l.status) return dmsg('הסטטוס לא השתנה.'); save(l, {status: v}, 'סטטוס שונה מ"' + SL[l.status] + '" ל"' + SL[v] + '"'); }; }
    else B.querySelector('[name=status]').disabled = true;
    $('dEdit').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), ch = {};
      ['name','business','phone','email','bizType','service','pkg','msg'].forEach(k => { const v = String(f.get(k) || '').trim(); if (v !== String(l[k] || '')) ch[k] = k === 'phone' ? v.replace(/\D/g, '') : v; });
      if (!Object.keys(ch).length) return dmsg('לא השתנה דבר.');
      if (ch.phone !== undefined && !/^0\d{8,9}$/.test(ch.phone)) return dmsg('מספר טלפון לא תקין.', true);
      if (ch.email && !/^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(ch.email)) return dmsg('כתובת דוא"ל לא תקינה.', true);
      save(l, ch, 'עודכנו פרטים: ' + Object.keys(ch).map(k => ({name:'שם', business:'עסק', phone:'טלפון', email:'דוא"ל', bizType:'סוג עסק', service:'שירות', pkg:'חבילה', msg:'הודעה'})[k]).join(', ')); };
    $('dNotesSave').onclick = () => { const v = $('dNotes').value; if (v === (l.notes || '')) return dmsg('ההערות לא השתנו.'); save(l, {notes: v}, 'עודכנו הערות מנהל'); };
    if (S.owner) $('dDel').onclick = async () => {
      if (!confirm('למחוק את ליד #' + l.num + ' (' + l.name + ')? אי אפשר לבטל.')) return;
      try { await S.db.collection('ccc_leads').doc(l.id).delete(); closeLead(); toast('ליד #' + l.num + ' נמחק.'); } catch(e) { dmsg('המחיקה לא הצליחה: ' + (e.code || e.message), true); } };
  }
  // the message under the card survives a live refresh of the card
  let lastMsg = null;
  const dmsg = (t, bad) => { lastMsg = {t, bad, until: Date.now() + 6000}; const m = $('dMsg'); if (m){ m.textContent = t; m.classList.toggle('bad', !!bad); } };
  async function save(l, ch, action){
    dmsg('שומרים…');
    const ref = S.db.collection('ccc_leads').doc(l.id);
    try {
      await S.db.runTransaction(async tx => {
        const cur = await tx.get(ref); if (!cur.exists) throw new Error('הליד לא קיים יותר');
        const h = (cur.data().history || []).concat([{ts: new Date().toISOString(), by: S.user.email, action}]).slice(-500);
        tx.update(ref, Object.assign({}, ch, {history: h, updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: S.user.uid}));
      });
      if (document.activeElement && $('dBody').contains(document.activeElement)) document.activeElement.blur();
      dmsg('נשמר.'); drawLead();
    } catch(e) { dmsg('השמירה לא הצליחה: ' + (e.code === 'permission-denied' ? 'אין הרשאה לפעולה הזו.' : (e.message || e.code)), true); }
  }

  /* ---------------- export / backup ---------------- */
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  function download(name, text, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  const stamp = () => new Date().toISOString().slice(0, 10);
  $('csvBtn').onclick = () => { const L = filtered(false);
    const head = ['מספר ליד','תאריך','שם מלא','שם העסק','טלפון','דוא"ל','סוג העסק','שירות','חבילה','מקור','עמוד','הודעה','סטטוס','הערות מנהל'];
    const rows = L.map(l => [l.num, when(tsOf(l)), l.name, l.business, l.phone, l.email, l.bizType, l.service, l.pkg, SRC[l.source] || l.source, l.page, l.msg, SL[l.status], l.notes]);
    download('ccc-leads-' + stamp() + '.csv', '\ufeff' + [head].concat(rows).map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); };
  $('jsonBtn').onclick = () => { const L = [...S.leads.values()].map(l => Object.assign({}, l, {createdAt: tsOf(l) && tsOf(l).toISOString(), updatedAt: l.updatedAt && l.updatedAt.toDate ? l.updatedAt.toDate().toISOString() : null}));
    download('ccc-leads-backup-' + stamp() + '.json', JSON.stringify({exported: new Date().toISOString(), count: L.length, leads: L}, null, 1), 'application/json'); };

  /* ---------------- archive (old leads collection) ---------------- */
  async function loadArchive(){
    $('arcCount').textContent = 'טוען…';
    try {
      const snap = await S.db.collection('leads').get(); const R = [];
      snap.forEach(d => { const x = d.data() || {}; if (x.test) return; const reqs = Array.isArray(x.reqs) && x.reqs.length ? x.reqs : [x];
        reqs.forEach(q => { if (q.mergedInto) return; const a = q.agency || {};
          R.push({ts: q.ts || x.ts || '', name: q.name || x.name || '', phone: q.phone || x.phone || '', detail: q.detail || q.car || x.last || (a.agency ? 'פנייה מאתר CCC: ' + a.agency : ''), status: q.status || x.status || '', ccc: q.src === 'agency'}); }); });
      R.sort((a, b) => String(b.ts).localeCompare(String(a.ts))); S.legacy = R;
      $('arcCount').textContent = R.length + ' פניות בארכיון' + (R.filter(r => r.ccc).length ? ' · מתוכן ' + R.filter(r => r.ccc).length + ' פניות CCC שנשמרו לפני הפעלת המערכת החדשה' : '');
      $('arcRows').innerHTML = R.map(r => `<tr><td>${esc(r.ts ? new Date(r.ts).toLocaleString('he-IL') : '')}</td><td>${esc(r.name)}${r.ccc ? ' <span class="pill">CCC</span>' : ''}</td><td class="ltr" style="text-align:right">${esc(fmtPhone(r.phone))}</td><td>${esc(r.detail)}</td><td>${esc(r.status)}</td></tr>`).join('');
    } catch(e) { $('arcCount').textContent = 'לא ניתן לטעון את הארכיון (' + (e.code || e.message) + ').'; }
  }
  $('arcCsv').onclick = () => { if (!S.legacy) return; download('ccc-archive-' + stamp() + '.csv', '\ufeff' + [['תאריך','שם','טלפון','פרטים','סטטוס']].concat(S.legacy.map(r => [r.ts, r.name, r.phone, r.detail, r.status])).map(r => r.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); };

  /* ---------------- team (owner) ---------------- */
  function listenTeam(){
    S.db.collection('accounts').onSnapshot(s => { S.accts = {}; s.forEach(d => S.accts[d.id] = d.data()); drawTeam(); }, () => {});
    S.db.collection('approvals').onSnapshot(s => { S.apprs = {}; s.forEach(d => S.apprs[d.id] = d.data()); drawTeam(); }, () => {});
  }
  function drawTeam(){
    const ids = Object.keys(S.accts), pend = ids.filter(id => !S.apprs[id]);
    $('teamBadge').hidden = !pend.length; $('teamBadge').textContent = pend.length;
    $('teamList').innerHTML = ids.length ? ids.sort((a, b) => !S.apprs[a] ? -1 : !S.apprs[b] ? 1 : 0).map(id => { const a = S.accts[id], st = (S.apprs[id] || {}).status;
      return `<div class="card"><h2>${esc(a.name || a.email)}</h2><p class="mut ltr" style="text-align:right">${esc(a.email || '')} ${a.phone ? '· ' + esc(a.phone) : ''}</p>
        <p>${st === 'approved' ? 'מאושר' : st === 'rejected' ? 'נדחה' : '<b>ממתין לאישור</b>'}</p>
        <div class="acts">${st !== 'approved' ? `<button type="button" class="btn k sm" data-appr="${esc(id)}" data-st="approved">אישור</button>` : ''}${st !== 'rejected' ? `<button type="button" class="btn l sm" data-appr="${esc(id)}" data-st="rejected">${st === 'approved' ? 'ביטול גישה' : 'דחייה'}</button>` : ''}</div></div>`; }).join('')
      : '<p class="mut">אין בקשות גישה.</p>';
  }
  $('teamList').onclick = async e => { const b = e.target.closest('[data-appr]'); if (!b) return;
    try { await S.db.collection('approvals').doc(b.dataset.appr).set({status: b.dataset.st, ts: new Date().toISOString()}); } catch(x) { toast('הפעולה לא הצליחה: ' + (x.code || x.message)); } };

  /* ---------------- settings (owner) ---------------- */
  async function loadSettings(){
    const N = cccFb.NOTIFY || {}; const ready = !!(N.publicKey && N.serviceId && N.templateId);
    $('mailState').textContent = ready ? 'שירות הדוא"ל (EmailJS) מחובר. ההתראה נשלחת לכתובת שמוגדרת בתבנית ב-EmailJS.' : 'שירות הדוא"ל לא מוגדר (חסרים פרטי EmailJS ב-fb.js), ולכן לא נשלחות התראות בדוא"ל.';
    try { const d = await S.db.collection('ccc_meta').doc('settings').get(); $('mailOn').checked = !d.exists || d.data().emailNotify !== false; } catch(e) { $('mailOn').checked = true; }
    $('mailOn').disabled = !ready;
  }
  $('mailOn').onchange = async () => { try { await S.db.collection('ccc_meta').doc('settings').set({emailNotify: $('mailOn').checked, updatedAt: firebase.firestore.FieldValue.serverTimestamp()});
    $('setMsg').textContent = 'נשמר.'; } catch(e) { $('setMsg').textContent = 'לא נשמר: ' + (e.code === 'permission-denied' ? 'צריך לפרסם את כללי האבטחה החדשים.' : e.code); } };

  /* ---------------- views ---------------- */
  function show(v){ document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + v);
    document.querySelectorAll('[data-view]').forEach(b => b.toggleAttribute('aria-current', b.dataset.view === v) || b.removeAttribute('aria-current'));
    document.querySelectorAll('[data-view]').forEach(b => { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (v === 'archive' && !S.legacy) loadArchive(); if (v === 'settings') loadSettings(); }
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => show(b.dataset.view));
  function route(){ show('leads'); const m = location.hash.match(/^#lead\/(.+)$/); if (m){ const wait = setInterval(() => { if (S.leads.has(m[1])){ clearInterval(wait); openLead(m[1]); } }, 300); setTimeout(() => clearInterval(wait), 10000); } }

  start().catch(e => msg('אין חיבור לשרת: ' + (e && e.message), true));
})();
