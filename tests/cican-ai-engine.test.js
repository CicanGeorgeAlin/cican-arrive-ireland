const test = require("node:test");
const assert = require("node:assert/strict");
const engine = require("../cican-ai-engine.js");

const currentRecord = (overrides = {}) => ({
  id: "housing-deposit-basics",
  domain: "housing-tenancy",
  topics: ["renting", "deposit", "tenancy"],
  title: "Rental deposits and tenancy rights",
  plainLanguageSummary: "An overview of how rental deposits are handled in a residential tenancy.",
  content: "Check the applicable tenancy rules and the Residential Tenancies Board guidance before taking action.",
  source: {
    title: "Residential Tenancies Board",
    publisher: "Residential Tenancies Board",
    sourceType: "official_guidance",
    url: "https://www.rtb.ie/"
  },
  status: "reviewed",
  checkedAt: "2026-12-01",
  reviewDue: "2027-01-31",
  reviewedBy: "content-review",
  ...overrides
});

test("normalisation handles accents and punctuation", () => {
  assert.equal(engine.normalise("Dépôt — HOUSING!"), "depot housing");
  assert.deepEqual(engine.tokens("How do I rent a home in Ireland?"), ["rent", "home"]);
});

test("retrieval returns reviewed and in-date records with source details", () => {
  const results = engine.search("rental deposit", [currentRecord()], { today: "2026-12-14" });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, "housing-deposit-basics");
  assert.equal(results[0].source.url, "https://www.rtb.ie/");
  assert.equal(results[0].reviewedBy, "content-review");
  assert.ok(results[0].matchedTerms.includes("rental"));
});

test("draft, in-review, expired, future-dated and superseded records are excluded", () => {
  const records = [
    currentRecord({ id: "draft", status: "draft" }),
    currentRecord({ id: "in-review", status: "in_review" }),
    currentRecord({ id: "expired", reviewDue: "2026-12-13" }),
    currentRecord({ id: "future", checkedAt: "2026-12-15" }),
    currentRecord({ id: "superseded", supersededBy: "newer-record" })
  ];
  assert.deepEqual(engine.search("rental deposit", records, { today: "2026-12-14" }), []);
});

test("records without a secure source or required source details are excluded", () => {
  const records = [
    currentRecord({ id: "http", source: { title: "RTB", publisher: "RTB", url: "http://example.org" } }),
    currentRecord({ id: "missing-publisher", source: { title: "RTB", url: "https://www.rtb.ie/" } }),
    currentRecord({ id: "missing-reviewer", reviewedBy: "" })
  ];
  assert.deepEqual(engine.search("rental deposit", records, { today: "2026-12-14" }), []);
});

test("low-evidence questions receive a safe no-result response", () => {
  const response = engine.buildEvidenceReply("Can I do anything?", []);
  assert.equal(response.status, "not_found");
  assert.match(response.text, /I don't want to guess/);
  assert.deepEqual(response.sources, []);
});

test("empty, irrelevant and malformed inputs do not create false matches", () => {
  assert.deepEqual(engine.search("the and or", [currentRecord()], { today: "2026-12-14" }), []);
  assert.deepEqual(engine.search("employment permit", [currentRecord()], { today: "2026-12-14" }), []);
  assert.deepEqual(engine.search("rent", null, { today: "2026-12-14" }), []);
});

test("retrieval is deterministic and honours a safe result limit", () => {
  const records = Array.from({ length: 8 }, (_, index) => currentRecord({ id: "record-" + index }));
  const first = engine.search("rental deposit", records, { today: "2026-12-14", limit: 3 });
  const second = engine.search("rental deposit", records, { today: "2026-12-14", limit: 3 });
  assert.equal(first.length, 3);
  assert.deepEqual(first.map(item => item.id), second.map(item => item.id));
});

test("initial reviewed catalogue retrieves real WRC, RTB, HSE and immigration sources", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const options = { today: "2026-12-14" };
  const annualLeave = engine.search("How much annual leave do employees get?", catalogue.records, options);
  assert.ok(annualLeave.some(item => item.id === "employment-annual-leave-basics"));
  assert.equal(annualLeave[0].source.publisher, "Workplace Relations Commission");
  const deposit = engine.search("rental security deposit limit", catalogue.records, options);
  assert.ok(deposit.some(item => item.id === "housing-security-deposit-limit"));
  const medical = engine.search("apply for a medical card", catalogue.records, options);
  assert.ok(medical.some(item => item.id === "health-medical-card-application-process"));
  const eu = engine.search("EU citizen visa permission to stay", catalogue.records, options);
  assert.ok(eu.some(item => item.id === "immigration-eu-eea-swiss-general-entry"));
});


