Every Google Apps Script execution is stopped after **6 minutes**. If your script loops over a few thousand rows and calls an API or does lookups for each one, it dies halfway with `Exceeded maximum execution time`, and you don't know which rows were done.

The fix is to make the job **resumable**: process rows in batches, save the position after each batch, stop before the limit, and let a time trigger start the next run.

## The limits that actually matter

| Quota | Consumer (gmail.com) | Google Workspace |
|---|---|---|
| Script runtime per execution | 6 min | 6 min |
| Triggers total runtime per day | 90 min | 6 hr |
| URL Fetch calls per day | 20,000 | 100,000 |
| CacheService max lifetime | 6 hours | 6 hours |

Source: [Quotas for Google Services](https://developers.google.com/apps-script/guides/services/quotas) (checked December 2026; Google can change these).

Two things people often mix up:

- The 6-minute limit is **per execution**, and it is the same on Workspace.
- The 90-minute number is the **daily total of trigger-run time** on a consumer account. A resumable job spreads work across many short runs, but it does not raise that daily ceiling.

## How the script works

1. **Batch reads and writes.** One `getValues()` and one `setValues()` per 200 rows instead of one call per cell. This alone often fixes the timeout.
2. **Save the position after every batch** in Script Properties, so a killed run loses at most one batch.
3. **Stop at 4.5 minutes** and create a one-off time trigger that runs again about a minute later.
4. **Clean up.** Old job triggers are deleted every run, and the saved position is removed when the sheet is finished.
5. **Lock.** A script lock keeps two runs from writing the same rows.

## The script

Put your rows in a sheet named `Input` (header in row 1, ID in column A, value in column B). Paste this into **Extensions → Apps Script**, replace `processRow_` with your real work, and run `startJob` once.

```javascript
/**
 * Resumable batch job for Google Apps Script.
 * Processes a long sheet in chunks, saves its position, and schedules
 * itself to continue before the 6-minute execution limit is hit.
 */
const JOB = {
  SHEET: 'Input',            // rows to process, header in row 1
  OUT_COL: 3,                // column to write results into (C)
  BATCH: 200,                // rows read/written per round trip
  SAFE_MS: 4.5 * 60 * 1000,  // stop well before the 6-minute limit
  KEY: 'job_next_row',
  HANDLER: 'runJob',
};

function startJob() {
  PropertiesService.getScriptProperties().setProperty(JOB.KEY, '2');
  deleteJobTriggers_();
  runJob();
}

function runJob() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;            // another run is still going
  const started = Date.now();
  try {
    const props = PropertiesService.getScriptProperties();
    const sheet = SpreadsheetApp.getActive().getSheetByName(JOB.SHEET);
    const lastRow = sheet.getLastRow();
    let row = Number(props.getProperty(JOB.KEY) || 2);

    while (row <= lastRow) {
      if (Date.now() - started > JOB.SAFE_MS) break;
      const n = Math.min(JOB.BATCH, lastRow - row + 1);
      const input = sheet.getRange(row, 1, n, 2).getValues();
      const output = input.map(([id, value]) => [processRow_(id, value)]);
      sheet.getRange(row, JOB.OUT_COL, n, 1).setValues(output);
      row += n;
      props.setProperty(JOB.KEY, String(row));   // save after every batch
    }

    deleteJobTriggers_();
    if (row <= lastRow) {
      ScriptApp.newTrigger(JOB.HANDLER).timeBased().after(60 * 1000).create();
    } else {
      props.deleteProperty(JOB.KEY);
    }
  } finally {
    lock.releaseLock();
  }
}

/** Replace with your real work (API call, lookup, cleanup...). */
function processRow_(id, value) {
  const cache = CacheService.getScriptCache();
  const key = 'r_' + id;
  const hit = cache.get(key);
  if (hit !== null) return hit;
  const result = String(value).trim().toUpperCase();
  cache.put(key, result, 21600);                // 6 hours is the maximum
  return result;
}

function deleteJobTriggers_() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === JOB.HANDLER)
    .forEach(t => ScriptApp.deleteTrigger(t));
}
```

## How I tested it

I ran it against fake versions of the Sheets, Properties, Lock, Cache and Trigger services in Node.js, with 1,234 rows and a short time budget. It finished in 2 runs with 7 batch reads, every row processed, no saved position left behind and no triggers left behind. That checks the resume logic, not Google's real timing, so try it on a copy of your sheet first.

## Common mistakes

- **Calling `getValue()` inside the loop.** Each call is a round trip. Read the whole batch once.
- **Never deleting triggers.** After a few days of reruns you hit the per-user trigger limit.
- **Saving the position only at the end.** If the run is killed, the next one starts from the top and processes rows twice.
- **`UrlFetchApp` per row with no cache.** You burn the 20,000/day fetch quota quickly. Cache results (6 hours max) or batch requests with `UrlFetchApp.fetchAll`.

---

If you'd rather have someone wire this into your own sheet, I do Google Sheets and Excel automation work [on Fiverr](https://www.fiverr.com/yeogreenji/automate-your-excel-or-google-sheets-tasks-with-formulas-and-apps-script).

*This post was written with AI assistance and checked against Google's documentation.*
