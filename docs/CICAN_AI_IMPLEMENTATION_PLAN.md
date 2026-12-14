# CICAN AI — Technical implementation plan

**Project:** CICAN ARRIVAL DUBLIN  
**Product:** CICAN AI — Ireland Law & Public Services Assistant  
**Founder:** CICAN GEORGE ALIN  
**Architecture decision:** Hybrid, retrieval-first  
**Initial scope:** Major areas of everyday Irish law and public services  
**Hosting target:** Existing GitHub Pages site  
**Cost target:** €0 recurring infrastructure cost for the first public release

## 1. Product promise

CICAN AI will help people understand Irish law, rights, obligations and public services in plain language. It will support natural-language questions and follow-up questions, but it must never pretend to be a solicitor, government department or decision-maker.

The product's defining feature is not a claim that it knows everything. It is **traceable answers**: each legal or administrative statement must be supported by a current, identified source or be clearly labelled as general orientation. When the evidence is missing, old, conflicting or unclear, CICAN AI must say so and direct the visitor to the responsible authority or qualified adviser.

The existing arrival guide remains the main experience. CICAN AI is an additional feature, not a replacement or redesign.

## 2. Architecture decision

### Phase-one architecture: static, evidence-first assistant

- Existing GitHub Pages hosting and plain HTML/CSS/JavaScript.
- A separate assistant interface and JavaScript module, added without changing the existing arrival questionnaire.
- A version-controlled knowledge catalogue in JSON.
- A retrieval engine that searches only reviewed records and returns their citations.
- Curated response templates for known topics; no fabricated answer when retrieval is weak.
- Conversation context held in memory in the visitor's browser for the current session.
- No account, server-side conversation store, API key, or transmission of questions to CICAN in phase one.

This provides useful conversational search without pretending that keyword retrieval is a general-purpose language model.

### Hybrid model layer: optional, later

A browser-hosted open model may be evaluated after the retrieval layer is safe and tested. It may help interpret varied wording, summarise retrieved passages and translate explanations. The model must receive only the relevant reviewed evidence and must not create legal citations or facts independently.

Browser inference depends on device memory, processor, browser support, model download size and connection. It will be optional, not required for the assistant to work. A hosted commercial API is outside the €0 baseline because it can introduce usage charges and requires a protected backend. Never place API credentials in public JavaScript or this repository.

## 3. Initial knowledge scope

The initial catalogue is organised into these domains:

1. Immigration, visas, residence permissions and registration.
2. Citizenship, nationality, the Common Travel Area and EU free movement.
3. Employment rights, workplace conditions and employment permits.
4. Housing, renting, deposits, tenancy rights and homelessness services.
5. Social protection, benefits, eligibility routes and appeals.
6. Tax, Revenue, PAYE, self-assessment and Personal Public Service (PPS) services.
7. Healthcare, access to care, medical cards and public health services.
8. Family, children, guardianship, education and child-related services.
9. Consumer rights, banking, credit, debt and financial complaints.
10. Driving, vehicle registration, public transport and road rules.
11. Business, self-employment, company formation and licensing.
12. Justice, policing, courts, legal aid and dispute resolution.
13. Data protection, privacy, access requests and public-service complaints.

This is a scope map, not a claim that every rule in these domains has already been researched or verified. The domain registry deliberately marks unresearched source starting points as requiring review. The first seven catalogue entries have been checked against the exact live official pages and are marked reviewed for CICAN editorial retrieval only; each record discloses that the source review was AI-assisted and is not legal-professional approval. No record may be presented as reviewed until its exact source, legal effect, dates and wording have been checked.

## 4. Evidence and publication rules

Every knowledge record must contain:

- A stable unique ID and topic/domain labels.
- A plain-language question or subject and a concise explanation.
- The exact source title, responsible publisher, source type and canonical URL.
- The legislation section, regulation, policy paragraph or official service page where applicable.
- Publication/effective dates when known, the date checked, and a review status.
- A short explanation of what the source establishes and what it does not establish.
- A clear distinction between legislation, official guidance, regulator information and practical signposting.
- Supersession information when a source has been replaced.

Publication states:

- `draft`: collected but not checked; never used in answers.
- `in_review`: being checked; never used in answers.
- `reviewed`: checked against the source and eligible for retrieval until its review date.
- `expired`: review date passed or source needs re-checking; excluded from legal answers.
- `superseded`: replaced by a newer source; retained for provenance but excluded from current answers.

A reviewed record must be rechecked when legislation, policy, a government page or a service process changes. The system should display the last-checked date and must not imply that a source is current merely because its URL still works.

### Source hierarchy

1. Irish legislation and statutory instruments, including the electronic Irish Statute Book.
2. Relevant Irish courts' judgments and official court materials.
3. The responsible department, regulator or statutory public body.
4. Citizens Information and other reputable explanatory material, clearly labelled as secondary guidance.
5. Practical commentary only as context, never as the sole authority for a legal rule.

Where sources conflict, the assistant must not choose silently. It should identify the conflict and point to the responsible authority or a qualified professional.

## 5. Answer behaviour and safety

