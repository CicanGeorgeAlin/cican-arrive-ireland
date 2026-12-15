const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("all required application assets exist", () => {
  for (const file of [
    "index.html", "styles.css", "app.js", "i18n.js", "cican-ai-chat.js", "cican-ai-chat.css", "cican-ai-engine.js",
    "manifest.webmanifest", "icon.svg", "sw.js",
    "assets/cican.jpg", "assets/characters-hd.png", "assets/characters/arrival-man.svg", "assets/characters/arrival-woman.svg", "assets/characters/garda-guide.svg", "assets/characters/council-guide.svg", "assets/characters/work-money-guide.svg", "assets/characters/health-family-guide.svg", "assets/characters/rights-justice-guide.svg", "data/knowledge-base.json", "privacy.html", "sources.html"
  ]) {
    assert.ok(fs.existsSync(path.join(root, file)), file + " should exist");
  }
});

test("HTML IDs are unique", () => {
  const html = read("index.html");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(ids.length, new Set(ids).size, "duplicate id found");
});

test("the three arrival pathways are present", () => {
  const html = read("index.html");
  const app = read("app.js");
  for (const pathway of ["cta", "eu", "non-eu"]) {
    assert.match(html, new RegExp('data-path="' + pathway + '"'));
    assert.ok(app.includes('startPathway("' + pathway + '")') || app.includes('data-path="' + pathway + '"'));
  }
  assert.match(app, /Common Travel Area rights/);
  assert.match(app, /Check the separate route for non-Irish or non-UK family members/);
  assert.match(app, /Check that you have permission to work before starting a job/);
  assert.match(app, /An employment permit is not itself an entry visa or permission to reside in Ireland/);
  assert.match(app, /Banks set their own account-opening checks/);
  assert.match(app, /valid photo ID and recent proof of address/);
  assert.ok(app.includes("ccpc.ie/manage-your-money/day-to-day-finances/current-accounts-and-bank-cards/opening-a-bank-account/"));
  assert.ok(app.includes("enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits"));
});

test("reset recreates language-aware pathway controls", () => {
  const app = read("app.js");
  assert.match(app, /window\.CICAN_I18N\.apply\(\)/);
  assert.match(app, /data-i18n="Irish or UK citizen"/);
  assert.match(app, /data-path="cta"/);
});

test("the real founder portrait is used for the CICAN avatar", () => {
  const css = read("styles.css");
  assert.match(css, /\.character-avatar\.cican[\s\S]*?assets\/cican\.jpg/);
});

