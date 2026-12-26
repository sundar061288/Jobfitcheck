# JobFitCheck v1.5.0 — code audit and improvement report

**Review scope:** The supplied ZIP was inspected at source level, including the Manifest V3 configuration, AI provider adapter, job-fit engine, settings/popup flow, resume reader and editor, interview coach, question bank, job tracker and documentation.

**Important validation boundary:** JavaScript syntax, manifest JSON, selected helper functions and local unit tests were run in this environment. The extension was not loaded into a live Chrome profile, and no live Gemini request was made because no API key was provided. Portal-specific DOM extraction and provider-specific runtime behaviour still need the manual Chrome smoke tests in `docs/SMOKE_TESTS.md`.

## Executive assessment

JobFitCheck has a useful first product loop:

1. Read a job description.
2. Compare requirements against a candidate resume.
3. Decide whether the job is worth applying to.
4. Tailor the resume.
5. Practise interviews and negotiation.
6. Track applications and learning gaps.

The main weakness was not the selected Gemini model. The active application had gaps in resume-format handling, AI response parsing, question generation, and per-tab job context. These are the kinds of reliability issues that make an AI feature feel intermittent even when the provider itself is responding.

The supplied configuration's `gemini-3.8-flash` model ID is valid. The Google Gemini API getting-started guide currently uses this exact model ID in a REST example.

## Confirmed findings and changes made

| Priority | Finding in supplied code | Why it matters | Change in v1.5.0 |
|---|---|---|---|
| High | The advanced CV editor depended on `resumeHtml`, which was generated only for DOCX uploads, while setup accepted PDF and TXT too. | PDF/TXT could be scored by the analyzer but fail to populate the advanced tailoring editor. | Added a safe plain-text-to-resume representation and a PDF/DOCX/TXT loader in the CV editor. DOCX preserves more list/paragraph structure; PDF/TXT need formatting review. |
| High | AI response parsing assumed Gemini always returned `candidates[0].content.parts`. | Empty, blocked, truncated or unexpected responses could become generic runtime failures. | Hardened the shared provider adapter; added explicit timeout, error, empty-response, safety-block and output-limit handling. |
| High | CV tailoring only selected list items or paragraphs longer than 120 characters. | Many useful resume achievements are shorter than 120 characters and were never sent for tailoring. | Every list bullet is now eligible; paragraphs use a lower length threshold, with a request-size cap. |
| High | CV and question generation extracted JSON with a greedy regular expression or direct `JSON.parse`. | Markdown fences, surrounding text and nested braces could cause intermittent parse failures. | Added a reusable balanced JSON parser; enabled JSON response mode for Gemini and OpenAI where supported. |
| High | The generated question-bank callback clicked **Start** while that button was still disabled by the in-flight request. | The bank could be generated and saved without the interview session beginning. | The coach now starts the question session directly after validating and saving the generated bank. |
| High | Generated questions were only loosely checked. | A short, duplicated or incorrectly distributed list could be accepted as a 20-question set. | The coach now requires exactly 20 valid questions, with 6 Easy, 8 Medium and 6 Hard, and rejects excessive duplicates. |
| Medium | Project and work-experience evidence was passed as undifferentiated resume text. | The model had no explicit instruction to focus on documented project responsibilities and operational decisions. | Added a project/work-experience context extractor and a more specific question-generation rubric. It remains heading-dependent; see remaining gaps. |
| Medium | There was no dedicated HR/recruiter screening mode. | Behavioural interviews and recruiter-screening questions are related but not interchangeable. | Added an explicit HR / recruiter screening mode. |
| Medium | Salary mode mostly started by asking for target and walk-away figures. | Useful negotiation practice also needs offer context, currency/location, leverage, anchor, pushback and close. | Improved the salary coach flow to discover context, practise an anchor and role-play recruiter pushback. It deliberately does not fabricate market benchmarks. |
| Medium | `cvJob` was a single shared storage key. | Quickly launching the coach or CV editor from two jobs could overwrite the job context for another tab. | Added per-workspace job IDs and a recent-job map, while preserving the old key as a legacy fallback. |
| Medium | Remote work detection was narrow and missed common wording such as `Remote - India` and `Work from home`. | A remote job could be shown as `Not stated`, which could affect the user's job-location decision. | Expanded the work-policy recogniser and added tests for remote, hybrid and on-site wording. |
| Medium | Privacy documentation said data stayed local except for AI tailoring, although interview coaching also sends context to the selected provider. | Users need to understand every action that sends resume/job information externally. | Updated the privacy section to cover tailoring, question generation and coach conversations, including the limits of simple PII scrubbing. |