test("expanded catalogue retrieves Revenue first-job, tax-certificate and 2026 minimum-wage guidance", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const options = { today: "2026-12-14" };
  const firstJob = engine.search("How do I register my first job with Revenue?", catalogue.records, options);
  assert.ok(firstJob.some(item => item.id === "employment-first-job-revenue-registration"));
  assert.equal(firstJob[0].source.publisher, "Revenue — Irish Tax and Customs");
  const tcc = engine.search("What does my Tax Credit Certificate show?", catalogue.records, options);
  assert.ok(tcc.some(item => item.id === "tax-credit-certificate-understanding"));
  const minimum = engine.search("What is the national minimum wage in Ireland in 2026?", catalogue.records, options);
  assert.ok(minimum.some(item => item.id === "employment-national-minimum-wage-2026"));
  assert.equal(minimum[0].reviewedBy, "CICAN editorial source check (AI-assisted)");
});


test("catalogue retrieves CCPC faulty-goods remedies without promising an automatic refund", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Can I get a refund for faulty goods within 30 days?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "consumer-faulty-goods-remedies"));
  const record = catalogue.records.find(item => item.id === "consumer-faulty-goods-remedies");
  assert.match(record.content, /within 30 days/);
  assert.match(record.content, /After 30 days/);
  assert.match(record.content, /first 12 months/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /six-year guarantee/);
});


test("catalogue retrieves DPC subject-access guidance with the qualified response deadline", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How can I request a copy of my personal data from an organisation?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "data-protection-subject-access-request"));
  const record = catalogue.records.find(item => item.id === "data-protection-subject-access-request");
  assert.match(record.plainLanguageSummary, /within one month/);
  assert.match(record.content, /within one month/);
  assert.match(record.content, /two further months/);
  assert.match(record.content, /rights and freedoms/);
});


test("catalogue retrieves PPS application guidance and prevents duplicate/jobseeker misconceptions", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Do I need a PPS Number if I am only looking for work?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "pps-number-when-and-how-to-apply"));
  const record = catalogue.records.find(item => item.id === "pps-number-when-and-how-to-apply");
  assert.match(record.content, /only looking for work/);
  assert.match(record.content, /returning to Ireland/i);
  assert.match(record.content, /in-person PPS Number appointment/);
});

test("catalogue retrieves Child Benefit and distinguishes it from automatic eligibility", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I apply for Child Benefit after moving to Ireland with my children?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "family-child-benefit-overview-and-application"));
  const record = catalogue.records.find(item => item.id === "family-child-benefit-overview-and-application");
  assert.match(record.content, /verified MyGovID/);
  assert.match(record.content, /Habitual Residence Condition/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not determine/);
});

test("catalogue retrieves the five-factor Habitual Residence Condition overview", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("What is the Habitual Residence Condition for social welfare?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "social-protection-habitual-residence-condition-overview"));
  const record = catalogue.records.find(item => item.id === "social-protection-habitual-residence-condition-overview");
  assert.match(record.content, /five factors/);
  assert.match(record.content, /right to live in the State/);
});


test("catalogue retrieves current 2026 RTB notice rules and preserves tenancy-date caveats", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My landlord gave me a notice of termination and I need to check the notice period", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-landlord-notice-of-termination-2026"));
  const record = catalogue.records.find(item => item.id === "housing-landlord-notice-of-termination-2026");
  assert.match(record.content, /1 March 2026/); assert.match(record.content, /14 September 2026/);
  assert.match(record.content, /within 7 days/); assert.match(record.content, /28 days/);
});

test("catalogue distinguishes RTB dispute resolution from landlord enforcement reports", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I think my eviction notice is invalid and I want to challenge it", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-rtb-disputing-notice-and-illegal-eviction"));
  const record = catalogue.records.find(item => item.id === "housing-rtb-disputing-notice-and-illegal-eviction");
  assert.match(record.content, /90 days/); assert.match(record.content, /28 days/);
  assert.match(record.content, /will not take effect until the dispute is resolved/);
});

test("catalogue retrieves Dublin homelessness services without promising accommodation", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I am homeless in Dublin and need emergency accommodation", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-dublin-homelessness-emergency-support"));
  const record = catalogue.records.find(item => item.id === "housing-dublin-homelessness-emergency-support");
  assert.match(record.content, /1800 707 707/); assert.match(record.content, /10am to 10pm, seven days a week/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not guarantee/);
});

