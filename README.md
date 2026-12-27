# Digital Logic Lab

Learn Digital System Design and Verilog, from half adder to Hamming code: 48 topics with lessons, live circuits, RTL code explained line by line, revision, interview questions, previous-year exam questions (exams.js) and a Verilog playground. Students can log in to keep their progress, history and study time.

Plain HTML, CSS and JavaScript. No build step. User data is stored in a Google Sheet that belongs to you.

## Part 1: Database (Google Sheet), about 5 minutes

1. Open https://sheets.new and name the sheet "Digital Logic Lab data".
2. Extensions > Apps Script. Delete what is there, paste all of `backend/Code.gs`, save.
3. Choose `setup` in the function list and press Run. Google asks for permission. As it is your own script, Google shows "Google hasn't verified this app": choose Advanced, then "Go to ... (unsafe)", then Allow. It needs access to this sheet and to send the login emails.
4. Deploy > New deployment > type "Web app". Execute as: **Me**. Who has access: **Anyone**. Press Deploy and copy the link that ends with `/exec`.
5. Paste the link into `config.js`: `API: 'https://script.google.com/macros/s/.../exec'`

After changing Code.gs later: Deploy > Manage deployments > Edit > Version: New version. The link stays the same.

## Part 2: Put it online

**GitHub Pages:** create a public repository, upload everything in this folder, then Settings > Pages > Branch: main, folder: / (root).

**Vercel:** import the same repository, Framework preset: Other, no build command. Deploy.

After changing any .js file, raise the number in `?v=10` in `index.html` (all of them), so visitors do not get an old copy.

## Your data

| Tab | What is in it |
|---|---|
| Users | name, email, joined, last active, topics done, minutes on the website |
| Progress | each topic: done or not, date, question marks, last opened |
| Study | each day: time on the website (the "session" columns belonged to an old timer and stay as they are) |

For Excel: File > Download > Microsoft Excel (.xlsx). A hidden tab "Sessions" keeps logins alive, please leave it.

Do not share this sheet publicly. It contains the names and emails of your users.

## Limits

- A normal Gmail account can send about 100 emails a day, so about 100 logins a day. A login lasts 60 days on a device. For a whole batch, let people sign up over several days.
- Google Sheets is fine for a few hundred users. For thousands, move to a real database.

## PDF pages

The folder `pg` holds scanned handwritten notes. Publish them only if the person who wrote them agrees. To leave them out, set `SHOW_PDF: false` in `config.js` and delete the folder `pg`.
- "online now" counts the browsers that have the website open. It uses a random number, updates once a minute, and is not saved in the sheet.

## Verilog playground

`playground.js` compiles and runs Verilog in the visitor's browser. No server is used and the code is not saved in the sheet. The folder `sim` holds:

- Icarus Verilog 12 compiled to WebAssembly, from the npm package `iverilog-wasm` 12.0.0-rc.1 (GPL-2.0-or-later, see `sim/COPYING.txt` and `sim/NOTICE.txt`)
- `editor.js`, a bundle of the CodeMirror 6 code editor (MIT)