## Remaining gaps — important before calling this a complete career-intelligence product

### 1. Job-fit scoring is a keyword heuristic, not semantic job analysis

**Current state:** `engine.js` searches a built-in skill dictionary and matches terms against the job description and resume. It weights core, required and preferred skills, and produces a score from those detected items.

**Gap:** It does not consistently understand equivalent wording, responsibilities, architecture scope, years of depth, production ownership, team leadership, outcomes or the difference between exposure and hands-on expertise. Skills outside the dictionary may not affect the score.

**Why it matters:** A score can look precise while omitting an important requirement or over-crediting a keyword mention. The README now states this limitation clearly.

**Recommended next step:** Parse each JD into a structured requirement set first: skill, responsibility, seniority, years, scope, location/work model, shift/on-call, visa, salary, mandatory/preferred, and confidence. Then map each requirement to explicit resume/project evidence. Keep the final score explainable and show the evidence behind it.

### 2. Project experience needs a structured evidence vault

**Current state:** The coach now tries to extract labelled work/project sections and sends them separately to the model. The result still depends on how the resume headings and project details are written.

**Gap:** There is no verified project record with fields such as project name, business context, role, environment, technologies, scale, personal contribution, decisions, incidents, outcomes and metrics.

**Why it matters:** This same evidence powers resume bullets, project deep-dives, technical questions, HR stories and salary justification. Asking a model to infer everything from an unstructured resume makes results inconsistent.

**Recommended next step:** Build one candidate-owned Project & Experience Vault. Require the candidate to confirm every project and metric before other AI modules use it.

### 3. Resume factuality checks are safeguards, not a guarantee

**Current state:** The CV editor rejects some additions such as unsupported numbers, a missing detected skill or a stronger ownership verb.

**Gap:** A rule-based check cannot prove that every rewritten sentence preserves the original meaning. It can miss new claims expressed with verbs or wording outside its small check list, and it can reject a valid paraphrase.

**Why it matters:** An inaccurate resume can lead to difficult interview questions and damage credibility.

**Recommended next step:** Show original and rewritten bullets side by side; allow accept/reject per bullet; retain a source-evidence reference for every proposed claim; require candidate approval before export.

### 4. Salary negotiation is a role-play coach, not a compensation intelligence engine

**Current state:** The mode can practise target setting and recruiter pushback, but it does not currently retrieve or validate compensation data.

**Gap:** No verified salary source, country/currency normalisation, base-vs-variable comparison, equity/bonus/benefit breakdown, or offer-comparison worksheet exists.

**Why it matters:** A negotiation script can be useful, but a confident market range without current, comparable data can mislead the candidate.

**Recommended next step:** Keep role-play separate from market research. Build an offer calculator for total compensation and add salary benchmarks only from dated, attributable sources by role, country, level and company type.

### 5. API key and provider architecture needs a security decision

**Current state:** Provider keys are saved in `chrome.storage.local`. The README now explicitly states that the key is not encrypted by this extension. The browser calls the AI provider directly.

**Gap:** Local browser storage is not a secure shared-secret vault. A key in a browser extension can be inspected by someone with access to the profile or extension execution context. The direct-call design is acceptable only as a personal BYOK prototype with a restricted key and user-controlled billing.

**Why it matters:** Distributing one developer key in a public extension can expose it to every user and lead to unexpected usage or charges.

**Recommended next step:** For a public/multi-user release, use an authenticated backend that keeps provider keys server-side, authenticates users, rate-limits requests, enforces budgets and logs usage without storing raw resume text unnecessarily. Google documents server-side secret handling in AI Studio Build mode.