test("catalogue retrieves social welfare appeal guidance with qualified 60-day deadline", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I appeal a social welfare decision?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "social-protection-appealing-decision-60-days"));
  const record = catalogue.records.find(item => item.id === "social-protection-appealing-decision-60-days");
  assert.match(record.content, /60 days/); assert.match(record.content, /21 days/); assert.match(record.content, /28 April 2025/); assert.match(record.content, /do not have to wait for the review outcome/);
  assert.match(record.content, /verified MyGovID/); assert.match(record.content, /180 days/); assert.match(record.whatThisDoesNotEstablish.join(" "), /does not apply to decisions made by other departments/);
});


test("catalogue retrieves rental minimum standards and repair escalation steps", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My landlord will not fix damp and heating in my rented home", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-rental-minimum-standards-and-repairs"));
  const record = catalogue.records.find(item => item.id === "housing-rental-minimum-standards-and-repairs");
  assert.match(record.content, /in writing/); assert.match(record.content, /local authority to request an inspection/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /blanket right to withhold rent/);
});

test("catalogue retrieves national rent review rules and 2026 service changes", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My landlord wants to increase my rent, is the increase legal?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-private-rent-review-rules-2026"));
  const record = catalogue.records.find(item => item.id === "housing-private-rent-review-rules-2026");
  assert.match(record.content, /1 March 2026/); assert.match(record.content, /2% or CPI/);
  assert.match(record.content, /within 7 days/); assert.match(record.content, /90 days/);
});

test("catalogue explains HAP social-housing qualification and rent contribution", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I qualify for HAP and what rent do I pay?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-hap-eligibility-and-tenant-responsibilities"));
  const record = catalogue.records.find(item => item.id === "housing-hap-eligibility-and-tenant-responsibilities");
  assert.match(record.content, /housing waiting list/); assert.match(record.content, /weekly rent contribution/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not decide/);
});

test("catalogue retrieves Homeless HAP Dublin Place Finder support without guaranteeing uplift", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I am homeless in Dublin, can Homeless HAP help with a deposit?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-homeless-hap-placefinder-dublin"));
  const record = catalogue.records.find(item => item.id === "housing-homeless-hap-placefinder-dublin");
  assert.match(record.content, /50% in the Dublin area/); assert.match(record.content, /deposit or rent in advance/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not guarantee/);
});


test("catalogue retrieves social housing eligibility without deciding residence status", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Can I apply for social housing if I am a foreign national?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-social-support-eligibility-assessment"));
  const record = catalogue.records.find(item => item.id === "housing-social-support-eligibility-assessment");
  assert.match(record.content, /long-term basis/); assert.match(record.content, /12 months/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not decide/);
});

test("catalogue retrieves social housing application and local connection steps", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I apply for council housing and choose areas?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-social-support-application-local-connection"));
  const record = catalogue.records.find(item => item.id === "housing-social-support-application-local-connection");
  assert.match(record.content, /only one local authority/); assert.match(record.content, /up to three areas/);
  assert.match(record.content, /12 weeks/);
});

test("catalogue retrieves the four Dublin local authority income band with household caveats", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("What is the income limit for council housing in Dublin?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-dublin-social-housing-income-limits"));
  const record = catalogue.records.find(item => item.id === "housing-dublin-social-housing-income-limits");
  assert.match(record.content, /€40,000/); assert.match(record.content, /Dún Laoghaire–Rathdown, Fingal and South Dublin/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not calculate/);
});

test("catalogue retrieves waiting-list annual reviews and offer refusal consequences", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I am on the housing list, what if I refuse a council house?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-social-housing-waiting-list-reviews-offers"));
  const record = catalogue.records.find(item => item.id === "housing-social-housing-waiting-list-reviews-offers");
  assert.match(record.content, /more than one reasonable offer/); assert.match(record.content, /within two weeks/);
  assert.match(record.content, /annual/);
});


test("catalogue distinguishes local-authority housing complaints from queue-jumping", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("The council refused my housing application. Can I complain to the Ombudsman?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-local-authority-refusal-complaint-ombudsman"));
  const record = catalogue.records.find(item => item.id === "housing-local-authority-refusal-complaint-ombudsman");
  assert.match(record.content, /internal complaints or appeals process/); assert.match(record.content, /within 12 months/);
  assert.match(record.content, /cannot be used to jump the housing queue/);
});

test("catalogue warns against applying outdated right-to-reside circular to EU housing cases", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I am an EU citizen and the council refused my housing application because I am not working", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "housing-right-to-reside-eu-social-housing-outdated-circular-case"));
  const record = catalogue.records.find(item => item.id === "housing-right-to-reside-eu-social-housing-outdated-circular-case");
  assert.match(record.content, /Housing Circular 41\/2012/); assert.match(record.content, /outdated circular guidance/);
  assert.match(record.whatThisDoesNotEstablish.join(" "), /does not mean every EU citizen automatically qualifies/);
});


