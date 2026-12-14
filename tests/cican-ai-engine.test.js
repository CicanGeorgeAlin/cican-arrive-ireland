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
