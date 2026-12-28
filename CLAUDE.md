# CCC – Chick Chack Car — company website

Hebrew (RTL) website of CCC – Chick Chack Car (צ'יק צ'אק רכב). Business direction (owner, 2026-12-28): CCC builds websites and
digital systems for car dealerships, car lots and trade-in companies in Israel. The site sells those services to dealership owners.
Live at www.chiccheckcar.co.il (GitHub Pages: every push to `main` deploys `site/`).

The previous site (the owner's own car dealership: catalog of 113 models, car pages, personal area, finance wizard, Lynk & Co ad,
system audit) is kept whole in the branch `backup/dealer-site` (commit 98fafe5), including its CLAUDE.md with all of its rules.
Nothing of it is on the live site any more; restore files from that branch if the owner asks.

## Structure (multi-page, owner 2026-12-28: every nav item is its own page, no one-page site)

```
tools/site/build.py   python3 tools/site/build.py  -> builds every page below from ONE layout (head, nav, footer).
tools/site/pages/     The content of each page (home, services, demo, process, pricing, about, faq, contact, privacy, terms,
                      accessibility, 404). {{R}} = relative path to the site root. Edit these, then run build.py.
tools/site/partials/admin.html   Markup of the leads center, injected into the home page only.
site/
  index.html          /            home + the LEADS CENTER (index.html#admin, team only)   GENERATED
  services/index.html /services    7 services, each with a mockup, what's included, benefits, quote button   GENERATED
  demo/index.html     /demo        full interactive demo dealership                         GENERATED
  process/index.html  /process     6 steps                                                  GENERATED
  pricing/index.html  /pricing     3 packages, comparison table, not included, extra costs  GENERATED
  about/index.html    /about                                                                GENERATED
  faq/index.html      /faq         10 questions, accordion (one open; /faq/#<id> opens one) GENERATED
  contact/index.html  /contact     the real contact form ("בואו נדבר" button); ?service=<option> preselects   GENERATED
  privacy.html, terms.html, accessibility.html, 404.html, sitemap.xml                       GENERATED
  assets/site.css     the one stylesheet for all pages
  assets/app.js       header, mobile menu, hero video, reveal, FAQ, contact form (saves to Firestore)
  assets/demo.js      the demo dealership (CCCDemo.mount; data-demo="full" on /demo, "short" on the home page)
  assets/admin.css, assets/admin.js   leads center, moved unchanged from the dealer site (+ agency label / block)
  fb.js               Firebase connection (see Data layer). terms.js: CCC_STAGES used by the leads center drawer.
  media/              hero video + posters, about.jpg, mark.png, demo/ (8 white car photos + lc-1..4 from the owner's footage)
  logo.png, logo-wide.png, favicons, robots.txt
tools/specs, tools/gen_*.py, docs/   leftovers of the old dealer site; not used; do not run gen_*.py.
```

Rules for pages: the nav (ראשי, השירותים שלנו, הדגמה, תהליך העבודה, חבילות, אודות, שאלות ותשובות + "בואו נדבר" -> /contact)
and the footer are identical on every page and come only from build.py; the active page gets aria-current. Links are relative
(work on the domain, locally and from files), except 404.html which uses root links. No link may be "#" (build.py asserts it).
Every page has its own title + description + canonical. Page transitions: CSS @view-transition.
The service quote buttons and pricing buttons pass ?service=<exact option text of #fService>; keep them in sync.

Preview locally: `cd site && python3 -m http.server 8080` then open http://localhost:8080.

## Design (owner, 2026-12-28)

Apple-level, black / white / grey only, large precise typography (Heebo), lots of white space, gentle animations
(.rv reveal, respects prefers-reduced-motion), full mobile support, Hebrew RTL, no emoji, not a generic template.
Colours: #000, #fff, ink #1d1d1f, muted #6e6e73, line #d2d2d7, soft #f5f5f7. WhatsApp buttons are black too.

## Content rules (owner)

- Never invent testimonials, clients, success figures or data. Do not present fictional data as real.
- The demo is a FICTIONAL dealership "Demo Motors" (DEMO in app.js); every car, price, year and km there is an example and the
  page says so under the demo. Never present it as a real client.
- Packages and prices come only from the owner: STARTER 2,490 ₪ setup + 199 ₪/month; PROFESSIONAL 3,900 + 349 (recommended);
  PREMIUM 6,900 + 499. Note under them: "המחיר הסופי תלוי בהיקף הפרויקט".
