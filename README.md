# JobFitCheck

Chrome extension for job-fit analysis, evidence-based resume tailoring and interview practice. The analyzer is a local rules/keyword engine; AI features are optional and use the provider/model configured by the user.

## Current capabilities

### 1. JobFitCheck Analyzer
Open a job posting and click the extension icon. It captures the job description, checks it against the stored resume, scores detected skills, highlights evidence and surfaces job conditions such as experience, location, shift, on-call, travel, visa and salary.

The score is a heuristic over the skills in the built-in dictionary, **not** an employer ATS score, an interview probability or a complete semantic assessment of the job. It can miss skills that are not in the dictionary and can misread ambiguous wording. Use **Show what I read** to inspect and correct the captured job text.

### 2. Tailored CV
Use **Generate tailored CV** from a job analysis. The editor supports PDF, DOCX and TXT resume text. DOCX retains more of its original paragraph/list structure; PDF and TXT are reconstructed from extracted text, so review headings and formatting before downloading. Scanned/image-only PDFs are not supported without OCR.

The local first pass reorders existing bullets and highlights detected relevant skills. **Tailor with AI** can rewrite selected resume bullets for clarity and relevance. It is intentionally limited to supplied resume evidence; the extension checks edited blocks for new numbers, unsupported detected skills and stronger ownership claims. Those checks reduce risk but do not guarantee factual accuracy. Review every line before downloading.

### 3. Interview and career coach
The practice coach supports:

- **Mock interview:** behavioural and competency questions tied to the role.
- **HR / recruiter screening:** motivation, availability, notice period, work model, compensation expectations and recruiter questions.
- **Technical interview:** scenario-based technical depth and troubleshooting.
- **20-question bank:** generate a role-specific set with 6 Easy, 8 Medium and 6 Hard questions, using detected requirements and project/work evidence where available. The set is checked before it is saved.
- **Salary negotiation:** role-play compensation discovery, target and walk-away planning, anchoring, recruiter pushback and closing. It does not invent market salary benchmarks.
- **Value pitch:** practise a 60-second evidence-based pitch.

AI ratings are coaching estimates, not formal assessments of ability. Sessions are not persisted as transcripts. Generated question banks are saved per job. Speech recognition depends on Chrome's speech service; microphone audio may be processed by Google.

### 4. Job tracker
Save jobs, update application status, compare master and tailored resume skill coverage, review follow-up reminders, inspect learning priorities, export CSV and create/restore a JSON backup.

## AI provider setup
Under **Resume and rules**, select Gemini, OpenAI, Anthropic or an OpenAI-compatible service (for example, a local Ollama server), enter the provider key/base URL, then use **Load models** and select a model. The extension discovers model IDs from the provider when available. `gemini-3.8-flash` is a valid Gemini Developer API model ID; use the live model list rather than relying on a hard-coded name.

For the active AI flow, resume tailoring, question generation and coach conversations use the shared `ai.js` provider adapter. The older `tailor.html` / `tailor.js` page is a legacy standalone Anthropic-only implementation and is not the page opened by the main **Generate tailored CV** button.

## Privacy and security
- Resume, profile, saved jobs and API configuration are stored in Chrome extension local storage. **The API key is not encrypted by this extension.** Treat it as accessible to someone or something that can inspect the extension's local storage or run code in the extension context.
- AI features send the job description and relevant resume text/answers to the provider selected by the user. The coach removes obvious email, phone and LinkedIn patterns before sending the resume context; this does not anonymise all personal or employer information.
- Review the selected provider's current data-use, retention and billing terms before sending personal data. The extension does not control the provider's handling after submission.
- Do not publish a ZIP containing credentials, resumes, backups or personal information. This distribution archive excludes the local `.git` history.
- For a shared/public product, do not distribute one developer API key in the extension. Put provider calls behind an authenticated backend with per-user authorization, usage limits and secret storage. A client-side key is not a safe shared secret. See Google's guidance on server-side API-key handling: https://ai.google.dev/gemini-api/docs/aistudio-build-mode

## Popup tabs
**Match** (score and verdict), **Glance** (key facts and captured text), **Skills** (grouped tech stack and evidence) and **Tools** (cover letter, coach, similar-job and company searches). Searches open in a new tab; nothing is scraped. The AI cover letter sends the job, your resume and saved examples to your provider.

## Project vault
Record each project once: role, environment, scale, your actions and results. Only confirmed projects go to the coach and cover letter (and so to your AI provider), and can be added to a tailored CV. Editing a project removes its confirmation. They do not change the job score. Drafting from your resume needs an AI provider.

## Home, history and review
The home page links to every screen. **Skills** lets you move a requirement between must-have and preferred. AI-rewritten CV lines show the original (double-click to restore). Rated interview answers are saved and weak ones repeat first. Autofill can fill repeated work and education blocks; dropdown month and year fields and full dates are left for you. Backups now include your autofill details, so keep them private.

## Install
1. Extract the ZIP.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`.
4. Click the icon and add a resume under **Resume and rules**.
5. Configure an AI provider only for AI features. Job-fit analysis and the local first-pass CV ordering do not require an AI key.

Chrome 116 or later is required by the manifest. Job-page access is requested when needed. The extension does not submit applications or automatically submit autofilled forms.

## Where it works and known limits
| Page / file | Notes |
|---|---|
| LinkedIn, Naukri, Indeed | Previously tried by the author; page structure may change. |
| Other job portals | Best-effort page text extraction; inspect the captured text. |
| PDF, DOCX, TXT resumes | Text extraction; scanned PDFs without text are not supported. |
| Non-English job descriptions | Not specifically supported or validated. |
| Browser/system pages and mobile Chrome | Not supported. |

## Third-party code
PDF.js (Apache-2.0) and Mammoth (BSD-2-Clause) are included under `lib/`.