test("catalogue retrieves medical card reassessment and 28-day appeal route", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My medical card application was refused. How can I appeal?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-medical-card-reassessment-and-appeal"));
  const record = catalogue.records.find(item => item.id === "health-medical-card-reassessment-and-appeal");
  assert.match(record.content, /28-day appeal deadline/); assert.match(record.content, /reassessment/);
  assert.match(record.content, /not involved in the original assessment/);
});

test("catalogue retrieves HSE complaint stages and separates private GP complaints", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I complain about an HSE hospital service?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-hse-your-service-your-say-complaints"));
  const record = catalogue.records.find(item => item.id === "health-hse-your-service-your-say-complaints");
  assert.match(record.content, /30 working days/); assert.match(record.content, /20 working days/);
  assert.match(record.content, /provider's own complaints process/);
});

test("catalogue retrieves under-8 GP card registration and coverage limits", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How do I register my child for a free GP visit card under age 8?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-under-eight-gp-visit-card-registration"));
  const record = catalogue.records.find(item => item.id === "health-under-eight-gp-visit-card-registration");
  assert.match(record.content, /under eight/); assert.match(record.content, /medication costs or hospital charges/);
  assert.match(record.content, /under four months/);
});

test("catalogue retrieves HSE support after three medical-card GP refusals", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Three GPs refused to accept me for a medical card. What can I do?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-gp-cannot-find-accepting-doctor"));
  const record = catalogue.records.find(item => item.id === "health-gp-cannot-find-accepting-doctor");
  assert.match(record.content, /three GPs/); assert.match(record.content, /will assign a GP/);
});


test("catalogue retrieves DPS cap and residence eligibility without a means test", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How much do I pay for medicines under the Drugs Payment Scheme?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-drugs-payment-scheme-eligibility-and-cap"));
  const record = catalogue.records.find(item => item.id === "health-drugs-payment-scheme-eligibility-and-cap");
  assert.match(record.content, /€80/); assert.match(record.content, /no means test/); assert.match(record.content, /at least one year/);
});

test("catalogue retrieves medical card prescription charges and family cap", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("What are the prescription charges on a medical card?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-medical-card-prescription-charges"));
  const record = catalogue.records.find(item => item.id === "health-medical-card-prescription-charges");
  assert.match(record.content, /€1.50/); assert.match(record.content, /€15 per month/); assert.match(record.content, /family certificate/);
});

test("catalogue retrieves LTI specified-condition scope and application evidence", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Can I get free medicine for epilepsy through the Long-Term Illness Scheme?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-long-term-illness-scheme-conditions-and-application"));
  const record = catalogue.records.find(item => item.id === "health-long-term-illness-scheme-conditions-and-application");
  assert.match(record.content, /epilepsy/i); assert.match(record.content, /no means test/); assert.match(record.content, /unrelated conditions/);
});

test("catalogue retrieves HSE consent rules and does not assign authority to next of kin", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Can my next of kin consent to medical treatment for me?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-consent-to-treatment-and-decision-making"));
  const record = catalogue.records.find(item => item.id === "health-consent-to-treatment-and-decision-making");
  assert.match(record.content, /no one can give or refuse consent/); assert.match(record.content, /nominated contact person/);
});


test("catalogue retrieves GP out-of-hours urgent care and excludes routine repeat prescriptions", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My GP is closed and I need an urgent doctor tonight", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-gp-out-of-hours-urgent-care"));
  const record = catalogue.records.find(item => item.id === "health-gp-out-of-hours-urgent-care");
  assert.match(record.content, /not a walk-in service/); assert.match(record.content, /repeat prescriptions/);
});

test("catalogue retrieves emergency department triage and emergency call guidance", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("How does triage work in an emergency department?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-emergency-department-triage-and-when-to-attend"));
  const record = catalogue.records.find(item => item.id === "health-emergency-department-triage-and-when-to-attend");
  assert.match(record.content, /112 or 999/); assert.match(record.content, /seen first/);
});

test("catalogue retrieves injury-unit limits and serious-injury ED exclusions", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("Can I go to an injury unit for a broken bone?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-injury-unit-eligibility-and-limits"));
  const record = catalogue.records.find(item => item.id === "health-injury-unit-eligibility-and-limits");
  assert.match(record.content, /serious head or spine injuries/); assert.match(record.content, /age limit/);
});

