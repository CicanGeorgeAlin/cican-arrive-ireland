# CICAN ARRIVAL DUBLIN — Ireland

**LAND. SETTLE. LIVE.**

A friendly, mobile-first guide to the first practical steps of arriving, settling and living in the Republic of Ireland.

## The idea

CICAN Arrival Dublin helps people answer one question: **“I've just arrived in Ireland. What should I do next?”**

It provides three clearly separated arrival journeys:
- Irish and UK citizens under the Common Travel Area (CTA)
- EU / EEA / Swiss citizens under free-movement rules
- Non-EU citizens under Irish immigration and residence-permission rules

The experience is a short, friendly guided conversation that produces practical next steps and links to official Irish services. The CTA route is separate from EU free movement: Irish and UK citizens have CTA rights, while non-Irish/non-UK family members may need a separate immigration route.

## Principles

- Friendly, playful and easy to understand.
- CTA, EU / EEA / Swiss, and non-EU journeys receive equal care.
- Clear distinction between legal requirements, recommendations and conditional entitlements.
- Official sources for immigration, tax, healthcare, housing and public services.
- No compulsory account and no collection of passport numbers, PPS numbers or banking details.
- Never invent legal rules or promise eligibility.
- Mobile-first and designed as an installable Progressive Web App (PWA).

## Character cast

The experience uses three clearly separated roles: CICAN as the friendly host, one newcomer companion who voices practical visitor questions, and a fictional Garda information character who appears selectively for official procedural and safety signposting. The real CICAN founder portrait is stored in `assets/cican.jpg` and used in every CICAN avatar position. The other three newcomer and fictional Garda illustrations come from `assets/characters-hd.png`. The older SVG sprite is retained as a fallback asset but is not the active avatar artwork. The Garda character is fictional and does not represent or speak for An Garda Síochána.

## Technology

Plain HTML, CSS and JavaScript. No paid AI API, no framework requirement and no backend for the initial version.

The interface offers English and Romanian as the principal languages, with Polish, French, Spanish and Portuguese available as beta translations. Detailed checklist translation coverage is incomplete in the beta languages, so some content may remain in English. The personalised roadmap includes interactive tick-off boxes and a print-friendly A4 layout; visitors can use their browser's Print dialog to save their plan as a PDF. A dedicated family journey asks whether the visitor is joining family, arriving together or expecting family later, and whether children are involved. When children are involved, a short follow-up distinguishes a child arriving with the visitor, joining later, or a parent joining a child already in Ireland. The roadmap adds school admissions and Tusla support, vaccination-record review, carefully qualified Child Benefit/HRC and EU coordination guidance, and travel/care-document reminders where relevant. It does not collect children's names, dates of birth, medical details or document identifiers. The Dublin arrival roadmap adds official airport bus and coach information, TFI journey planning and Leap Card guidance for visitors who have arrived or are arriving soon. It also links to the HSE Find a GP directory and GP Visit Card information; visitors are told to contact practices directly about availability and fees. The language selector changes the interface and guided journey; the separate voice-language selector controls browser speech recognition and speech output. Other voice choices do not mean the interface has been translated into those languages. Romanian guidance is an informational translation of the English content and does not replace checking the linked official Irish sources.

The application includes browser-based speech features where supported. Microphone recognition and spoken output depend on the browser, device, language pack and microphone permissions. A language selector is not a claim that every page has been translated; verified translations will be added progressively.

## Official starting points