test("service-worker precache entries all exist", () => {
  const sw = read("sw.js");
  const match = sw.match(/const APP_FILES = \[(.*?)\];/s);
  assert.ok(match, "APP_FILES declaration should exist");
  const files = [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
  for (const file of files) {
    const localPath = file.replace(/^\.\//, "");
    assert.ok(fs.existsSync(path.join(root, localPath)), "missing precache asset: " + file);
  }
  assert.match(sw, /cican-arrive-v54/);
});

test("manifest is valid JSON and names the project", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.match(manifest.name, /CICAN ARRIVAL DUBLIN/);
  assert.match(read("robots.txt"), /Sitemap: https:\/\/cicangeorgealin\.github\.io\/cican-arrive-ireland\/sitemap\.xml/);
  assert.match(read("sitemap.xml"), /<loc>https:\/\/cicangeorgealin\.github\.io\/cican-arrive-ireland\//);
});

test("application external destinations use HTTPS", () => {
  const app = read("app.js");
  const urls = [...app.matchAll(/https?:\/\/[^"'\s)]+/g)].map((match) => match[0]);
  assert.ok(urls.length > 10, "expected the official information links to be present");
  assert.ok(urls.every((url) => url.startsWith("https://")), "all external links should use HTTPS");
});


test("Ask CICAN AI shares the existing chat shell and uses evidence-only routing", () => {
  const html = read("index.html");
  const chat = read("cican-ai-chat.js");
  const engine = read("cican-ai-engine.js");
  assert.match(html, /id="arrival-mode-button"/);
  assert.match(html, /id="ask-ai-mode-button"/);
  assert.match(html, /id="arrival-mode-panel"/);
  assert.match(html, /id="ask-ai-panel"/);
  assert.match(chat, /getSpecialistForTopic/);
  assert.match(chat, /reviewed evidence library/);
  assert.match(chat, /buildEvidenceReply/);
  assert.match(engine, /record.status !== "reviewed"/);
  assert.match(engine, /record.reviewDue < today/);
});

test("privacy and sources pages are linked from the main site", () => {
  const html = read("index.html");
  assert.match(html, /href="\.\/privacy\.html"/);
  assert.match(html, /href="\.\/sources\.html"/);
  const privacy = read("privacy.html");
  const sources = read("sources.html");
  assert.match(privacy, /local storage/);
  assert.match(privacy, /speech recognition/);
  assert.match(privacy, /Google Maps/);
  assert.match(privacy, /Google Fonts/);
  assert.match(sources, /Immigration Service Delivery/);
  assert.match(sources, /Common Travel Area/);
});


test("non-EU permission follow-up is conditional on a longer or uncertain stay", () => {
  const app = read("app.js");
  assert.match(app, /state\.duration === "Yes, more than 90 days" \|\| state\.duration === "I'm not sure"/);
});


test("accommodation guidance distinguishes temporary stays from renting", () => {
  const app = read("app.js");
  assert.match(app, /state\.accommodation === "I have a place"/);
  assert.match(app, /state\.accommodation === "Still looking"/);
  assert.match(app, /Protect your temporary accommodation booking/);
  assert.match(app, /consumer-advice\/travel\/accommodation/);
});


test("School and transport guidance covers admissions and accessibility", () => {
  const app = read("app.js");
  assert.match(app, /published admissions policy and annual admissions notice/);
  assert.match(app, /apply to more than one school, but accept only one place/);
  assert.match(app, /Tusla.s Education Welfare Service \(TESS\)/);
  assert.match(app, /wheelchair-accessible travel/);
});

test("Student checklist distinguishes Stamp 2 and Stamp 2A work conditions", () => {
  const app = read("app.js");
  assert.match(app, /eligible non-EEA students with valid Stamp 2/);
  assert.match(app, /20 hours per week during term and 40 hours during the specified holiday periods/);
  assert.match(app, /Stamp 2A does not permit work/);
  assert.match(app, /non-EEA students generally need a programme on the current Interim List of Eligible Programmes/);
  assert.match(app, /These Stamp 2 and 2A rules are non-EEA immigration conditions/);
  assert.match(app, /without relying on casual work/);
  assert.match(app, /generally not permitted to bring family members as dependants/);
  assert.match(app, /frequently-asked-questions-for-students/);
});

test("HSE checklist distinguishes GP Visit Cards and Medical Cards", () => {
  const app = read("app.js");
  assert.match(app, /A GP Visit Card covers GP visits, including participating out-of-hours GP services, but not medicines or hospital charges/);
  assert.match(app, /children under 8 and people aged 70 or over generally qualify without a means test/);
  assert.match(app, /If a Medical Card application is unsuccessful, the HSE says it will also assess the applicant for a GP Visit Card/);
  assert.match(app, /You do not need a PPS Number or other documentation simply to visit a GP/);
  assert.match(app, /Arrival alone does not establish eligibility/);
  assert.match(app, /medical-cards\/applying\/apply/);
});

test("Rental checklist explains the deposit cap and written receipt", () => {
  const app = read("app.js");
  assert.match(app, /security deposit of more than one month’s rent/);
  assert.match(app, /signed, dated receipt/);

  assert.match(app, /advance to secure a tenancy is also generally limited to one month/);
  assert.match(app, /DEPOSIT AND RENT LIMITS/);});

test("Revenue first-job registration responsibilities are accurately explained", () => {
  const app = read("app.js");
  assert.match(app, /first job in Ireland, register it yourself through Revenue myAccount/);
  assert.match(app, /Your employer registers later jobs/);
});

test("CICAN remains the host with seven characters and selective specialist routing", () => {
  const app = read("app.js");
  const index = read("index.html");
  const system = read("cican-character-system.js");
  assert.match(app, /const speaker = "cican"/);
  assert.match(app, /arrivalDialogue/);
  assert.match(app, /gardaCheckpoint/);
  assert.match(app, /official information checkpoint/);
  assert.match(app, /fictional Garda information character, not a real officer/);
  assert.match(app, /"tourist-green"/);
  assert.match(app, /"tourist-yellow"/);
  assert.doesNotMatch(app, /newcomerDialogue/);
  assert.match(index, /THE CICAN ARRIVAL TEAM/);
  assert.match(index, /id="cast-grid"/);
  for (const role of ["cican", "arrival", "garda", "council", "work", "health", "rights"]) {
    assert.match(system, new RegExp('id: "' + role + '"'));
  }
  assert.match(system, /getSpecialistForTopic/);
});

test("child arrival guidance covers evidence-based vaccine catch-up and Child Benefit conditions", () => {
  const app = read("app.js");
  assert.match(app, /compare it with the Irish schedule/);
  assert.match(app, /catch-up plan depends on the child's date of birth and documented previous doses/);
  assert.match(app, /Local Immunisation Office can help with vaccination records and certificates/);
  assert.match(app, /Qualifying-child age and education\/disability rules apply/);
  assert.match(app, /Habitual Residence Condition \(HRC\)/);
  assert.match(app, /EU\/EEA worker and cross-border family-benefit coordination rules can change which country is responsible/);
  assert.match(app, /nationality alone does not decide entitlement/);
});


test("source directory links directly to current family, school and accessibility authorities", () => {
  const sources = read("sources.html");
  assert.match(sources, /vaccines-your-child/);
  assert.match(sources, /operational-guidelines-child-benefit/);
  assert.match(sources, /tusla\.ie\/tess\/information-for-parents-and-guardians-tess/);
  assert.match(sources, /transportforireland\.ie\/accessibility/);
  assert.match(sources, /frequently-asked-questions-for-students/);
  assert.match(sources, /immigration-permission-stamps/);
  assert.match(sources, /Source directory reviewed: 14 December 2026/);
});

test("main interface uses accessible readable type and a responsive seven-character cast", () => {
  const css = read("styles.css");
  const characterCss = read("cican-character-system.css");
  const html = read("index.html");
  assert.match(css, /\.message\{[^}]*font-size:16px/);
  assert.match(css, /\.task small\{[^}]*font-size:14px/);
  assert.match(characterCss, /\.cast-grid\{grid-template-columns:repeat\(4/);
  assert.match(characterCss, /\.crew-avatar\{width:72px;height:72px/);
  assert.match(characterCss, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.choice-grid\{grid-template-columns:1fr/);
  assert.match(html, /One welcome\. The right specialist when you need one/);
  assert.match(html, /Choose your visitor character/);
  assert.match(html, /data-visitor-avatar="man"/);
  assert.match(html, /data-visitor-avatar="woman"/);
});


test("PPS Number guidance is conditional and does not direct jobseekers to apply", () => {
  const app = read("app.js");
  assert.match(app, /if \(state\.work === "I have a job" \|\| state\.children === "Yes, children are involved"\)/);
  assert.match(app, /You do not need a PPS Number if you are only looking for work/);
  assert.match(app, /basic MyGovID account and an in-person appointment for residents/);
  assert.match(app, /If you already have a PPS Number, do not apply for another/);
  assert.match(app, /services\.mywelfare\.ie\/en\/topics\/identity-services\/personal-public-service-pps-number/);
});


test("family journey distinguishes sponsor routes without deciding eligibility", () => {
  const app = read("app.js");
  assert.match(app, /key: "sponsorStatus"/);
  assert.match(app, /An Irish citizen/);
  assert.match(app, /An EU \/ EEA \/ Swiss citizen/);
  assert.match(app, /A UK citizen/);
  assert.match(app, /A non-EU citizen with Irish residence permission/);
  assert.match(app, /A person granted international protection/);
  assert.match(app, /this guide cannot assess eligibility/);
  assert.match(app, /family-reunification-of-international-protection-holders/);
  assert.match(app, /Section 204 is a narrow in-country route/);
  assert.match(app, /physically in Ireland on the application date/);
  assert.match(app, /whether lawfully or unlawfully/);
  assert.match(app, /within 12 months of the sponsor.s grant/);
  assert.match(app, /Section 205 provides permission to enter and reside for eligible family members not covered by section 204/);
  assert.match(app, /Both sections define family members by reference to relationships that existed before the sponsor arrived in Ireland/);
  assert.match(app, /two years after the sponsor.s grant/);
  assert.match(app, /spouse, civil or de facto partner, unmarried minor child, qualifying dependent adult child or parent/);
  assert.match(app, /ISD.s public overview currently highlights the two-year rule but does not explain the section 204 in-country route/);
});


test("family relationship categories receive careful route-specific caveats", () => {
  const app = read("app.js");
  assert.match(app, /key: "familyRelationship"/);
  assert.match(app, /Spouse or civil partner/);
  assert.match(app, /De facto partner/);
  assert.match(app, /Child under 18/);
  assert.match(app, /Adult child who may be dependent/);
  assert.match(app, /Dependent parent/);
  assert.match(app, /Another family member/);
  assert.match(app, /generally not eligible unless exceptional circumstances arise/);
  assert.match(app, /serious medical or psychological dependency/);
  assert.match(app, /higher sponsor financial thresholds/);
  assert.match(app, /International Protection Act 2026/);
});

test("child arrival situations are conditional and produce proportionate reminders", () => {
  const app = read("app.js");
  assert.ok(app.includes('state.children === "Yes, children are involved" ? [{ key: "childSituation"'));
  assert.ok(app.includes("The child is arriving with me"));
  assert.ok(app.includes("The child will join me later"));
  assert.ok(app.includes("I'm joining a child already in Ireland"));
  assert.ok(app.includes("Prepare the child's travel and care documents"));
  assert.ok(app.includes("Check the correct parent-and-child residence route"));
  assert.ok(app.includes("Do not send these documents to CICAN"));
});

test("child healthcare guidance distinguishes under-8 GP cards and public health nursing", () => {
  const app = read("app.js");
  assert.match(app, /key: "childUnder8"/);
  assert.match(app, /Yes, a child is under 8/);
  assert.match(app, /Connect with child health and public health nursing/);
  assert.match(app, /free health and development checks for children from birth to age 5/);
  assert.match(app, /Register an eligible child under 8 for a GP Visit Card/);
  assert.match(app, /intend to live here for at least one year/);
  assert.match(app, /A child who already has a Medical Card does not need a separate under-8 card/);
});


test("always-visible emergency panel distinguishes emergency, urgent GP, injury unit and information routes", () => {
  const html = read("index.html");
  const sources = read("sources.html");
  const sw = read("sw.js");
  assert.match(html, /id="emergency-title"/);
  assert.match(html, /call 112 or 999/i);
  assert.match(html, /appointment[s]?; it is not a walk-in service/);
  assert.match(html, /HSE Live can help with general questions/);
  assert.match(html, /It is not an emergency line/);
  assert.match(html, /when-to-visit-an-injury-unit/);
  assert.match(sources, /when-to-call-112-or-999/);
  assert.match(sources, /when-to-go-to-a-gp-out-of-hours/);
  assert.match(sources, /preparing-for-an-emergency/);
  assert.match(sw, /cican-arrive-v54/);
});


test("mobile text remains comfortably readable at narrow widths", () => {
  const css = read("styles.css");
  assert.match(css, /\.message\{font-size:16px\}/);
  assert.match(css, /\.option-button\{font-size:14px\}/);
  assert.match(css, /\.task small,\.task a\{font-size:14px\}/);
  assert.match(css, /\.emergency-item p\{font-size:14px\}/);
});
