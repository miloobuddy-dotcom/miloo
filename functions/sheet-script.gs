// Miloo AI: paste this into the Google Sheet (Extensions > Apps Script), then Deploy > New deployment > Web app:
//   Execute as: Me      Who has access: Anyone
// Copy the Web app URL (ends /exec) into SHEET_WEBHOOK_URL. Set SECRET below to the same value as SHEET_SECRET in functions/.env.
const SECRET = 'PASTE_THE_VALUE_OF_SHEET_SECRET_HERE';

// Tab name -> header row. The tabs are created on the first row if they do not exist.
const TABS = {
  Waitlist: ['Time (UTC)', 'Name', 'Email', 'Language'],
  Support: ['Time (UTC)', 'Type', 'App version', 'Contact', 'Message'],
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    if (!SECRET || body.secret !== SECRET) return out({ ok: false, error: 'forbidden' });
    const headers = TABS[body.tab];
    if (!headers || !Array.isArray(body.row)) return out({ ok: false, error: 'bad request' });
    lock.waitLock(10000);
    const book = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = book.getSheetByName(body.tab);
    if (!sheet) sheet = book.insertSheet(body.tab);
    // Header row: written once, when the tab is new or empty.
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(headers);
      sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#ffe9dd');
      sheet.setFrozenRows(1);
    }
    // A value that starts with = + - @ would run as a formula in Sheets. A leading apostrophe keeps it as plain text.
    sheet.appendRow(body.row.slice(0, headers.length).map((v) => /^[=+\-@]/.test(String(v)) ? "'" + v : String(v)));
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
