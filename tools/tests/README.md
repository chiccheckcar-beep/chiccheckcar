# CCC – LEAD CENTER tests (Firebase emulators — never touches the live database)

Needs Java + `npm i -g firebase-tools@13` + Playwright (Chromium).

    cd site && python3 -m http.server 8766 &          # serve the site
    cd tools/tests && firebase emulators:exec --only auth,firestore --project chiccheckcar-8003f "node lead-center.test.js"

Pages opened with `?emu=1` on localhost use the emulators (fb.js). The test covers: contact form -> lead #1 with all fields,
double click / resend = one lead, quick forms (services, about), package preselect, visitors / unapproved staff / no login
cannot read, rules refuse bad data and forged leads, owner sees leads, changes status + note, reload keeps it, live new-lead
toast, filters, staff cannot change status, owner deletes, archive, settings, mobile 390px.