- [Citizens Information](https://www.citizensinformation.ie/)
- [Irish Immigration Service](https://www.irishimmigration.ie/)
- [Department of Social Protection — PPS Number](https://www.gov.ie/en/department-of-social-protection/services/get-a-personal-public-service-pps-number/)
- [Revenue](https://www.revenue.ie/)
- [HSE](https://www2.hse.ie/)
- [Residential Tenancies Board](https://www.rtb.ie/)

## Status

Early interactive build. The guided journey now asks pathway-specific stay-duration and permission questions, makes roadmap items conditional on the visitor's answers, and uses one newcomer voice rather than two similar newcomer speakers. The fictional Garda guide appears in a clearly labelled public-safety signpost based on official Garda contact guidance (999/112 for emergencies; local Garda Station for non-emergency enquiries). It remains an introductory signposting tool, not a complete eligibility checker or legal assessment. Each pathway and source must be researched, verified and expanded before being relied upon as a comprehensive newcomer guide. The current conversation has one newcomer companion, not two.

## Independence

CICAN Arrival Dublin is an independent CICAN project. It is not affiliated with, endorsed by or operated by the Irish Government.

Founder: **CICAN GEORGE ALIN**


## V0.8 — First-weeks essentials

The arrival roadmap now includes practical first-weeks signposting: preparing to open a bank account (CCPC guidance on identity and address checks), comparing mobile plans with ComReg, finding an existing address Eircode, and avoiding rental scams using CCPC safety guidance. These are links to independent official or public consumer resources; requirements, availability and prices can vary by provider and circumstance. New roadmap content is translated into Romanian. The offline service-worker cache is version 9.


## V0.9 — Your first month

The personalised roadmap now includes a suggested first 24 hours / first week / first month timeline with checkable actions. These are flexible priorities, not legal deadlines. It also links to the Citizens Information Centre finder. For visitors who report having a job, it adds a Workplace Relations Commission signpost explaining written employment terms (core terms within five days, remaining terms within one month) and payslips. The service-worker cache is version 10. The timeline checkboxes are local to the current page session; no account or server-side profile is created.


## V1.0 — Personal progress dashboard

The roadmap includes a progress summary and an explicit **Save my progress** action. Saving is opt-in. When chosen, the browser stores the selected journey answers and completed checklist keys in local browser storage on that device only; the app does not send this data to a server. A returning visitor on the same browser can reopen the saved roadmap. The user can clear the saved plan from the dashboard or choose Start again. If browser storage is unavailable or cleared, the app continues to work but cannot restore the plan. The dashboard and saved-plan controls are translated into Romanian. Service-worker cache version 11.


## V1.1 — Topic navigation

The personalised roadmap now includes topic filters: All topics, Immigration, Work & money, Housing & family, Health & care, Transport & phone, Support & safety, and Essentials. Selecting a topic filters the roadmap task cards in place and shows how many cards are visible. The progress dashboard still counts all tasks, including those temporarily filtered out. Navigation labels are translated into Romanian. Service-worker cache version 12.


## V1.2 — Nearby service shortcuts

The personalised roadmap includes optional Google Maps searches for nearby GPs and clinics, pharmacies, Garda stations, supermarkets, public transport and Citizens Information Centres. These are external map searches, not verified live directories or endorsements. CICAN does not request or receive the visitor's device location for these shortcuts; Google Maps may use its own location permissions and settings. The shortcuts and privacy explanation are available in English and Romanian. Service-worker cache version 13.


## V1.3 — Clearer source destinations

Each personalised roadmap link now displays the destination website's domain underneath its action label, so visitors can see which external service they are opening before they tap. The source label is translated into Romanian. Nearby map shortcuts remain clearly separate from the official service links. Service-worker cache version 14.


## V1.4 — Clearer saved-progress status

Saved plans now record the local save time and display it in the visitor's selected interface language. The status updates when a visitor saves manually or checks off items on an already-saved plan. Saved-plan data is validated before it is restored, so incomplete or malformed browser-storage entries are ignored. Saving remains opt-in and device-local; no journey data is sent to CICAN. Service-worker cache version 15.


## V1.5 — Smoother keyboard and screen-reader navigation

When a visitor chooses an answer, keyboard focus now moves to the next available answer option. When the guided conversation finishes and the personalised roadmap appears, focus moves to the restart control rather than remaining on a removed answer button. This makes the step-by-step flow easier to complete without a mouse or touchscreen. Service-worker cache version 16.


## V1.6 — More reliable typed answers and voice fallback

Typed answers are now matched against complete option labels rather than isolated words, reducing accidental selections from partial matches. Matching is case-insensitive, ignores accents and punctuation, and accepts the selected interface-language label. Microphone errors now explain whether speech recognition is unsupported, permission is blocked, no microphone is detected or no speech was heard; visitors can always continue by typing or tapping. Voice status messages are translated into Romanian. Service-worker cache version 17.


## V1.7 — More Romanian conversation support

Added Romanian translations for the main arrival questions, family and stay-duration prompts, conversation guidance, restart and safety signposting. Spoken replies now use the translated message when Romanian is selected. The interface itself remains English and Romanian; the additional speech-recognition languages do not imply full interface translations. Service-worker cache version 18.


## V1.8 — International language foundation

Added beta interface options for Polish, French, Spanish and Portuguese alongside English and Romanian. The shared translation layer now supports separate language dictionaries and correct document language metadata. This is an initial high-priority translation pass, not yet a complete translation of every detailed checklist item; untranslated detailed content remains in English until reviewed translations are added. Additional planned languages include Ukrainian, Arabic, Mandarin Chinese, Hindi, German and Lithuanian. Voice recognition language remains a separate browser capability.


## V1.9 — Common Travel Area pathway and quality checks

The arrival start now separates Irish / UK citizens, EU / EEA / Swiss citizens, and non-EU citizens instead of grouping UK citizens into the non-EU route. The Common Travel Area pathway explains that Irish and UK citizens have distinct CTA rights and that those rights do not automatically extend to relatives who are neither Irish nor UK citizens. It links to Immigration Service Delivery and Citizens Information. The CTA route skips EU free-movement duration questions and non-EU immigration-registration prompts. The reset flow recreates all three choices with language-aware labels. The service-worker cache is version 21.

The deployment workflow now runs a Node-based static smoke-test suite alongside JavaScript syntax and manifest checks. These automated checks validate local assets, unique HTML IDs, pathway wiring, the personal avatar asset and service-worker precache references. They are static checks, not a substitute for real-device browser testing or checking every external government link.


## V1.10 — Airport entry and 90-day settlement guidance

The three arrival pathways now include pathway-specific border-entry signposting: non-EU visitors can check visa-required nationality rules and prepare border documents; EU / EEA / Swiss visitors are directed to the official passport or national-ID entry guidance; Irish and UK citizens receive Common Travel Area arrival-document guidance. The shared settlement timeline now includes a first-90-days section, with a clear reminder that immigration registration applies only to the relevant permission pathways. The service-worker cache is version 23. New explanatory content is included in the existing Romanian, Polish, French, Spanish and Portuguese translation dictionaries where available.


## V1.11 — Privacy notice and evidence directory

Added dedicated Privacy Notice and Sources & Methodology pages, linked from the main footer and included in the offline app cache. The privacy notice explains browser-local questionnaire handling, optional saved progress, browser speech services, Google Maps and offline caching. The source directory groups the principal official Irish government, public-service, consumer, health, education and transport sources used by the guide. The service-worker cache is version 25.


## V1.12 — More relevant non-EU follow-up questions

The non-EU guided journey now asks about immigration permission only when the visitor plans to stay more than 90 days or is unsure about the duration. Visitors who select 90 days or less no longer receive an unnecessary residence-permission follow-up. This keeps the questionnaire shorter while preserving the official visa and border-entry checks. The service-worker cache is version 26.


## V1.13 — Complete external-resource privacy disclosure

The privacy notice now also explains that the online stylesheet requests web-font files from Google Fonts and that the font provider may receive technical request information. A system-font fallback remains available when the external fonts cannot load. The service-worker cache is version 27.


## V1.14 — Accommodation pathway accuracy

The guide now distinguishes people who have a settled place, people still searching for a rental, and people in temporary accommodation. It no longer shows Eircode and tenancy-specific prompts to every temporary-accommodation user. Temporary stays receive booking-proof and consumer-rights signposting instead. The source directory includes the CCPC's accommodation-rights guidance. The service-worker cache is version 28.


## V1.15 — Real-browser functional testing

The deployment workflow now installs Chromium through Playwright and runs browser-level tests against a local HTTP copy of the site before deployment. Coverage includes all three arrival pathways, conditional non-EU permission questions, temporary accommodation logic, Romanian reset labels, saved-plan restoration and clearing, mobile horizontal overflow, legal pages, and offline service-worker navigation. Static checks remain in place as a separate layer.


## V1.15 — Interactive arrival crew and official information checkpoint

CICAN now remains the host and asks every guided intake question in the friendly, humorous voice established at the start. One newcomer companion interjects with short, relevant questions and practical reactions after each answer, so the chat reads as a conversation among the arrival crew rather than a sequence of disconnected prompts. At the end, the experience changes tone into an official-information checkpoint: the fictional Garda character clearly identifies itself as fictional, limits its role to public-safety signposting, and directs immigration, PPS, tax, housing and healthcare questions to the linked public authorities. The newcomer reinforces the evidence-first approach. The service-worker cache is version 29.


## V1.16 — Clear three-character conversation

Simplified the arrival conversation to three distinct roles: CICAN hosts and asks the intake questions; one newcomer companion voices practical questions and reactions; and the fictional Garda information character appears selectively when an official procedural, work-permission, residence or family-route checkpoint is useful. The second newcomer no longer appears as a duplicate speaker or separate cast card. The Garda character remains clearly fictional and does not provide legal advice or make decisions. The service-worker cache is version 42.


## V1.17 — Readability and mobile layout refinement

Increased the type scale throughout the landing page, guided conversation, answer controls, and personalised checklist. Enlarged the three character portraits and improved the cast strip spacing. Reworked the mobile pathway choices into larger, easier-to-tap rows, increased chat and checklist readability, strengthened layout spacing and touch targets, and corrected the three-character heading. Existing content, pathway logic and visual identity are preserved. The service-worker cache is version 43.


## V1.18 — Sponsor-specific family signposting

The family journey now asks a privacy-conscious follow-up when a visitor says they are joining a family member already in Ireland. It distinguishes Irish, EU/EEA/Swiss, UK, non-EEA resident and international-protection sponsor descriptions, then links to the corresponding Immigration Service Delivery route. The question is a signpost only: exact permission, relationship, application date, waiting periods, financial and accommodation criteria may affect eligibility. Visitors who are arriving together or expect family to join later are not asked the sponsor-status question. The service-worker cache is version 45.


## V1.19 — Family relationship signposting

Visitors joining a family member already in Ireland can now select a broad relationship category after the sponsor description: spouse/civil partner, de facto partner, child under 18, potentially dependent adult child, dependent parent, another relative or unsure. The checklist adds careful relationship-specific cautions and sponsor-route distinctions. It does not collect names, dates of birth, medical details or immigration identifiers, and it does not determine eligibility. The source directory now links directly to the current ISD family routes, FAQ and the International Protection Act 2026 guidance. Service-worker cache version: 46.


## V1.20 — Child arrival situations

The family journey now asks one additional question only when the visitor says children are involved. It distinguishes a child arriving with the visitor, joining later, or a parent joining a child already in Ireland. The roadmap adds proportionate travel and care-document reminders, and a separate parent-and-child immigration-route signpost where relevant. School enrolment guidance makes clear that places depend on each school's admissions policy and capacity, with Tusla Educational Welfare Service support if a place cannot be found. Vaccination guidance directs families to have existing records reviewed by a healthcare professional or Local Immunisation Office. Child Benefit wording avoids promising entitlement and explains that HRC and EU/EEA/UK coordination rules can affect the outcome. No children's names, dates of birth, medical details or document identifiers are requested. Service-worker cache version 47.


## V1.21 — Family healthcare and GP access

The GP signposting now explains that practices may have full patient lists, visitors should confirm private-patient fees and card arrangements directly, and a PPS Number is not required simply to attend a GP appointment. Medical Card and GP Visit Card descriptions distinguish what each covers, ordinary-residence and means-test considerations, age-based routes and the HSE's assessment of a GP Visit Card when a Medical Card application is unsuccessful. For families, the questionnaire asks only whether a child under 8 is involved; it does not request a name or date of birth. The roadmap adds HSE public health nursing and free child health/development checks from birth to age 5, plus conditional Under 8s GP Visit Card registration guidance. The HSE's one-year residence intention, participating-GP and existing Medical Card conditions are stated. Service-worker cache version 48.


## V1.22 — Emergency healthcare and out-of-hours support

Added an always-visible emergency healthcare panel to the main arrival page, so visitors can find urgent-care signposting without completing the questionnaire. It distinguishes free 112/999 emergency calls for serious or life-threatening situations; GP out-of-hours telephone triage and appointment-only access; injury units for suitable recent non-life-threatening injuries and their exclusions; 24-hour emergency departments; and HSE Live for general information only, with its published opening hours. The panel links directly to HSE guidance and warns that it cannot assess symptoms or replace medical care. The Sources & Methodology directory now includes the relevant HSE emergency, out-of-hours, injury-unit, ED, HSE Live and emergency-preparation pages. Service-worker cache version 49.