test("catalogue retrieves hospital appointment cancellation and waiting-list caveat", () => {
  const fs = require("node:fs"); const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("I cannot attend my hospital appointment. How do I cancel?", catalogue.records, { today: "2026-12-14" });
  assert.ok(results.some(item => item.id === "health-hospital-appointment-cancellation-and-waiting-list"));
  const record = catalogue.records.find(item => item.id === "health-hospital-appointment-cancellation-and-waiting-list");
  assert.match(record.content, /depending on the hospital's policy/); assert.match(record.content, /cannot be used to cancel/);
});

test("catalogue retrieves emergency pharmacy supply criteria and limits", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("I ran out of my prescribed medicine. Can a pharmacy give an emergency supply?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-pharmacy-emergency-supply-prescription-medicine"));
 const r=catalogue.records.find(x=>x.id==="health-pharmacy-emergency-supply-prescription-medicine"); assert.match(r.content,/immediate need/); assert.match(r.content,/five days/); assert.match(r.content,/72 hours/);
});
test("catalogue retrieves foreign prescription rules with country-specific distinctions", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Can I use a prescription from Romania or another EEA country in Ireland?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-foreign-prescriptions-eea-uk-and-other-countries"));
 const r=catalogue.records.find(x=>x.id==="health-foreign-prescriptions-eea-uk-and-other-countries"); assert.match(r.content,/EEA Member State/); assert.match(r.content,/outside the EU\/EEA, excluding the UK/);
});
test("catalogue retrieves pharmacy Common Conditions Service and its eight conditions", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Can a pharmacist prescribe treatment for an uncomplicated UTI?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-common-conditions-service-pharmacy"));
 const r=catalogue.records.find(x=>x.id==="health-common-conditions-service-pharmacy"); assert.match(r.content,/uncomplicated urinary tract infections/); assert.match(r.content,/fees may vary/);
});
test("catalogue retrieves generic substitution safeguards and patient choice information", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Can the pharmacist give me a generic instead of the brand medicine?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-pharmacy-generic-medicine-substitution"));
 const r=catalogue.records.find(x=>x.id==="health-pharmacy-generic-medicine-substitution"); assert.match(r.content,/HPRA Interchangeable List/); assert.match(r.content,/Do Not Substitute/);
});

test("catalogue retrieves free Maternity and Infant Care Scheme and no medical card requirement", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Can I get free pregnancy care without a medical card?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-maternity-infant-care-scheme-public-care"));
 const r=catalogue.records.find(x=>x.id==="health-maternity-infant-care-scheme-public-care"); assert.match(r.content,/medical card or GP visit card is not required/); assert.match(r.content,/at least one year/);
});
test("catalogue retrieves maternity care types and Dublin-only semi-private option", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("What are public, semi-private and private maternity care options?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-maternity-care-options-public-semi-private-private"));
 const r=catalogue.records.find(x=>x.id==="health-maternity-care-options-public-semi-private-private"); assert.match(r.content,/only in Dublin maternity hospitals/); assert.match(r.content,/consultant's fee/);
});
test("catalogue retrieves maternity emergency warning signs and EPAU appointment requirement", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("I am pregnant and have bleeding. Where do I go?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-maternity-emergency-assessment-and-early-pregnancy"));
 const r=catalogue.records.find(x=>x.id==="health-maternity-emergency-assessment-and-early-pregnancy"); assert.match(r.content,/any vaginal bleeding/); assert.match(r.content,/appointment is required/);
});

test("catalogue retrieves newborn examination, PHN visit and early baby checks", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("When will my newborn get checked by a doctor and public health nurse?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-newborn-checks-first-six-weeks"));
 const r=catalogue.records.find(x=>x.id==="health-newborn-checks-first-six-weeks"); assert.match(r.content,/within 72 hours/); assert.match(r.content,/public health nurse/);
});
test("catalogue retrieves newborn heel prick screening timing and consent", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("What is the heel prick test and when is it done?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-newborn-heel-prick-bloodspot-screening"));
 const r=catalogue.records.find(x=>x.id==="health-newborn-heel-prick-bloodspot-screening"); assert.match(r.content,/3 to 5 days/); assert.match(r.content,/asked for consent/);
});
test("catalogue retrieves mother's six-week postnatal check and earlier-support caveat", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("When do I have my postnatal check after giving birth?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-postnatal-check-mother-six-weeks"));
 const r=catalogue.records.find(x=>x.id==="health-postnatal-check-mother-six-weeks"); assert.match(r.content,/about 6 weeks/); assert.match(r.content,/rather than waiting/);
});