- Ask a focused follow-up when jurisdiction, nationality, permission type, date or another decisive fact is missing.
- Do not infer eligibility or guarantee an outcome.
- Do not invent a deadline, fee, form, legal section, phone number or entitlement.
- Cite the source beside the claim it supports.
- Separate legal requirements from recommended practical steps.
- Explain uncertainty, exceptions and source limitations in plain language.
- Treat urgent danger and medical emergencies as signposting situations, not chatbot diagnosis.
- For high-risk matters (removal/deportation, criminal proceedings, domestic abuse, child protection, imminent deadlines, homelessness, serious health concerns), show appropriate urgent or qualified support routes.
- Never ask visitors to enter passport numbers, PPS numbers, bank details, full addresses, immigration document numbers or unnecessary children's data.
- No conversation analytics or server-side transcript storage in the zero-cost first release.
- The assistant is independent and is not affiliated with or endorsed by the Irish Government.

## 6. User experience

- Preserve the current CICAN ARRIVAL DUBLIN landing page, character artwork, questionnaire and visual identity.
- Add a clearly labelled **Arrival Journey / Ask CICAN AI** mode switch inside the existing chat experience. Keep the same character identity, conversation history and visual language; do not replace the arrival journey with a separate chatbot page.
- Mobile-first, accessible keyboard navigation, readable text and visible focus.
- Natural-language input, suggested questions, follow-up context and a clear-new-chat action in the shared chat shell.
- Seven-character team: CICAN host, visitor, and five specialists for policing/public safety, council/community, work/money, health/family, and rights/justice. Specialists join only when relevant; CICAN explains each handover and remains the host.
- Optional male/female illustrated visitor avatar, stored locally on the device; do not infer identity or eligibility from the selection.
- All specialist personas are fictional educational guides, not actual public officials or department employees.
- Answers display source title, publisher, source type, checked date and direct link.
- Provide an explicit "I could not verify this" response instead of a confident guess.
- English and Romanian are the first target languages; further languages are added only after the underlying legal meaning and translation are checked.

## 7. Delivery stages and gates

### Stage 1 — Foundation (this change)
- Record the approved architecture and scope.
- Add a strict knowledge-record schema and domain/source discovery registry.
- Add automated tests to prevent unreviewed sources being treated as reviewed.
- Keep the existing public website unchanged.

**Gate:** data files parse and tests pass.

### Stage 2 — Retrieval engine
- Implement normalisation, topic matching, ranking and evidence thresholds.
- Return only reviewed and in-date records.
- Add unit tests for matches, weak matches, expired records and superseded records.
- No generative model yet.

**Gate:** every answer can be traced to returned record IDs and source URLs; weak evidence produces a safe fallback.

### Stage 3 — Assistant interface
- Add the standalone chat screen and entry point.
- Implement multi-turn context, suggested prompts, source cards, language controls and clear-chat.
- Preserve the existing arrival journey and run desktop/mobile browser tests.

**Gate:** accessibility, responsive layout, no regression in existing journey tests.

### Stage 4 — Knowledge production
- Research all 13 domains in small, auditable batches.
- Verify primary sources and legal references; add reviewed records only after checking.
- Create domain coverage reports and stale-source checks.

**Gate:** each published domain has reviewed records, transparent gaps and a named review date.

### Stage 5 — Optional browser AI
- Benchmark suitable open-weight models and browser inference on representative low-, mid- and high-range devices.
- Use retrieval-augmented generation: model sees only the question and relevant reviewed records.
- Require source-grounded output and run adversarial hallucination tests.
- Keep retrieval-only mode available as a fallback.

**Gate:** no unsupported legal claims in the test set; acceptable performance on real devices; no forced large download.

### Stage 6 — Independent pre-release review
- Legal-content review by suitably qualified reviewers.
- Privacy and security review, including data-flow inspection.
- Accessibility and usability testing with people who are new to Ireland.
- Publish limitations, source methodology, feedback route and review process.

**Gate:** no public claim of comprehensive legal advice or government equivalence.

## 8. Zero-investment reality

The first retrieval-based release can use the existing GitHub Pages setup and public repository with no new paid service. GitHub Actions already runs JavaScript checks, Node tests and Playwright browser tests.

A free static website cannot guarantee unlimited, ChatGPT-level generative inference for every visitor. Open models still require computing resources and may be slow or unavailable on some phones. Therefore the professional zero-cost strategy is:

1. Ship a genuinely useful, evidence-backed assistant first.
2. Keep the system modular so a local/browser model can be added later.
3. Never depend on a free tier that can disappear or impose limits.
4. Do not expose secrets or collect legal questions on an unreviewed third-party service.

## 9. Definition of done for the first public release

- The existing arrival guide continues to work unchanged.
- Every substantive legal answer is supported by a reviewed, in-date source.
- Unreviewed, expired and superseded records are excluded automatically.
- The assistant can explain why it found a source and when it was checked.
- Low-confidence questions receive a clear limitation and a safe next step.
- No API key, account, paid backend or server-side transcript store is required.
- The interface passes automated accessibility-oriented and mobile browser checks.
- Privacy notice, methodology and limitations accurately describe the actual implementation.
- Legal content has been reviewed before it is represented as a reliable public legal resource.

**Project principle:** Make the evidence stronger than the confidence of the answer.