### 6. Resume extraction still has a scanned-PDF limitation

**Current state:** PDF.js extracts selectable text. It does not perform OCR in this extension.

**Gap:** Image-only/scanned PDF resumes may return little or no text. PDF/TXT resume formatting is reconstructed, not preserved exactly.

**Why it matters:** Poor extraction produces poor analysis and tailoring regardless of model quality.

**Recommended next step:** Show a preview and extraction-quality warning; add optional local OCR only after evaluating performance, privacy and package size.

### 7. Interview learning history is not yet a full learning system

**Current state:** A question bank can be saved by job URL; practice transcripts are not persisted.

**Gap:** There is no cross-session skill score history, repeat-question scheduler, weak-topic heatmap, or progress trend.

**Why it matters:** A mock interview is most valuable when it changes what the candidate practises next.

**Recommended next step:** Save user-approved question/answer/feedback summaries by skill, not raw audio or unnecessary personal data. Add a practice plan based on repeated weaknesses.

### 8. Legacy and duplicate implementation paths remain

**Current state:** The active CV route is `cv.html` / `cv.js` and uses `ai.js`. `tailor.html` / `tailor.js` is a separate legacy Anthropic-only builder with a different key/model setting. `fill.js` is a second autofill implementation; the active popup imports `autofill.js`.

**Why it matters:** Future fixes can accidentally be applied to the unused path, and the two builders have different provider and data-handling behaviour.

**Recommended next step:** Decide whether to retire the legacy pages/files or deliberately migrate them to the shared provider adapter. Do not maintain two independent AI configuration systems.

## Recommended product architecture

Use one evidence pipeline that feeds the four career features:

```text
Job page
   ↓
JD Parser → Structured Job Requirements
   ↓                    ↓
Candidate Profile ← Project & Experience Vault
   ↓                    ↓
Evidence Matcher → Gaps + Confidence + Source Evidence
   ↓
┌────────────────┬────────────────┬──────────────────┐
│ Tailored Resume│ Interview Coach│ Salary Negotiator│
└────────────────┴────────────────┴──────────────────┘
   ↓                    ↓
Candidate approval + learning history + job tracker
```

Every AI output should be traceable to either a confirmed candidate fact or a clearly labelled inference. Never silently turn an inferred responsibility into a resume claim.

## Suggested implementation order

| Phase | Work | Priority | Reason |
|---|---|---|---|
| 1 | Apply and validate v1.5.0 fixes in live Chrome with actual Gemini requests | Now | Confirm the code improvements against real browser/provider behaviour. |
| 2 | Candidate Project & Experience Vault | Highest next build | One verified evidence source improves resume, technical interviews, HR stories and salary justification together. |
| 3 | Structured JD parser and evidence matcher | High | Makes JobFitCheck more explainable and less dependent on dictionary keywords. |
| 4 | Interview rubric and progress tracking | High | Turns practice into measurable preparation rather than isolated Q&A. |
| 5 | Salary offer calculator and sourced compensation benchmarks | Medium | Adds evidence-backed negotiation intelligence after location/currency/level data is captured. |
| 6 | Backend/API gateway, quotas and user authentication | Required before public distribution | Protects provider credentials and controls cost/privacy at multi-user scale. |

## Validation performed

- All top-level JavaScript files passed `node --check`.
- `manifest.json` parsed successfully as Manifest V3, version 1.5.0.
- HTML ID references in `coach.js`, `cv.js` and `popup.js` were checked against their corresponding HTML pages; no referenced IDs were missing.
- 10 local Node tests passed: JSON parsing edge cases, analyzer skill detection, and remote/hybrid/on-site work-policy parsing.
- No live Chrome UI test, live Gemini API call, or job-portal test was performed in this environment. Use `docs/SMOKE_TESTS.md` before replacing your current extension folder.

## Final recommendation

Do not add more modules yet. The next highest-leverage build is the **Candidate Project & Experience Vault**. It becomes the verified source of truth for tailored resumes, project-specific technical interviews, HR discussions and salary negotiation. That is the path from a collection of AI buttons to one coherent career-intelligence product.