test("catalogue retrieves HSE birth registration deadline, appointment timing and exceptions", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("How do I register my newborn baby's birth in Ireland?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="family-registering-a-birth-in-ireland"));
 const r=catalogue.records.find(x=>x.id==="family-registering-a-birth-in-ireland");
 assert.match(r.content,/within 12 months/); assert.match(r.content,/wait 3 weeks/); assert.match(r.content,/compelling reason/);
});
test("catalogue retrieves the correct HSE childhood vaccine schedule by birth-date cohort", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Which vaccines does my baby get at 12 months and 13 months?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-childhood-immunisation-schedule-birthdate-cohorts"));
 const r=catalogue.records.find(x=>x.id==="health-childhood-immunisation-schedule-birthdate-cohorts");
 assert.match(r.content,/1 October 2024/); assert.match(r.content,/chickenpox\/varicella/); assert.match(r.content,/catch-up timing/);
});

test("catalogue retrieves HSE school vaccination programme and school-age vaccine groups", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Which vaccines are offered in junior infants and first year of secondary school?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-school-vaccination-programme-primary-secondary"));
 const r=catalogue.records.find(x=>x.id==="health-school-vaccination-programme-primary-secondary");
 assert.match(r.content,/HPV/); assert.match(r.content,/MenACWY/); assert.match(r.content,/home educated/);
});
test("catalogue retrieves free HSE child health and development checks up to age five", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("What free health and development checks does my child get before age five?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-child-health-development-checks-birth-to-five"));
 const r=catalogue.records.find(x=>x.id==="health-child-health-development-checks-birth-to-five");
 assert.match(r.content,/birth to age five/); assert.match(r.content,/21 to 24 months/); assert.match(r.content,/signed consent form/);
});

test("catalogue retrieves HSE child dental services and emergency pathway under 16", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("How can my child get free dental care or emergency treatment?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-child-dental-services-under-sixteen"));
 const r=catalogue.records.find(x=>x.id==="health-child-dental-services-under-sixteen");
 assert.match(r.content,/2nd, 4th and 6th classes/); assert.match(r.content,/children under 16/); assert.match(r.content,/local HSE dental clinic/);
});
test("catalogue retrieves PRSI Treatment Benefit dental supports and eligibility caveats", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Can PRSI help pay for my dental examination and cleaning?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="consumer-adult-dental-treatment-benefit-prsi"));
 const r=catalogue.records.find(x=>x.id==="consumer-adult-dental-treatment-benefit-prsi");
 assert.match(r.content,/€50 towards a scale and polish/); assert.match(r.content,/depend on age and circumstances/); assert.match(r.content,/before treatment/);
});

test("catalogue distinguishes adult medical-card DTSS from GP Visit Card dental entitlement", () => {
 const fs=require("node:fs"),path=require("node:path"),catalogue=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/knowledge-base.json"),"utf8"));
 const results=engine.search("Does my medical card or GP visit card cover dental treatment?",catalogue.records,{today:"2026-12-14"});
 assert.ok(results.some(x=>x.id==="health-dental-treatment-services-scheme-medical-card-adults"));
 const r=catalogue.records.find(x=>x.id==="health-dental-treatment-services-scheme-medical-card-adults");
 assert.match(r.content,/aged 16 or over/); assert.match(r.content,/does not itself entitle the holder to free dental treatment/); assert.match(r.content,/Principal Dental Surgeon/);
});


test("new December 2026 records are retrievable from realistic arrival questions", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const options = { today: "2026-12-15" };
  const permit = engine.search("Can I change employer on my Critical Skills Employment Permit?", catalogue.records, options);
  assert.ok(permit.some(item => item.id === "immigration-employment-permit-change-employer-gep-csep"));
  const permitRecord = permit.find(item => item.id === "immigration-employment-permit-change-employer-gep-csep");
  assert.ok(permitRecord.whatThisDoesNotEstablish.length >= 3);
  assert.ok(permitRecord.source.pinpoint.length > 0);
  const additional = engine.search("How can I get help with essential bills through an Additional Needs Payment?", catalogue.records, options);
  assert.ok(additional.some(item => item.id === "social-protection-additional-needs-payment"));
  const rent = engine.search("Can I apply for Rent Supplement after moving into private rented accommodation?", catalogue.records, options);
  assert.ok(rent.some(item => item.id === "housing-rent-supplement-eligibility-and-application"));
});


