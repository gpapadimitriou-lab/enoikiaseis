// Αυτόματοι έλεγχοι της εφαρμογής ενοικιάσεων.
// Τρέχουν με: npm test   (την πρώτη φορά: npm install και npx playwright install chromium)
const test = require('node:test');
const assert = require('node:assert/strict');
const { startServer, launch, openApp, addCar, newRental, rows, Y, dayShift } = require('./helpers');

let server, browser;
const pdfPages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
test.before(async () => { server = await startServer(); browser = await launch(); });
test.after(async () => { await browser?.close(); server?.srv.close(); });

for (const size of ['υπολογιστής', 'κινητό']) {
  test.describe(size, () => {

    test('σύνδεση: φαίνεται η εφαρμογή και δεν υπάρχει δημιουργία λογαριασμού', async () => {
      const app = await openApp(browser, server.url, size);
      assert.equal(await app.page.isHidden('#lMode'), true, 'το «Δημιουργία λογαριασμού» πρέπει να είναι κρυμμένο');
      assert.equal(await app.page.isVisible('#vCal'), true);
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('αυτοκίνητο: αποθηκεύονται στοιχεία και σταθερά έξοδα', async () => {
      const app = await openApp(browser, server.url, size);
      await addCar(app.page, { cPlate: 'ikx 1234', cModel: 'Toyota Yaris', cInsCost: '365', cTaxCost: '120', cInstCost: '200', cSince: `${Y}-01-01` });
      const [car] = await rows(app.page, 'cars');
      assert.equal(car.plate, 'IKX 1234', 'η πινακίδα γράφεται με κεφαλαία');
      assert.equal(car.insCost, 365); assert.equal(car.taxCost, 120); assert.equal(car.instCost, 200);
      await addCar(app.page, { cPlate: 'IKX 1234' });
      assert.match(await app.page.textContent('#cMsg'), /υπάρχει ήδη/, 'διπλή πινακίδα πρέπει να απορρίπτεται');
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('ενοικίαση: η τιμή ανά ημέρα βγάζει σωστό ποσό και αποθηκεύεται ο πρόσθετος οδηγός', async () => {
      const app = await openApp(browser, server.url, size);
      await addCar(app.page, { cPlate: 'IKX 1234' });
      await newRental(app, { start: `${Y}-03-01`, end: `${Y}-03-11`, rate: 40, paid: true, customer: 'Νίκος Παπάς',
        driver2: { d2Name: 'Μαρία Κ.', d2Lic: 'ΔΙΠ 99', d2LicExp: `${Y + 2}-01-01` } });
      const [r] = await rows(app.page, 'rentals');
      assert.equal(r.payments.length, 1);
      assert.equal(r.payments[0].amount, 400, '10 ημέρες χρέωσης επί 40 €');
      assert.equal(r.payments[0].paid, true);
      assert.equal(r.driver2.name, 'Μαρία Κ.');
      const [k] = await rows(app.page, 'customers');
      assert.equal(r.customerId, k.id);
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('ενοικίαση: προειδοποιεί όταν το δίπλωμα του πρόσθετου οδηγού λήγει μέσα στην ενοικίαση', async () => {
      const app = await openApp(browser, server.url, size);
      await addCar(app.page, { cPlate: 'IKX 1234' });
      await app.page.click(app.mobile ? '#bNew2' : '#bNew');
      await app.page.fill('#rS', `${Y}-03-01`); await app.page.fill('#rE', `${Y}-03-11`);
      await app.page.click('#d2Box summary');
      await app.page.fill('#d2LicExp', `${Y}-03-05`);
      assert.match(await app.page.textContent('#d2Msg'), /λήγει/);
      await app.close();
    });

    test('ενοικίαση: προειδοποιεί αν το αυτοκίνητο είναι ήδη νοικιασμένο', async () => {
      const app = await openApp(browser, server.url, size);
      await addCar(app.page, { cPlate: 'IKX 1234' });
      await newRental(app, { start: `${Y}-05-01`, end: `${Y}-05-10` });
      await app.page.click(app.mobile ? '#bNew2' : '#bNew');
      await app.page.fill('#rS', `${Y}-05-05`); await app.page.fill('#rE', `${Y}-05-07`);
      await app.page.click('#fR button.pri');
      assert.match(await app.page.textContent('#rMsg'), /ήδη νοικιασμένο/);
      await app.close();
    });

    test('παράδοση και αποχρέωση', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234' });
      await newRental(app, { start: dayShift(-2), end: dayShift(3), rate: 30, customer: 'Νίκος Παπάς' });
      await page.evaluate(() => { location.hash = '#autokinita'; });
      await page.evaluate(() => document.querySelector('#carDet [data-r]').click());
      await page.click('#rHandBtn');
      await page.fill('#hKm', '52000');
      await page.click('#fH button.pri');
      await page.click('#fH button.pri'); // δεύτερο πάτημα: συνέχεια χωρίς φωτογραφίες
      let [r] = await rows(page, 'rentals');
      assert.equal(r.handover.km, 52000);
      await page.evaluate(() => document.querySelector('#carDet [data-r]').click());
      await page.click('#rReturn');
      await page.fill('#xKm', '52400');
      await page.click('#fX button.pri');
      [r] = await rows(page, 'rentals');
      assert.ok(r.returned, 'η ενοικίαση πρέπει να έχει αποχρέωση');
      assert.equal(r.returned.km, 52400);
      assert.equal(r.returned.ok, true);
      assert.ok(r.payments.length >= 1, 'οι πληρωμές δεν πρέπει να χάνονται στην αποχρέωση');
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('κέρδη: μετράει έσοδα και σταθερά έξοδα', async () => {
      const app = await openApp(browser, server.url, size);
      await addCar(app.page, { cPlate: 'IKX 1234', cInsCost: '365', cSince: `${Y}-01-01` });
      await newRental(app, { start: `${Y}-01-01`, end: `${Y}-01-11`, rate: 50, paid: true });
      await app.page.evaluate(() => { location.hash = '#kerdi'; });
      const row = await app.page.locator('.pr').first().innerText();
      assert.match(row, /500,00/, 'έσοδα 10 ημέρες επί 50 €');
      const start = new Date(Y, 0, 1), now = new Date(), days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) / 864e5) + 1;
      const fixed = new Intl.NumberFormat('el-GR', { minimumFractionDigits: 2 }).format(days);
      assert.ok(row.includes('Σταθερά ' + fixed), `περίμενα «Σταθερά ${fixed}», βρήκα: ${row}`);
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('ημερολόγιο: όλος ο χρόνος και επιλογή μήνα', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234' });
      await page.evaluate(() => { location.hash = '#imerologio'; });
      await page.click('.cal .seg [data-mode=year]');
      assert.equal(await page.locator('.ym').count(), 12);
      assert.equal(await page.textContent('#mname'), String(Y));
      await page.click('[data-ym="2"]');
      assert.match(await page.textContent('#mTitle'), new RegExp('Μάρτιος ' + Y));
      assert.equal(await page.isVisible('#mgrid'), true);
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('ποιος είχε το αυτοκίνητο', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234' });
      await newRental(app, { start: `${Y}-04-01`, end: `${Y}-04-10`, customer: 'Νίκος Παπάς', driver2: { d2Name: 'Μαρία Κ.' } });
      await page.evaluate(() => { location.hash = '#autokinita'; });
      await page.fill('#wDate', `${Y}-04-05`);
      const res = await page.textContent('#wRes');
      assert.match(res, /Νίκος Παπάς/);
      assert.match(res, /Μαρία Κ\./);
      await page.fill('#wDate', `${Y}-04-20`);
      assert.match(await page.textContent('#wRes'), /δεν ήταν νοικιασμένο/);
      await app.close();
    });

    test('ενοικιαστήριο: στοιχεία, αποθήκευση επιχείρησης και εκτύπωση σε μία σελίδα Α4', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234', cModel: 'Toyota Yaris' });
      await newRental(app, { start: `${Y}-03-01`, end: `${Y}-03-11`, rate: 40, customer: 'Νίκος Παπάς',
        driver2: { d2Name: 'Μαρία Κ.', d2Lic: 'ΔΙΠ 99' } });
      await page.evaluate(() => { location.hash = '#autokinita'; });
      await page.evaluate(() => document.querySelector('#carDet [data-r]').click());
      await page.click('#rDoc');
      await page.fill('#tName', 'Δοκιμαστική Επιχείρηση');
      await page.fill('#tAfm', '123456789');
      await page.waitForTimeout(400);
      const doc = page.frameLocator('#tPrev');
      const text = await doc.locator('body').innerText();
      for (const s of ['Δοκιμαστική Επιχείρηση', 'Νίκος Παπάς', 'IKX 1234', 'Toyota Yaris', 'Μαρία Κ.', 'ΣΗΜΕΙΩΣΗ ΖΗΜΙΩΝ', 'Ο πρόσθετος οδηγός'])
        assert.ok(text.includes(s), 'λείπει από το ενοικιαστήριο: ' + s);
      assert.equal(await doc.locator('svg').count(), 2, 'δύο σχέδια αυτοκινήτου');
      // εκτύπωση: ελέγχουμε τι βγαίνει στο χαρτί
      await page.evaluate(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
      await page.click('#tPrint');
      assert.equal(await page.evaluate(() => window.__prints), 1);
      const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true });
      const pages = pdfPages(pdf);
      assert.equal(pages, 1, 'το ενοικιαστήριο πρέπει να χωράει σε μία σελίδα Α4');
      await page.click('#dT [data-close]');
      const biz = (await rows(page, 'settings')).find(x => x.id === 'biz');
      assert.equal(biz.name, 'Δοκιμαστική Επιχείρηση', 'τα στοιχεία της επιχείρησης πρέπει να αποθηκεύονται');
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('ενοικιαστήριο: μηνιαία ενοικίαση με 12 δόσεις χωράει πάλι σε μία σελίδα', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234' });
      await page.click(app.mobile ? '#bNew2' : '#bNew');
      await page.click('#rNewCust'); await page.fill('#kName', 'Μακροχρόνιος Πελάτης'); await page.fill('#kPhone', '6900000000');
      await page.fill('#kId', 'ΑΒ 123456'); await page.fill('#kAddr', 'Εγνατίας 100, Θεσσαλονίκη'); await page.click('#fK button.pri');
      await page.fill('#rS', `${Y}-01-01`); await page.fill('#rE', `${Y}-12-31`);
      await page.fill('#rPays input[type=number]', '450');
      await page.click('#monthly');
      await page.click('#d2Box summary'); await page.fill('#d2Name', 'Δεύτερος Οδηγός'); await page.fill('#d2Phone', '6911111111');
      await page.click('#fR button.pri');
      const [r] = await rows(page, 'rentals');
      assert.equal(r.payments.length, 12, '12 μηνιαίες δόσεις');
      await page.evaluate(() => { location.hash = '#autokinita'; });
      await page.evaluate(() => document.querySelector('#carDet [data-r]').click());
      await page.click('#rDoc');
      await page.fill('#tName', 'Δοκιμαστική Επιχείρηση'); await page.fill('#tAddr', 'Τσιμισκή 1, Θεσσαλονίκη'); await page.fill('#tPhone', '2310000000');
      await page.evaluate(() => { window.print = () => {}; });
      await page.click('#tPrint');
      assert.equal(pdfPages(await page.pdf({ format: 'A4', preferCSSPageSize: true })), 1, 'με 12 δόσεις πρέπει να χωράει σε μία σελίδα');
      const zoom = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById('printArea')).zoom));
      assert.ok(zoom >= 0.85, 'το ενοικιαστήριο μίκρυνε υπερβολικά: ' + zoom);
      assert.deepEqual(app.errors, []);
      await app.close();
    });

    test('αντίγραφο σε Excel: κατεβαίνει σωστό αρχείο με όλα τα φύλλα', async () => {
      const app = await openApp(browser, server.url, size);
      const { page } = app;
      await addCar(page, { cPlate: 'IKX 1234' });
      await newRental(app, { start: `${Y}-03-01`, end: `${Y}-03-11`, rate: 40, paid: true, customer: 'Νίκος Παπάς' });
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#bXls')]);
      assert.match(dl.suggestedFilename(), /^Enoikiaseis_\d{4}-\d{2}-\d{2}\.xlsx$/);
      const buf = require('node:fs').readFileSync(await dl.path());
      assert.equal(buf.readUInt32LE(0), 0x04034b50, 'πρέπει να είναι αρχείο zip (xlsx)');
      const s = buf.toString('utf8');
      for (const name of ['Αυτοκίνητα', 'Ενοικιάσεις', 'Πληρωμές', 'Πελάτες', 'Ιστορικό']) assert.ok(s.includes(`name="${name}"`), 'λείπει το φύλλο ' + name);
      assert.ok(s.includes('Νίκος Παπάς'));
      assert.deepEqual(app.errors, []);
      await app.close();
    });
  });
}
