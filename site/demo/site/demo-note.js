/* Demo copy of the dealer site: a small strip on every page says it is a demo, and WhatsApp / phone / e-mail links show a
   notice instead of contacting the real business. Added by CCC; the rest of the site is the original, unchanged. */
(function(){
  const msg = 'אתר הדגמה של CCC: המחירים והמלאי להמחשה בלבד, וטפסים לא נשלחים.';
  function bar(){
    if (document.getElementById('cccDemoBar')) return;
    const s = document.createElement('style');
    s.textContent = '#cccDemoBar{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483646;display:flex;gap:10px;align-items:center;width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;background:#000;color:#fff;border-radius:16px;padding:7px 7px 7px 14px;font:600 12.5px/1.35 Heebo,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35);direction:rtl}'
      + '#cccDemoBar span{min-width:0;padding-inline-start:4px}#cccDemoBar .s{display:none}#cccDemoBar a{flex:none;background:#fff;color:#000;text-decoration:none;border-radius:999px;padding:6px 12px;white-space:nowrap}'
      + '@media (max-width:560px){#cccDemoBar{font-size:12px;gap:8px}#cccDemoBar .l{display:none}#cccDemoBar .s{display:inline;white-space:nowrap}}'
      + '#cccDemoToast{position:fixed;left:50%;top:20px;transform:translateX(-50%);z-index:2147483647;max-width:calc(100% - 32px);background:#fff;color:#000;border-radius:14px;padding:12px 16px;font:500 14px/1.45 Heebo,system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.3);direction:rtl;text-align:center}';
    document.head.appendChild(s);
    const b = document.createElement('div'); b.id = 'cccDemoBar'; b.setAttribute('role', 'note');
    b.innerHTML = '<span class="l"></span><span class="s">אתר הדגמה · טפסים לא נשלחים</span><a target="_top">חזרה ל-CCC</a>';
    b.firstChild.textContent = msg; b.lastChild.href = new URL('../../', location.href).href;
    document.body.appendChild(b);
  }
  let t = 0;
  function toast(text){
    let el = document.getElementById('cccDemoToast');
    if (!el){ el = document.createElement('div'); el.id = 'cccDemoToast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = text; el.hidden = false; clearTimeout(t); t = setTimeout(() => { el.hidden = true; }, 3500);
  }
  const isContact = h => /^(https?:\/\/(wa\.me|api\.whatsapp\.com)|tel:|mailto:)/i.test(String(h || ''));
  const say = h => toast(/^tel:/i.test(h) ? 'בהדגמה: באתר אמיתי הלחיצה מחייגת לסוכנות.' : /^mailto:/i.test(h) ? 'בהדגמה: באתר אמיתי נפתח מייל לסוכנות.' : 'בהדגמה: באתר אמיתי נפתחת שיחת WhatsApp עם הסוכנות, עם פרטי הרכב.');
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && isContact(a.getAttribute('href'))){ e.preventDefault(); e.stopPropagation(); say(a.getAttribute('href')); } }, true);
  const open = window.open; window.open = function(u){ if (isContact(u)){ say(u); return null; } return open.apply(window, arguments); };
  // the site's "request received" box: in the demo nothing is sent, so say that
  const done = window.cccDone;
  if (typeof done === 'function') window.cccDone = o => done(Object.assign({}, o, {ok: true, wa: '', title: 'זו הדגמה: הפנייה לא נשלחה',
    text: 'באתר אמיתי הפנייה מגיעה ישירות למרכז הלידים של הסוכנות, ונציג חוזר ללקוח.'}));
  // the entry screen's own "thank you" step: same thing
  const step2 = document.getElementById('gateStep2');
  if (step2) new MutationObserver(() => { if (step2.hidden) return;
    const m = document.getElementById('gateMsg'), sub = document.getElementById('gateSub'), w = document.getElementById('gateWa');
    if (m) m.textContent = 'זו הדגמה: הפרטים לא נשלחו'; if (sub) sub.textContent = 'באתר אמיתי הפרטים מגיעים ישירות למרכז הלידים של הסוכנות.'; if (w) w.hidden = true;
  }).observe(step2, {attributes: true, attributeFilter: ['hidden']});
  if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
})();
