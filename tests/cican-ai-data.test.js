const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

test("CICAN AI knowledge schema is a strict, versioned record contract", () => {
  const schema = readJson("data/knowledge-record.schema.json");
  assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.equal(schema.additionalProperties, false);
  for (const field of ["id", "domain", "title", "plainLanguageSummary", "content", "source", "status", "checkedAt", "reviewDue"]) {
    assert.ok(schema.required.includes(field), "required knowledge field: " + field);
  }
  assert.deepEqual(schema.properties.status.enum, ["draft", "in_review", "reviewed", "expired", "superseded"]);
  assert.ok(schema.properties.source.properties.url.pattern.startsWith("^https://"));
});

test("CICAN AI initial scope covers all declared everyday-law domains", () => {
  const registry = readJson("data/knowledge-domains.json");
  assert.equal(registry.domains.length, 13);
  const ids = registry.domains.map((domain) => domain.id);
  assert.equal(ids.length, new Set(ids).size, "domain IDs must be unique");
  for (const domain of registry.domains) {
    assert.ok(domain.name && domain.topics.length > 0, domain.id + " needs a name and topics");
    assert.ok(domain.sourceStartingPoints.length > 0, domain.id + " needs source discovery starting points");
    for (const source of domain.sourceStartingPoints) {
      assert.ok(source.url.startsWith("https://"), domain.id + " source must use HTTPS");
      assert.equal(source.status, "needs-review", "source discovery must not imply legal verification");
    }
  }
});

test("CICAN AI plan preserves retrieval-first and no-unreviewed-answer rules", () => {
  const plan = fs.readFileSync(path.join(root, "docs/CICAN_AI_IMPLEMENTATION_PLAN.md"), "utf8");
  assert.match(plan, /retrieval-first/i);
  assert.match(plan, /unreviewed, expired and superseded records are excluded automatically/i);
  assert.match(plan, /Never place API credentials in public JavaScript/);
  assert.match(plan, /existing arrival guide/i);
});

test("published knowledge records are unique, attributed and traceable", () => {
  const registry = readJson("data/knowledge-domains.json");
  const catalogue = readJson("data/knowledge-base.json");
  assert.ok(catalogue.records.length >= 19);
  const domainIds = new Set(registry.domains.map(domain => domain.id));
  const recordIds = catalogue.records.map(record => record.id);
  assert.equal(recordIds.length, new Set(recordIds).size, "record IDs must be unique");
  for (const record of catalogue.records) {
    assert.ok(domainIds.has(record.domain), record.id + " must use a registered domain");
    assert.equal(record.status, "reviewed", record.id + " must have an explicit publication state");
    assert.match(record.source.url, /^https:\/\//);
    assert.ok(record.source.title && record.source.publisher && record.source.sourceType);
    assert.ok(record.reviewedBy.includes("AI-assisted"), record.id + " must disclose AI-assisted source review");
    assert.ok(record.checkedAt && record.reviewDue > record.checkedAt);
    assert.ok(record.plainLanguageSummary.length >= 20 && record.content.length >= 20);
  }
});