test("new non-EEA arrival records are retrievable from realistic immigration questions", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const options = { today: "2026-12-15" };

  const visa = engine.search("Do I need an Irish visa with my nationality and travel document?", catalogue.records, options);
  assert.ok(visa.some(item => item.id === "immigration-non-eea-visa-required-nationality-check"));
  const visaRecord = catalogue.records.find(item => item.id === "immigration-non-eea-visa-required-nationality-check");
  assert.match(visaRecord.content, /Article 10/);
  assert.match(visaRecord.content, /1951 Convention travel documents/);
  assert.match(visaRecord.content, /1954 Convention travel document/);
  assert.ok(visaRecord.whatThisDoesNotEstablish.length >= 5);
  assert.match(visaRecord.source.pinpoint, /Article 10/);

  const border = engine.search("What does the landing stamp at the Irish border mean and how long can I stay?", catalogue.records, options);
  assert.ok(border.some(item => item.id === "immigration-non-eea-border-entry-landing-stamp"));

  const registration = engine.search("I have permission to stay in Ireland for more than 90 days. How do I register for my IRP?", catalogue.records, options);
  assert.ok(registration.some(item => item.id === "immigration-first-time-registration-90-days"));

  const stamp = engine.search("What does Stamp 1, Stamp 2 or Stamp 4 allow me to do?", catalogue.records, options);
  assert.ok(stamp.some(item => item.id === "immigration-understand-stamp-permission-conditions"));
  const spouseStamp = engine.search("Can a spouse of a General Employment Permit holder work if they have Stamp 3?", catalogue.records, options);
  assert.ok(spouseStamp.some(item => item.id === "immigration-understand-stamp-permission-conditions"));
  const stampRecord = catalogue.records.find(item => item.id === "immigration-understand-stamp-permission-conditions");
  assert.match(stampRecord.content, /Stamp 3 ordinarily does not permit work or business/);
  assert.match(stampRecord.content, /specific ISD administrative arrangement/);
  assert.match(stampRecord.content, /Stamp 1G has distinct routes/);
  assert.match(stampRecord.content, /cannot be self-employed or operate a business/);
  assert.ok(stampRecord.whatThisDoesNotEstablish.some(limit => /does not generally allow work/.test(limit)));


  for (const id of [
    "immigration-non-eea-visa-required-nationality-check",
    "immigration-non-eea-border-entry-landing-stamp",
    "immigration-first-time-registration-90-days",
    "immigration-understand-stamp-permission-conditions"
  ]) {
    const record = catalogue.records.find(item => item.id === id);
    assert.ok(record.whatThisDoesNotEstablish.length >= 3, id + " should expose scope limits");
    assert.ok(record.source.pinpoint.length > 0, id + " should expose a source pinpoint");
  }
});


test("GEP and CSEP change-of-employer rules include written offer, safeguards and redundancy distinction", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const options = { today: "2026-12-15" };
  const change = engine.search("Can I change employer on my Critical Skills Employment Permit?", catalogue.records, options);
  assert.ok(change.some(item => item.id === "immigration-employment-permit-change-employer-gep-csep"));
  const record = catalogue.records.find(item => item.id === "immigration-employment-permit-change-employer-gep-csep");
  assert.match(record.content, /written offer of employment.*within the three months/);
  assert.match(record.content, /No Labour Market Needs Test/);
  assert.match(record.content, /must not be started before the updated permit is issued/);
  assert.match(record.content, /four weeks/);
  assert.ok(record.whatThisDoesNotEstablish.some(limit => /separate conditions and deadlines/.test(limit)));
  assert.match(record.source.pinpoint, /regulation 19/);

  const redundancy = engine.search("I have been made redundant while holding a General Employment Permit. What must I do?", catalogue.records, options);
  assert.ok(redundancy.some(item => item.id === "immigration-employment-permit-redundancy-notification-gep-csep"));
  const redundancyRecord = catalogue.records.find(item => item.id === "immigration-employment-permit-redundancy-notification-gep-csep");
  assert.match(redundancyRecord.content, /within four weeks/);
  assert.match(redundancyRecord.content, /up to six months/);
  assert.match(redundancyRecord.content, /not assume the six-month job-search period is itself an automatic extension of residence permission/);
  assert.ok(redundancyRecord.whatThisDoesNotEstablish.length >= 4);
  assert.ok(redundancyRecord.source.pinpoint.length > 0);
});