- Drafts the owner must approve (written 2026-12-28 from the owner's own service descriptions, no invented facts): FAQ answers,
  the services page texts (what you get / benefits), process step descriptions, the pricing comparison table, 'not included'
  and 'extra costs', the about values, and the legal pages.
- Contact: WhatsApp / phone 054-576-2802 (972545762802), e-mail chiccheckcar@gmail.com.

## Contact form

The form (#leadForm on /contact, assets/app.js) saves for real: Firestore leads/<visitor uid> (anonymous Firebase sign-in), one request in reqs[] per
submit with src 'agency' and an `agency` object {name, agency, phone, stock, hasSite, service, msg}; detail = one-line summary.
Success is shown only after the transaction succeeded; on failure the visitor gets a prefilled WhatsApp link instead.
After saving, an EmailJS notification goes to the owner (cccFb.NOTIFY in fb.js). The leads center shows these requests with the
source label "פנייה מסוכנות (אתר CCC)" and a "פרטי הסוכנות" block in the lead page. No change to firestore.rules was needed.
Tests: set test:true on the doc (the leads center hides test docs) and block api.emailjs.com.

## Data layer — Firebase (from the dealer site; the leads center still uses all of it)

Note: customer accounts, me.html, the audit and the purchase stages shown to customers belonged to the dealer site and are
not on the current site; older leads in Firestore keep those fields and the leads center still shows them.

`site/fb.js` (loaded first on every page, also by both generators) provides the old claude.ai runtime calls
`window.claude.use('db' | 'user' | 'downloads')` on top of Firebase (project `chiccheckcar-8003f`, compat SDK from gstatic):
- `db` is Firestore. `user.id()` is the Firebase Auth uid; visitors are signed in anonymously on their first request.
- `user.isOwner()` / `cccFb.isOwnerUser()` = signed in with the owner email (ankermeir2005@gmail.com, set in fb.js and firestore.rules).
- Admin area (index.html#admin): owner and staff sign in with Firebase email/password (`cccFb.signIn/signUp/signOut`).
  Staff create an account -> `accounts/<uid>`; the owner approves -> `approvals/<uid>` {status:'approved'}.
  Only the owner changes a customer's status or purchase stage (owner, 2026-10-25): staff see the selects disabled;
  firestore.rules lets staff update leads only with the doc status unchanged, and `progress` is owner-write only.
  (Per-request statuses inside `reqs[]` are blocked for staff in the UI only — rules can't check array items.)
- Leads center: clicking a lead opens its customer details as a full page inside the admin (owner, 2026-10-25),
  address index.html#admin/lead/<rowId>; browser back / "חזרה לכל הלידים" / Esc returns to the list.
- Access is enforced by `firestore.rules` (repo root). After changing it, paste it in Firebase console -> Firestore -> Rules -> Publish.
- Firebase console needs: Authentication with Email/Password + Anonymous enabled, the owner user added, Firestore created.

Lead saving (2026-10-28): cccLead runs one save at a time per page (window.__cccLeadQ) and each save is a Firestore
transaction (read + write of leads/<uid> together); the admin save() of a request is a transaction too. So a double click,
two quick actions or a team update at the same moment can't overwrite a request. car.html locks its submit button while sending.
New-request e-mail (2026-10-29): after a request is saved, cccLead posts name / phone / car / type to EmailJS
(api.emailjs.com) using cccFb.NOTIFY {serviceId, templateId, publicKey} in fb.js. Empty publicKey = off. Never sends ID, income or bank.
Data shapes:
- `leads/<customerUid>` doc: {name, phone, city, status, src, ts, history[], reqs[], loan, profile, unseen, last}.
  Each customer request is an item in `reqs[]` {rid, ts, src, car, detail, name, phone, city, status, note, unseen, loan?};
  the admin list shows every request as its own row.
- Statuses: new, work, meet, quote, uw, won, lost, noans, cold (cold = left details at the gate, no request yet).

Customer accounts (2026-10-25): Firebase Auth email/password (auth.js + fb.js customerRegister). Registering links the visitor's
anonymous session, so the uid and leads/<uid> stay the same; signing in on another device opens the same doc. Password reset =
Firebase reset e-mail. The browser keeps only name/phone/city/email/username (ccc_me); ID number + birth date live only in
leads/<uid>.profile. Old browser-only accounts (PBKDF2 hash in ccc_me) move to Firebase on their next sign-in with the same password.
Personal area (me.html) lists requests from the server (leads/<uid>.reqs; local-only ones are flagged "not saved") with the deal
(request.deal = price, down, monthly, months, rate, balloon, saved by cccLead) and the purchase-process timeline.
Purchase process: 12 stages in terms.js (CCC_STAGES / CCC_STAGE_LABEL). The team sets the stage per request in the leads-center
drawer ("שלב בתהליך הרכישה") -> progress/<customerUid> {reqs: {<rid>: {stage, result, ts, by, log[]}}}; customers can only read it.
No stage yet = stage 2 ("waiting for review").
Status -> stage sync (owner, 2026-10-29): when the owner changes a request's status, syncStage() moves the customer's stage forward only
(work/meet/quote -> 5, uw -> 6, won -> 9); 'lost' sets result 'closed' (customer sees "הבקשה נסגרה"), an active status reopens it;
noans / cold don't change what the customer sees. The leads CSV export prefixes values starting with = + - @ with ' (no Excel formulas).
firestore.rules (2026-10-25) adds `progress` and stops customers from setting team-only fields (status other than new/cold,
merge marks, test flag). THE OWNER MUST PUBLISH IT in Firebase console; until then stages cannot be saved and the audit flags it.
Audit "אזור אישי" tab: metrics + checks + a full end-to-end test with a temporary test customer (separate Firebase app, doc
flagged test:true and hidden from the leads center), deleted at the end.
