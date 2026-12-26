# JobFitCheck v1.5.0 smoke-test checklist

Run these checks after loading the unpacked extension in Chrome. Use fictional candidate data for test runs.

## Setup and analysis
- [ ] Save one DOCX resume and confirm it is read and stored.
- [ ] Save one PDF resume with selectable text and one TXT resume; confirm both can be analysed.
- [ ] Open a job description with required and preferred technologies; verify the captured text, skill evidence, score and verdict.
- [ ] Open a job description that says `Remote - India`, `Work from home`, `Hybrid`, and `On-site` in separate tests; confirm the work-policy field.
- [ ] Confirm a scanned/image-only PDF displays the no-extractable-text warning rather than pretending it was read.

## AI adapter
- [ ] Load the Gemini model list and confirm the chosen model appears.
- [ ] Generate a plain-text response with Gemini.
- [ ] Generate JSON with Gemini and confirm it parses.
- [ ] Simulate an invalid key, rate limit, blocked response and empty response; confirm a readable error is shown and no blank resume/question set is saved.
- [ ] Confirm the extension never places the API key in a URL or page text.

## Resume tailoring
- [ ] Open **Generate tailored CV** with a DOCX resume and check headings/lists.
- [ ] Repeat with a PDF and TXT resume; verify extracted text is editable and download works.
- [ ] Use a resume with short bullets under 120 characters; confirm they are included in the AI tailoring request.
- [ ] Test a model response that adds a new number, missing skill or ownership verb; confirm that edit is rejected.
- [ ] Verify the downloaded DOCX opens in Word/LibreOffice and that the user-reviewed wording is preserved.

## Interview and salary coach
- [ ] Start Mock interview and Technical interview; confirm one question is asked at a time.
- [ ] Start HR / recruiter screening; confirm it does not assume current salary or notice period.
- [ ] Build a question bank; confirm exactly 20 questions with 6 Easy, 8 Medium and 6 Hard, and that the new bank starts immediately.
- [ ] Confirm project-specific questions only use project/work evidence that exists in the test resume.
- [ ] Run salary negotiation; confirm it asks for target/walk-away context and does not invent market compensation figures.
- [ ] Simulate a failed AI request and test Retry.

## Data and privacy
- [ ] Confirm practice transcripts are not saved after closing the coach tab.
- [ ] Confirm generated question banks are saved by job URL.
- [ ] Review Chrome local storage to understand that the API key is stored there without encryption.
- [ ] Confirm AI functions are not called when the user only runs local job-fit analysis.
