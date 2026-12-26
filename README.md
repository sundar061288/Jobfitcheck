# <img src="icons/48.png" width="32" alt=""> JobFitCheck

Chrome extension that compares a job posting with your resume, so you can decide whether to apply before spending time on it. All screenshots use made-up data.

## 1. Analyse a job
Open a job posting and click the JobFitCheck icon.

<img src="docs/popup.png" width="400" alt="Popup with score, verdict, reasons and key fields">

| Part | What it tells you |
|---|---|
| Score ring | How much of the job's skill list your resume covers |
| Verdict | **Apply**: no blocker found. **Stretch**: skill gaps. **Verify**: ask the recruiter first. **Skip**: breaks one of your rules |
| Key fields | Experience, work policy, visa, location, competition, shift, on-call, travel, salary |
| Must have / Preferred | Each skill, with the resume line that proves it. ★ marks a core skill |
| Save job | Adds the job to your tracker |
| Check tailored resume | Compares a job-specific resume with your main one |
| Open side panel | Keeps the analysis beside the page |

**Improve the result:** open **Show what I read** to fix the captured text. In a skill, ignore a wrong match or save a true example. Add missed skills below the list. Saved examples never raise the score until they are in your resume.

**Interview prep:** in the tracker, open **Interview prep** under a saved job.

## 2. Track your applications
<img src="docs/tracker.png" width="900" alt="Tracker with summary cards, job table, interview results and learning plan">

Change **Status** as you progress. You get follow-up reminders after 7 days, interview rates by score, portal and resume, a learning plan from your gaps, CSV export and backup.

## 3. Set your rules
<img src="docs/settings.png" width="560" alt="Settings for resume, places, minimum score, salary and night shifts">

## Tailored CV and autofill
**Generate tailored CV** reorders your own resume bullets for the job, adds a key skills line from matched skills, and downloads a one-column Word file. It does not rewrite or invent. **Autofill this form** fills empty name and contact fields. You attach the CV and submit yourself. Both are free and run on your device.

## Optional AI tailoring
Under **Resume and rules**, choose Gemini, OpenAI, Anthropic or an OpenAI-compatible server (such as Ollama), then **Load models**. This sends the job text and your resume bullets and summary to that provider. Free tiers may use your data for training and human review. For Ollama, set `OLLAMA_ORIGINS=chrome-extension://*`.

## Practice coach
Mock interview, technical interview, salary negotiation and value pitch, based on the open job and your resume. Needs an AI provider. The job text, your resume (email, phone, LinkedIn link and first line removed), saved examples and your answers are sent to that provider. Sessions are not saved.

## Install
1. **Code > Download ZIP**, then unzip.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. **Load unpacked** and pick the folder with `manifest.json`.
4. Click the icon and choose **Add resume** (PDF, DOCX or TXT). Needs Chrome 116 or later.

## Who it is for
Mainly IT infrastructure and cloud job seekers. Others can add skills under **Extra skills** or in `engine.js`.

## How it works
It reads the page text, finds skills from a built-in list, looks for evidence of each in your resume, weighs core requirements more, then applies your rules. It matches words, not meaning. The score is not an employer's ATS score or your chance of an interview.

## Where it works
| Page | Status |
|---|---|
| LinkedIn, Naukri, Indeed | Tried by the author (earlier versions) |
| Other portals and career pages | Expected to work, not tested. Select the job text first if the result looks wrong |
| Chrome system pages, Web Store, image or PDF job posts, mobile Chrome | Does not work |
| Non-English postings | Not supported |

## Privacy
Resume and jobs stay in your browser. Nothing is sent to a server unless you use AI tailoring. Your API key is stored unencrypted in the browser. The side panel asks to read web pages only if you use it. Never commit your resume or backups.

## Third-party code
PDF.js (Apache-2.0) and Mammoth (BSD-2-Clause), in `lib/`.
