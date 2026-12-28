const { chromium } = require('/opt/node-tools/node_modules/playwright');
const B = 'http://127.0.0.1:8766/', EMU_FS = 'http://127.0.0.1:8085/v1/projects/chiccheckcar-8003f/databases/(default)/documents', EMU_AUTH = 'http://127.0.0.1:9099';
const OWNER = 'ankermeir2005@gmail.com', PW = 'Test-1234';
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const fsGet = async (path, auth) => { const r = await fetch(EMU_FS + '/' + path, {headers: auth ? {Authorization: 'Bearer ' + auth} : {}}); return {status: r.status, json: await r.json().catch(() => ({}))}; };
const signUp = async (email, pw) => (await (await fetch(EMU_AUTH + '/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email, password: pw, returnSecureToken: true})})).json());
(async () => {
  await signUp(OWNER, PW);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--proxy-bypass-list=<local>;localhost;127.0.0.1'], proxy: {server: process.env.HTTPS_PROXY, bypass: '<local>,localhost,127.0.0.1'} });
  const errs = []; const watch = p => p.on('pageerror', e => errs.push(e.message));
  let mails = 0;
  const visitor = await b.newContext(); await visitor.route('**/api.emailjs.com/**', r => { mails++; r.fulfill({status: 200, body: 'ok'}); });
  // 1. lead from the contact form
  const c = await visitor.newPage(); watch(c);
  await c.goto(B + 'contact/?emu=1', {waitUntil: 'networkidle'});
  await c.click('#leadForm [type=submit]'); ok(await c.locator('#leadForm .err:not(:empty)').count() >= 6, '1a contact form: empty submit is blocked with field errors');
  await c.fill('[name=name]', 'ישראל ישראלי'); await c.fill('[name=business]', 'מוטורס בדיקה'); await c.fill('[name=phone]', '050-1234567'); await c.fill('[name=email]', 'test@example.com');
  await c.selectOption('[name=bizType]', 'סוכנות רכב'); await c.selectOption('[name=service]', 'אתר לסוכנות רכב'); await c.selectOption('[name=pkg]', 'CCC PROFESSIONAL');
  await c.check('[name=hasSite][value="לא"]'); await c.fill('[name=msg]', 'הודעת בדיקה'); await c.check('[name=ok]');
  await c.locator('#leadForm [type=submit]').dblclick();                                       // double click on purpose
  await c.waitForSelector('.form-done', {timeout: 20000});
  ok((await c.textContent('.form-done')).includes('#1'), '1b contact form: success shown with lead number #1');
  // 2. saved in the database
  const d1 = await fsGet('ccc_leads/1', 'owner');
  const f = d1.json.fields || {};
  ok(d1.status === 200 && f.name.stringValue === 'ישראל ישראלי' && f.phone.stringValue === '0501234567' && f.status.stringValue === 'new' && f.source.stringValue === 'contact' && f.page.stringValue === '/contact/' && f.pkg.stringValue === 'CCC PROFESSIONAL' && f.createdAt.timestampValue, '2  lead #1 saved in Firestore with all fields (' + Object.keys(f).length + ' fields)');
  // 6. not twice: double click made one lead; resubmitting the same submission id returns the same number
  const ctr = await fsGet('ccc_meta/counter', 'owner'); ok(ctr.json.fields.n.integerValue === '1', '6a double click created exactly one lead (counter = 1)');
  const again = await c.evaluate(async () => { const a = {name: 'חוזר פעמיים', phone: '0529999999', bizType: 'מוסך', source: 'contact', page: '/contact/', sid: 'samesubmission123'};
    const n1 = await CCCLeads.submit(a), n2 = await CCCLeads.submit(a); return [n1, n2]; });
  const ctr2 = await fsGet('ccc_meta/counter', 'owner');
  ok(again[0] === again[1] && ctr2.json.fields.n.integerValue === '2', '6b same submission sent twice -> one lead (#' + again[0] + ' both times, counter 2)');
  ok(mails >= 1, '   e-mail notification was called (blocked in test)');
  // quick form on the services page = source "services"
  const s = await visitor.newPage(); watch(s); await s.goto(B + 'services/?emu=1', {waitUntil: 'networkidle'});
  await s.fill('form[data-source=services] [name=name]', 'דנה כהן'); await s.fill('form[data-source=services] [name=phone]', '0541112223');
  await s.selectOption('form[data-source=services] [name=bizType]', 'מוסך'); await s.check('form[data-source=services] [name=ok]'); await s.click('form[data-source=services] [type=submit]');
  await s.waitForSelector('form[data-source=services] .form-done', {timeout: 20000});
  const d3 = await fsGet('ccc_leads/3', 'owner'); ok(d3.json.fields && d3.json.fields.source.stringValue === 'services', '   services page quick form -> lead #3 with source "services"');
  // pricing button -> contact with package -> source "package"
  const pk = await visitor.newPage(); watch(pk); await pk.goto(B + 'pricing/?emu=1', {waitUntil: 'networkidle'}); await pk.click('a[href*="pkg=CCC%20PREMIUM"]'); await pk.waitForURL(/contact/);
  ok(await pk.inputValue('[name=pkg]') === 'CCC PREMIUM', '   pricing "בחירת PREMIUM" opens the form with the package selected');
  // 7. unauthorized access
  const anon = await c.evaluate(async () => { const db = await claude.use('db'); try { await db.collection('ccc_leads').get(); return 'READ'; } catch(e) { return e.code; } });
  ok(anon === 'permission-denied', '7a a site visitor cannot read leads (' + anon + ')');
  const noauth = await fsGet('ccc_leads/1'); ok(noauth.status === 403, '7b direct request without login is refused (HTTP ' + noauth.status + ')');
  const bad = await c.evaluate(async () => { const db = await claude.use('db'); const r = [];
    try { await db.collection('ccc_leads').doc('1').update({status: 'won'}); r.push('update-ALLOWED'); } catch(e) { r.push('update ' + e.code); }
    try { await CCCLeads.submit({name: 'א', phone: '123', bizType: 'מוסך', source: 'contact', page: '/x', sid: 'badphonebadphone1'}); r.push('badphone-ALLOWED'); } catch(e) { r.push('badphone ' + e.code); }
    try { await db.collection('ccc_leads').doc('99').set({num: 99, name: 'זיוף', phone: '0501111111', bizType: 'מוסך', source: 'contact', page: '/', status: 'won', notes: '', history: [{}], createdAt: firebase.firestore.FieldValue.serverTimestamp(), createdBy: 'x', sid: 'fakefakefake123'}); r.push('forge-ALLOWED'); } catch(e) { r.push('forge ' + e.code); }
    return r; });
  ok(bad.every(x => !/ALLOWED/.test(x)), '7c server rules refuse: visitor changing a status, a bad phone, a forged lead -> ' + bad.join(' | '));
  // unapproved staff
  const staffCtx = await b.newContext(); const st = await staffCtx.newPage(); watch(st);
  await st.goto(B + 'admin/?emu=1', {waitUntil: 'networkidle'}); await st.click('[data-tab=reg]');
  await st.fill('#rgName', 'עובד חדש'); await st.fill('#rgMail', 'staff@example.com'); await st.fill('#rgPw', 'Staff-123'); await st.click('#fReg [type=submit]');
  await st.waitForTimeout(2500); ok(await st.locator('#app').isHidden() && /ממתין לאישור|נשלחה/.test(await st.textContent('#lockMsg')), '7d unapproved staff stays locked out: "' + (await st.textContent('#lockMsg')).trim() + '"');
  const stRead = await st.evaluate(async () => { const {db} = await cccFb.init(); try { await db.collection('ccc_leads').get(); return 'READ'; } catch(e) { return e.code; } });
  ok(stRead === 'permission-denied', '7e unapproved staff cannot read leads even directly (' + stRead + ')');
  // 3-5. owner: sees the leads, changes a status, reload keeps it
  const ownerCtx = await b.newContext({viewport: {width: 1366, height: 860}}); const a = await ownerCtx.newPage(); watch(a);
  await a.goto(B + 'admin/?emu=1', {waitUntil: 'networkidle'}); await a.fill('#inMail', OWNER); await a.fill('#inPw', PW); await a.click('#fIn [type=submit]');
  await a.waitForSelector('#rows tr', {timeout: 20000});
  ok(await a.locator('#rows tr').count() === 3, '3  the leads appear in the lead center (' + await a.locator('#rows tr').count() + ' rows)');
  ok((await a.textContent('#kpis')).includes('סך כל הלידים'), '   dashboard KPIs: ' + (await a.locator('.kpi b').allTextContents()).join(' / '));
  await a.click('#rows tr[data-id="1"]'); await a.waitForSelector('#dName');
  await a.selectOption('#dBody [name=status]', 'נוצר קשר'); await a.click('#dStatusSave'); await a.waitForFunction(() => /נשמר/.test(document.getElementById('dMsg').textContent), null, {timeout: 15000});
  await a.fill('#dNotes', 'התקשרתי, לחזור ביום ראשון'); await a.click('#dNotesSave'); await a.waitForFunction(() => /נשמר/.test(document.getElementById('dMsg').textContent), null, {timeout: 15000});
  ok(true, '4  status changed to "נוצר קשר" and a manager note saved');
  await a.reload({waitUntil: 'domcontentloaded'}); await a.waitForSelector('#rows tr', {timeout: 20000});
  const row1 = await a.textContent('#rows tr[data-id="1"]');
  ok(row1.includes('נוצר קשר'), '5  after reload the status is still "נוצר קשר"');
  const d1b = await fsGet('ccc_leads/1', 'owner');
  ok(d1b.json.fields.status.stringValue === 'contacted' && d1b.json.fields.notes.stringValue.includes('ביום ראשון') && d1b.json.fields.history.arrayValue.values.length === 3, '   database: status contacted, note saved, history has 3 entries');
  // live notification of a new lead while the lead center is open
  const n = await visitor.newPage(); watch(n); await n.goto(B + 'about/?emu=1', {waitUntil: 'networkidle'});
  await n.fill('form[data-source=about] [name=name]', 'רון לוי'); await n.fill('form[data-source=about] [name=phone]', '0533334444'); await n.selectOption('form[data-source=about] [name=bizType]', 'צמיגייה'); await n.check('form[data-source=about] [name=ok]'); await n.click('form[data-source=about] [type=submit]');
  await a.waitForSelector('.toast', {timeout: 15000}); ok((await a.textContent('.toast')).includes('ליד חדש #4'), '9  live: "' + (await a.textContent('.toast')) + '" appeared in the open lead center');
  ok(await a.locator('#rows tr').count() === 4, '   the counter and table updated live (4 rows, new badge ' + await a.textContent('#newBadge') + ')');
  // filters
  if (await a.locator('#drawer:not([hidden])').count()) await a.keyboard.press('Escape');
  await a.selectOption('#fSource', 'about'); ok(await a.locator('#rows tr').count() === 1, '   filter by source works'); await a.click('#fClear');
  await a.selectOption('#fType', 'מוסך'); ok(await a.locator('#rows tr').count() === 2, '   filter by business type works'); await a.click('#fClear');
  // approve staff, staff can see but cannot change status
  await a.click('[data-view=team]'); await a.waitForSelector('[data-appr][data-st=approved]'); await a.click('[data-appr][data-st=approved]'); await a.waitForTimeout(1200);
  await st.reload({waitUntil: 'domcontentloaded'}); await st.waitForSelector('#rows tr', {timeout: 20000});
  await st.click('#rows tr[data-id="2"]'); await st.waitForSelector('#dName');
  ok(await st.locator('#dBody [name=status]').isDisabled(), '   approved staff sees leads; status select is locked for staff');
  const stUpd = await st.evaluate(async () => { const {db} = await cccFb.init(); try { await db.collection('ccc_leads').doc('2').update({status: 'won', updatedAt: firebase.firestore.FieldValue.serverTimestamp(), updatedBy: (await cccFb.current()).uid}); return 'ALLOWED'; } catch(e) { return e.code; } });
  ok(stUpd === 'permission-denied', '   staff changing a status directly is refused by the server (' + stUpd + ')');
  // delete (owner)
  a.on('dialog', dlg => dlg.accept()); await a.click('[data-view=leads]'); await a.click('#rows tr[data-id="2"]'); await a.waitForSelector('#dDel'); await a.click('#dDel'); await a.waitForTimeout(1500);
  ok((await fsGet('ccc_leads/2', 'owner')).status === 404, '   owner can delete a lead (lead #2 deleted)');
  // archive + settings load
  await a.click('[data-view=archive]'); await a.waitForFunction(() => !/טוען/.test(document.getElementById('arcCount').textContent)); ok(true, '   archive tab: ' + (await a.textContent('#arcCount')));
  await a.click('[data-view=settings]'); await a.waitForTimeout(800); await a.click('#mailOn'); await a.waitForFunction(() => /נשמר/.test(document.getElementById('setMsg').textContent), null, {timeout: 10000}); ok(true, '   settings: e-mail notification switch saved');
  await a.click('[data-view=leads]'); await a.screenshot({path: (process.env.SP || '.') + '/lc-desktop.png'});
  await a.click('#rows tr[data-id="1"]'); await a.waitForSelector('#dName'); await a.screenshot({path: (process.env.SP || '.') + '/lc-card.png'});
  // 8. mobile
  const m = await (await b.newContext({viewport: {width: 390, height: 844}, isMobile: true})).newPage(); watch(m);
  await m.goto(B + 'admin/?emu=1', {waitUntil: 'networkidle'}); await m.fill('#inMail', OWNER); await m.fill('#inPw', PW); await m.click('#fIn [type=submit]');
  await m.waitForSelector('#rows tr', {timeout: 20000});
  const wide = await m.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  await m.screenshot({path: (process.env.SP || '.') + '/lc-mobile.png'}); await m.click('#rows tr[data-id="1"]'); await m.waitForSelector('#dName'); await m.screenshot({path: (process.env.SP || '.') + '/lc-mobile-card.png'});
  ok(!wide, '8  mobile: the lead center works at 390px, no sideways scroll');
  ok(errs.length === 0, '   no page errors ' + JSON.stringify(errs));
  await b.close();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
