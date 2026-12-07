// Paste into Extensions → Apps Script on your RSVP Google Sheet, then deploy as a web app.
const RSVP_SHEET = 'RSVPs';
const LOG_SHEET = 'Log';
const MAX_SUBMISSIONS = 500;
const HEADERS = ['Updated', 'Key', 'Invite link name', 'Name', 'Attending', 'Adults', 'Kids', 'Kid names', 'Phone', 'Email', 'Notes'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const p = e.parameter;
    const name = clean(p.name);
    if (!name) return json({ ok: false, error: 'Name is required' });
    if (p.attending !== 'yes' && p.attending !== 'no') return json({ ok: false, error: 'Attending must be yes or no' });

    const log = getSheet(LOG_SHEET);
    if (log.getLastRow() > MAX_SUBMISSIONS) return json({ ok: false, error: 'RSVP limit reached' });

    const invite = clean(p.invite);
    // One row per invite link (or per name on the shared link), so a guest who
    // changes their RSVP updates their row; the prefix keeps Sheets from reading
    // the key as a number, date or formula.
    const key = 'k:' + String(p.invite || p.name).trim().toLowerCase().slice(0, 500);
    const row = [
      new Date(), key, invite, name,
      p.attending === 'yes' ? 'Yes' : 'No',
      toCount(p.adults), toCount(p.kids),
      clean(p.kidNames), clean(p.phone), clean(p.email), clean(p.notes),
    ];

    log.appendRow(row);

    const sheet = getSheet(RSVP_SHEET);
    const rowCount = Math.max(sheet.getLastRow() - 1, 1);
    const keys = sheet.getRange(2, 2, rowCount, 1).getValues().map((r) => String(r[0]));
    const existing = keys.indexOf(key);
    if (existing >= 0) {
      sheet.getRange(existing + 2, 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ ok: false, error: String((err && err.message) || err) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function getSheet(sheetName) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(sheetName);
  if (!sheet) {
    sheet = book.insertSheet(sheetName);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.getRange('B:B').setNumberFormat('@');
  }
  return sheet;
}

// Stops a guest's text from being read as a spreadsheet formula.
function clean(value) {
  const s = String(value || '').trim().slice(0, 500);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function toCount(value) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 20) : 0;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
