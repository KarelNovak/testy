// Výsledky testů: zápis do Google tabulky a čtení pro stránku Administrátor.
// Vlož do Google tabulky přes Rozšíření > Apps Script, ulož a nasaď jako webovou aplikaci.

const SHEET_NAME = 'Výsledky';
const HEADERS = ['Zapsáno', 'Dítě', 'Předmět', 'Test', 'Začátek', 'Konec', 'Doba (s)', 'Body', 'Celkem', 'Procenta', 'Chybné otázky'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Web s testy posílá výsledek každého dokončeného testu sem.
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const d = JSON.parse(e.postData.contents);
    const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
    sheet_().appendRow([
      new Date(),
      clip(d.child, 40),
      clip(d.subject, 60),
      clip(d.test, 120),
      d.start ? new Date(d.start) : '',
      d.end ? new Date(d.end) : '',
      Number(d.durationSec) || 0,
      Number(d.score) || 0,
      Number(d.total) || 0,
      d.total ? Math.round((Number(d.score) / Number(d.total)) * 100) : 0,
      clip(d.wrong, 2000)
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Stránka Administrátor čte výsledky jen se správným PINem (?key=...).
function doGet(e) {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  if (!key || !e.parameter || e.parameter.key !== key) return json_({ ok: false, error: 'Špatný PIN' });
  const values = sheet_().getDataRange().getValues();
  const head = values.shift();
  const rows = values.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] instanceof Date ? r[i].toISOString() : r[i]])));
  return json_({ ok: true, rows });
}
