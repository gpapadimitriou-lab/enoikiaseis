// Βοηθητικά για τους ελέγχους: μικρός τοπικός διακομιστής, άνοιγμα της εφαρμογής, σύνδεση.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

async function launch() {
  const opts = { args: ['--no-sandbox'] };
  if (process.env.CHROME_PATH) opts.executablePath = process.env.CHROME_PATH;
  return chromium.launch(opts);
}

const SIZES = {
  'υπολογιστής': { viewport: { width: 1100, height: 900 } },
  'κινητό': { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};

// Ανοίγει την εφαρμογή με ψεύτικη βάση και συνδέεται. Επιστρέφει τη σελίδα και τα λάθη της.
async function openApp(browser, url, size) {
  const ctx = await browser.newContext({ ...SIZES[size], acceptDownloads: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/fonts.googleapis.com/**', r => r.abort());
  await page.route('**/fonts.gstatic.com/**', r => r.abort());
  await page.route('**/supabase.min.js', r => r.fulfill({ path: path.join(__dirname, 'mock-supabase.js'), contentType: 'application/javascript' }));
  await page.goto(url);
  await page.fill('#lEmail', 'dokimi@example.com');
  await page.fill('#lPass', '123456');
  await page.click('#lBtn');
  await page.waitForSelector('main:not([hidden])');
  return { page, errors, mobile: size === 'κινητό', close: () => ctx.close() };
}

const Y = new Date().getFullYear();
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dayShift = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

async function addCar(page, fields) {
  await page.evaluate(() => { location.hash = '#autokinita'; });
  await page.click('#addCar');
  for (const [id, v] of Object.entries(fields)) await page.fill('#' + id, v);
  await page.click('#fC button.pri');
}

async function newRental(app, { car = 0, start, end, rate, paid = false, customer, driver2 }) {
  const { page, mobile } = app;
  await page.click(mobile ? '#bNew2' : '#bNew');
  if (customer) { await page.click('#rNewCust'); await page.fill('#kName', customer); await page.click('#fK button.pri'); }
  await page.selectOption('#rCar', { index: car });
  await page.fill('#rS', start);
  await page.fill('#rE', end);
  if (rate) { await page.fill('#rRate', String(rate)); await page.dispatchEvent('#rRate', 'input'); }
  if (paid) await page.check('#rPays input[type=checkbox]');
  if (driver2) {
    await page.click('#d2Box summary');
    for (const [id, v] of Object.entries(driver2)) await page.fill('#' + id, v);
  }
  await page.click('#fR button.pri');
  if (await page.isVisible('#dR')) await page.click('#fR button.pri'); // επιβεβαίωση αν το αυτοκίνητο είναι ήδη νοικιασμένο
}

const rows = (page, kind) => page.evaluate(k => Object.values(window.__db).filter(r => r.kind === k).map(r => r.data), kind);

module.exports = { startServer, launch, openApp, addCar, newRental, rows, Y, iso, dayShift, SIZES };
