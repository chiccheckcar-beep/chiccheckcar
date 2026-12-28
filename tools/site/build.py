#!/usr/bin/env python3
"""Builds the CCC website pages from one shared layout (head, header, footer).

    python3 tools/site/build.py

Page content lives in tools/site/pages/<name>.html; {{R}} in it is the relative path to the site root
("" on root pages, "../" on pages in a folder), so every link works on the domain, in a local preview and from a file.
Output: site/index.html, site/<route>/index.html, site/privacy.html, site/terms.html, site/accessibility.html, site/404.html,
site/sitemap.xml. Do not hand-edit the generated pages: edit the content file or this layout and run the script again.
"""
import os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools', 'site')
SITE = os.path.join(ROOT, 'site')
DOMAIN = 'https://www.chiccheckcar.co.il/'
BRAND = 'CCC – Chick Chack Car'

NAV = [  # (key, label, route)
    ('home', 'ראשי', ''),
    ('services', 'השירותים שלנו', 'services/'),
    ('demo', 'הדגמה', 'demo/'),
    ('process', 'תהליך העבודה', 'process/'),
    ('pricing', 'חבילות', 'pricing/'),
    ('about', 'אודות', 'about/'),
    ('faq', 'שאלות ותשובות', 'faq/'),
]

# out file, nav key, content file, <title>, meta description, extras
PAGES = [
    ('index.html', 'home', 'home', f'{BRAND} | אתרים ומערכות דיגיטליות לסוכנויות רכב',
     'CCC בונה לסוכנויות רכב ולעסקים בעולם הרכב אתרים חכמים: קטלוג רכבים, עמודי רכב, ניהול מלאי וקבלת פניות, עם תחזוקה ושירות שוטף.',
     {'hero': True}),
    ('services/index.html', 'services', 'services', f'השירותים שלנו | {BRAND}',
     'אתרים לסוכנויות רכב, מגרשי מכוניות וטרייד-אין, מוסכים, דיטיילינג, אביזרי רכב, ליסינג והשכרה, ופתרונות דיגיטליים נוספים לעולם הרכב.', {}),
    ('demo/index.html', 'demo', 'demo', f'הדגמה: אתר לסוכנות רכב | {BRAND}',
     'הדגמה חיה של אתר סוכנות רכב מלא: קטלוג, חיפוש וסינון, עמוד לכל דגם, מחשבון מימון, אזור אישי ופניות ב-WhatsApp.', {}),
    ('process/index.html', 'process', 'process', f'תהליך העבודה | {BRAND}',
     'שישה שלבים מהשיחה הראשונה ועד אתר באוויר: היכרות, אפיון, עיצוב, פיתוח, בדיקות והשקה, ותחזוקה שוטפת.', {}),
    ('pricing/index.html', 'pricing', 'pricing', f'חבילות ומחירים | {BRAND}',
     'חבילות CCC STARTER, PROFESSIONAL ו-PREMIUM: מחירי הקמה ומנוי חודשי, טבלת השוואה, מה כלול ומה עשוי לעלות בנוסף.', {}),
    ('about/index.html', 'about', 'about', f'אודות | {BRAND}',
     'CCC מחברת בין עולם הרכב לעולם הדיגיטלי: אתרים ומערכות לעסקים בתחום הרכב, עם עיצוב מקצועי ושירות אישי.', {}),
    ('faq/index.html', 'faq', 'faq', f'שאלות ותשובות | {BRAND}',
     'תשובות לשאלות נפוצות על בניית אתר לסוכנות רכב: זמני הקמה, התאמה לנייד, ניהול רכבים, דומיין, מנוי חודשי ושדרוגים.', {}),
    ('contact/index.html', 'contact', 'contact', f'יצירת קשר | {BRAND}',
     'השאירו פרטים ונחזור אליכם לשיחת היכרות על אתר לסוכנות או לעסק שלכם בעולם הרכב.', {'fb': True}),
    ('privacy.html', None, 'privacy', f'מדיניות פרטיות | {BRAND}', 'מדיניות הפרטיות של CCC: איזה מידע נאסף בטופס יצירת הקשר ולמה.', {}),
    ('terms.html', None, 'terms', f'תנאי שימוש | {BRAND}', 'תנאי השימוש באתר CCC – Chick Chack Car.', {}),
    ('accessibility.html', None, 'accessibility', f'הצהרת נגישות | {BRAND}', 'הצהרת הנגישות של אתר CCC – Chick Chack Car.', {}),
    ('404.html', None, '404', f'העמוד לא נמצא | {BRAND}', 'העמוד שחיפשתם לא נמצא.', {'abs': True, 'noindex': True}),
]

WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5.1 5.1 0 0 0 1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>'



BIZ_TYPES = ['סוכנות רכב', 'מגרש רכבים', 'טרייד-אין', 'מוסך', 'מרכז שירות', 'דיטיילינג ושטיפת רכבים', 'אביזרי רכב', 'צמיגייה',
             'ליסינג והשכרה', 'עסק אחר בתחום הרכב']   # keep in sync with bizTypes() in firestore.rules


def quick_form(source):
    """Short lead form (CCC – LEAD CENTER) placed on a page with {{LEADFORM:<source>}}."""
    p = 'q' + source
    opts = ''.join(f'<option>{b}</option>' for b in BIZ_TYPES)
    return f'''<section class="sec gray" aria-labelledby="{p}T">
  <div class="wrap contact">
    <div class="contact-side rv">
      <p class="eyebrow">השאירו פרטים</p>
      <h2 class="h2" id="{p}T">רוצים לשמוע עוד? <span class="dim">נחזור אליכם.</span></h2>
      <p>השאירו שם וטלפון, ונחזור אליכם לשיחת היכרות קצרה.</p>
    </div>
    <form class="form rv d1" data-lead-form data-source="{source}" novalidate>
      <div class="f"><label for="{p}Name">שם מלא</label><input id="{p}Name" name="name" autocomplete="name" required maxlength="80"><p class="err" data-e="name"></p></div>
      <div class="f"><label for="{p}Phone">מספר טלפון</label><input id="{p}Phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required maxlength="15" placeholder="050-0000000"><p class="err" data-e="phone"></p></div>
      <div class="f"><label for="{p}Biz">שם העסק <span class="opt">(לא חובה)</span></label><input id="{p}Biz" name="business" autocomplete="organization" maxlength="100"></div>
      <div class="f"><label for="{p}Type">סוג העסק</label><select id="{p}Type" name="bizType" required><option value="">בחרו</option>{opts}</select><p class="err" data-e="bizType"></p></div>
      <div class="f full"><label for="{p}Msg">הודעה <span class="opt">(לא חובה)</span></label><textarea id="{p}Msg" name="msg" maxlength="2000" style="min-height:90px"></textarea></div>
      <div class="f full"><label class="ck"><input type="checkbox" name="ok"><span>קראתי ואני מסכים/ה ל<a href="{{{{R}}}}privacy.html" target="_blank" rel="noopener">מדיניות הפרטיות</a>.</span></label><p class="err" data-e="ok"></p></div>
      <button class="btn btn-k" type="submit">שליחת פרטים</button>
      <p class="form-msg" role="status" aria-live="polite"></p>
    </form>
  </div>
</section>
'''

def link(R, route):
    """Relative link to a route ('' = home)."""
    if R == '/':
        return '/' + route
    return (R + route) or './'