test("employment-based IRP renewal distinguishes permit validity, filing window and conditional notice", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("My Stamp 1 IRP is expiring and my employment permit is being renewed. What do I need first?", catalogue.records, { today: "2026-12-15" });
  assert.ok(results.some(item => item.id === "immigration-irp-renewal-and-employment-permit-dependency"));
  const record = catalogue.records.find(item => item.id === "immigration-irp-renewal-and-employment-permit-dependency");
  assert.match(record.content, /up to 12 weeks before/);
  assert.match(record.content, /a valid in-date employment permit must be obtained before applying to renew the IRP/);
  assert.match(record.content, /submitted a complete IRP renewal application before the IRP expiry date/);
  assert.match(record.content, /does not renew or extend the employment permit itself/);
  assert.ok(record.whatThisDoesNotEstablish.length >= 4);
  assert.ok(record.source.pinpoint.length > 0);
});

test("Stamp 4 upgrade retrieval distinguishes 21-month and 57-month employment routes", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const results = engine.search("When can I upgrade from Stamp 1 to Stamp 4 on a Critical Skills Employment Permit?", catalogue.records, { today: "2026-12-15" });
  assert.ok(results.some(item => item.id === "immigration-stamp4-upgrade-employment-permit-service-period"));
  const record = catalogue.records.find(item => item.id === "immigration-stamp4-upgrade-employment-permit-service-period");
  assert.match(record.content, /21 months/);
  assert.match(record.content, /57 months/);
  assert.match(record.content, /Employment Detail Summaries/);
  assert.ok(record.whatThisDoesNotEstablish.length >= 4);
  assert.ok(record.source.pinpoint.length > 0);
});


test("employment renewal routes distinguish GEP permit renewal from CSEP Stamp 4", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const record = catalogue.records.find(item => item.id === "immigration-irp-renewal-and-employment-permit-dependency");
  assert.match(record.content, /GEP.*within the four months/);
  assert.match(record.content, /CSEP.*apply directly to ISD for Stamp 4/);
  assert.match(record.content, /immigration permission and Irish Residence Permit \(IRP\) card up to 12 weeks before the current IRP expiry date/);
  assert.match(record.content, /does not renew or extend the employment permit itself/);
  assert.ok(record.whatThisDoesNotEstablish.length >= 4);
  const results = engine.search("When should I renew my General Employment Permit and IRP card?", catalogue.records, { today: "2026-12-15" });
  assert.ok(results.some(item => item.id === "immigration-irp-renewal-and-employment-permit-dependency"));
});

test("redundancy guidance explains DRP permission when immigration permission expires during six months", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const record = catalogue.records.find(item => item.id === "immigration-employment-permit-redundancy-notification-gep-csep");
  assert.match(record.content, /permission expires during the six-month period/);
  assert.match(record.content, /Domestic Residence and Permissions/);
  assert.match(record.content, /remained in the State since losing the job/);
  assert.match(record.content, /changed to a different immigration stamp/);
  assert.ok(record.whatThisDoesNotEstablish.some(limit => /not automatically an extension/.test(limit)));
});

test("GEP and CSEP cessation cancellation is separate from redundancy and residence permission", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const record = catalogue.records.find(item => item.id === "immigration-employment-permit-cessation-cancellation-gep-csep");
  assert.match(record.content, /for any reason/);
  assert.match(record.content, /within four weeks/);
  assert.match(record.content, /marked cancelled and is no longer valid/);
  assert.match(record.content, /not limited to redundancy/);
  assert.ok(record.whatThisDoesNotEstablish.some(limit => /every kind of Irish immigration permission/.test(limit)));
  const results = engine.search("I resigned from my job while holding a General Employment Permit. Is my permit still valid?", catalogue.records, { today: "2026-12-15" });
  assert.ok(results.some(item => item.id === "immigration-employment-permit-cessation-cancellation-gep-csep"));
});


test("GEP change-of-circumstances and transfer-of-undertaking rules are separately retrievable", () => {
  const fs = require("node:fs"), path = require("node:path");
  const catalogue = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/knowledge-base.json"), "utf8"));
  const record = catalogue.records.find(item => item.id === "immigration-gep-change-terms-short-time-transfer-undertaking");
  assert.match(record.content, /short-time working/);
  assert.match(record.content, /terms and conditions/);
  assert.match(record.content, /Transfer of Undertaking Form/);
  assert.match(record.content, /job description and work location/);
  assert.match(record.content, /failure to notify DETE of a transfer may affect a renewal application/);
  assert.ok(record.whatThisDoesNotEstablish.length >= 4);
  assert.ok(record.source.pinpoint.length > 0);
  const results = engine.search("My employer has put me on short-time working while I have a General Employment Permit. Do I need to tell DETE?", catalogue.records, { today: "2026-12-15" });
  assert.ok(results.some(item => item.id === "immigration-gep-change-terms-short-time-transfer-undertaking"));
});
