# FitCheck

Chrome extension that compares a job posting with your resume, so you can decide whether to apply before spending time on it.

## Why
Job seekers lose hours on postings that do not fit. FitCheck screens a job in one click, shows the gaps honestly and tracks what happens next.

## Who it is for
Job seekers, mainly in IT infrastructure and cloud. Other fields need their skills added under "Extra skills" or in `engine.js`.

## How it works
1. Reads the job text from the open page.
2. Finds skills from a built-in list and checks your resume for evidence of each.
3. Scores it and gives a verdict: Apply, Stretch, Verify or Skip.
4. Saves jobs to a tracker with follow-ups, interview rates, a learning plan and Excel (CSV) export.

The score is a keyword estimate. It is not an employer's ATS score or your chance of an interview.

## Install
1. Download this repository (Code > Download ZIP) and unzip it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click Load unpacked and pick the folder that contains `manifest.json`.
4. Click the icon, choose Add resume (PDF, DOCX or TXT).

Needs Chrome 116 or later.

## Where it works
| Page | Status |
|---|---|
| LinkedIn, Naukri, Indeed | Tried by the author (earlier versions) |
| Glassdoor, company career pages, other portals | Expected to work, not tested. Select the job text first if the result looks wrong |
| Chrome system pages, Chrome Web Store | Does not work |
| Job descriptions as images or PDFs, mobile Chrome | Does not work |
| Non-English postings | Not supported |

## Privacy
Resume and jobs stay in this browser. Nothing is sent to a server. The side panel asks for permission to read web pages, only if you use it. Backups contain your tracker and settings, not your resume. Never commit your resume or backups.

## Third-party code
PDF.js (Apache-2.0) and Mammoth (BSD-2-Clause), in `lib/`.