def layout(out, key, body, title, desc, x):
    depth = out.count('/')
    R = '/' if x.get('abs') else '../' * depth
    canon = DOMAIN + ('' if out == 'index.html' else out.replace('index.html', ''))
    A = (R if R != '/' else '/')
    nav = ''.join(f'<a href="{link(R, r)}"{" aria-current=\"page\"" if k == key else ""}>{l}</a>' for k, l, r in NAV)
    robots = '<meta name="robots" content="noindex">\n' if x.get('noindex') else ''
    ld = ''
    if key == 'home':
        ld = ('<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"ProfessionalService","name":"CCC – Chick Chack Car",'
              '"alternateName":"צ\'יק צ\'אק רכב","description":"בניית אתרים ומערכות דיגיטליות לסוכנויות רכב ולעסקים בעולם הרכב בישראל.",'
              f'"url":"{DOMAIN}","logo":"{DOMAIN}logo.png","image":"{DOMAIN}media/bg.jpg","email":"chiccheckcar@gmail.com",'
              '"telephone":"+972-54-576-2802","areaServed":{"@type":"Country","name":"Israel"},"inLanguage":"he"}\n</script>\n')
    hero_pre = '<link rel="preload" as="image" href="media/bg.jpg">\n' if x.get('hero') else ''
    admin_css = f'<link rel="stylesheet" href="{A}assets/admin.css">\n' if x.get('admin') else ''
    scripts = ''
    if x.get('fb') or 'data-lead-form' in body:
        scripts += f'<script src="{A}fb.js"></script>\n'
    if x.get('admin'):
        scripts += f'<script src="{A}terms.js"></script>\n'
    scripts += f'<script src="{A}assets/app.js"></script>\n'
    if x.get('admin'):
        scripts += f'<script src="{A}assets/admin.js"></script>\n'
    admin_html = open(os.path.join(SRC, 'partials', 'admin.html'), encoding='utf-8').read() if x.get('admin') else ''
    root_meta = '' if R == '/' else R
    page = f'''<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
{robots}<meta name="theme-color" content="#000000">
<meta name="ccc-root" content="{root_meta}">
<link rel="canonical" href="{canon}">
<link rel="icon" type="image/png" sizes="32x32" href="{A}favicon-32.png"><link rel="icon" type="image/png" sizes="48x48" href="{A}favicon-48.png"><link rel="icon" type="image/png" sizes="192x192" href="{A}icon-192.png"><link rel="apple-touch-icon" href="{A}apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="{BRAND}">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="{DOMAIN}media/bg.jpg">
<meta property="og:url" content="{canon}">
<meta name="twitter:card" content="summary_large_image">
{'<meta name="google-site-verification" content="sSoFORqeqcn5dSp7ZBZkueVA2f8GaVe-PEmyP4Vk3ZM">' + chr(10) if key == 'home' else ''}<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap">
{hero_pre}<link rel="stylesheet" href="{A}assets/site.css">
{admin_css}{ld}</head>
<body class="{'home' if x.get('hero') else 'inner'}">
<a class="skip" href="#main">דילוג לתוכן</a>
<header class="hdr" id="hdr">
  <div class="wrap">
    <a class="brand" href="{link(R, '')}" aria-label="CCC – Chick Chack Car, לעמוד הראשי"><img src="{A}media/mark.png" alt="CCC – Chick Chack Car" width="64" height="26"></a>
    <nav class="nav" aria-label="ניווט ראשי">{nav}</nav>
    <a class="hdr-cta" href="https://wa.me/972545762802?text=%D7%A9%D7%9C%D7%95%D7%9D%2C%20%D7%94%D7%92%D7%A2%D7%AA%D7%99%20%D7%9E%D7%94%D7%90%D7%AA%D7%A8%20%D7%A9%D7%9C%20CCC%20%D7%95%D7%90%D7%A9%D7%9E%D7%97%20%D7%9C%D7%A9%D7%9E%D7%95%D7%A2%20%D7%A2%D7%9C%20%D7%90%D7%AA%D7%A8%20%D7%9C%D7%A2%D7%A1%D7%A7%20%D7%A9%D7%9C%D7%99." target="_blank" rel="noopener">בואו נדבר</a>
    <button class="menu-btn" id="menuBtn" type="button" aria-label="פתיחת תפריט" aria-expanded="false" aria-controls="mnav"><span></span><span></span><span></span></button>
  </div>
  <nav class="subnav" aria-label="ניווט ראשי"><div class="subnav-in">{nav}</div></nav>
</header>
<nav class="mnav" id="mnav" aria-label="תפריט">{nav}<a class="btn btn-k" href="https://wa.me/972545762802?text=%D7%A9%D7%9C%D7%95%D7%9D%2C%20%D7%94%D7%92%D7%A2%D7%AA%D7%99%20%D7%9E%D7%94%D7%90%D7%AA%D7%A8%20%D7%A9%D7%9C%20CCC%20%D7%95%D7%90%D7%A9%D7%9E%D7%97%20%D7%9C%D7%A9%D7%9E%D7%95%D7%A2%20%D7%A2%D7%9C%20%D7%90%D7%AA%D7%A8%20%D7%9C%D7%A2%D7%A1%D7%A7%20%D7%A9%D7%9C%D7%99." target="_blank" rel="noopener">בואו נדבר</a></nav>

<main id="main">
{body.replace('{{R}}', A if R != '/' else '/')}
</main>

<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <div class="ftr-brand"><img src="{A}logo-wide.png" alt="CCC – Chick Chack Car" width="76" height="40"><b>CCC – CHICK CHACK CAR</b><span class="ltr">Digital Solutions for Automotive Businesses</span></div>
      <nav class="ftr-col" aria-label="עמודי האתר"><h2>האתר</h2>
        {''.join(f'<a href="{link(R, r)}">{l}</a>' for k, l, r in NAV)}
      </nav>
      <nav class="ftr-col" aria-label="מידע"><h2>מידע</h2>
        <a href="{link(R, 'contact/')}">יצירת קשר</a><a href="{link(R, 'privacy.html')}">מדיניות פרטיות</a><a href="{link(R, 'terms.html')}">תנאי שימוש</a><a href="{link(R, 'accessibility.html')}">הצהרת נגישות</a><a href="{link(R, 'admin/')}" rel="nofollow">כניסת מנהל</a>
      </nav>
      <div class="ftr-col ftr-contact"><h2>דברו איתנו</h2>
        <a class="ftr-btn" href="https://wa.me/972545762802" target="_blank" rel="noopener">{WA_SVG}<span>WhatsApp</span></a>
        <a class="ftr-btn" href="tel:+972545762802"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/></svg><span class="ltr">054-576-2802</span></a>
        <a class="ftr-btn" href="mailto:chiccheckcar@gmail.com"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span class="ltr">chiccheckcar@gmail.com</span></a>
      </div>
    </div>
    <div class="ftr-bot"><span>© <span id="yr">2026</span> CCC – Chick Chack Car</span></div>
  </div>
</footer>

<a class="wa-fab" id="waFab" href="https://wa.me/972545762802" target="_blank" rel="noopener" aria-label="שיחה ב-WhatsApp">{WA_SVG}</a>
{admin_html}
{'<script>if (/^#admin/.test(location.hash)) location.replace("admin/" + location.hash.replace(/^#admin\\/?/, "#"));</script>' + chr(10) if key == 'home' else ''}{scripts}</body>
</html>
'''
    # links inside content must never be bare '#'
    assert not re.search(r'href="#"', page), out
    return page


def main():
    for out, key, name, title, desc, x in PAGES:
        body = open(os.path.join(SRC, 'pages', name + '.html'), encoding='utf-8').read()
        body = re.sub(r'\{\{LEADFORM:([a-z]+)\}\}', lambda m: quick_form(m.group(1)), body)
        dst = os.path.join(SITE, out)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, 'w', encoding='utf-8').write(layout(out, key, body, title, desc, x))
        print('built', out)
    urls = [(DOMAIN + ('' if o == 'index.html' else o.replace('index.html', '')), '1.0' if o == 'index.html' else ('0.3' if o.endswith('.html') and '/' not in o else '0.8'))
            for o, k, n, t, d, x in PAGES if not x.get('noindex')]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + \
         ''.join(f'  <url><loc>{u}</loc><priority>{p}</priority></url>\n' for u, p in urls) + '</urlset>\n'
    open(os.path.join(SITE, 'sitemap.xml'), 'w', encoding='utf-8').write(sm)
    print('built sitemap.xml')


if __name__ == '__main__':
    main()
