/**
 * Nutra Next — Google Sheets Auto-Storage Webhook (Apps Script)
 *
 * HOW TO SETUP (Takes 60 seconds, 100% Free):
 * 1. Create a new Google Sheet (e.g. "Nutra Next Submissions").
 * 2. Open menu: Extensions -> Apps Script.
 * 3. Delete existing code and paste this entire script, then click Save.
 * 4. Click Deploy -> New deployment -> Type: "Web app".
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 5. Click Deploy, authorize, and copy the "Web app URL" (ends with /exec).
 * 6. Paste that URL inside js/main.js -> FORM_CONFIG.googleSheetUrl
 */

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var data = JSON.parse(raw);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var timestamp = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd-MMM-yyyy hh:mm:ss a');

    if (data.form_type === 'Newsletter Subscription') {
      var subSheet = getOrCreateSheet(ss, 'Newsletter Subscribers', [
        'Timestamp (IST)',
        'Email Address',
        'Source Page'
      ]);
      subSheet.appendRow([
        timestamp,
        data.email || '',
        data.source_page || '/'
      ]);
    } else {
      var msgSheet = getOrCreateSheet(ss, 'Contact Messages', [
        'Timestamp (IST)',
        'Name',
        'Email Address',
        'Subject',
        'Message',
        'Source Page'
      ]);
      msgSheet.appendRow([
        timestamp,
        data.name || '',
        data.email || '',
        data.topic || data.subject || '',
        data.message || '',
        data.source_page || '/contact.html'
      ]);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ success: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}
