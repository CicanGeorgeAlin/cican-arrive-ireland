const test = require("node:test");
const assert = require("node:assert/strict");
const characters = require("../cican-character-system.js");

test("the roster contains the host, visitor and five specialist roles", () => {
  assert.equal(characters.roster.length, 7);
  assert.deepEqual(characters.roster.map(item => item.id), ["cican", "arrival", "garda", "council", "work", "health", "rights"]);
});

test("specialist routing selects the relevant public-service character", () => {
  assert.equal(characters.getSpecialistForTopic("Garda reporting a crime").id, "garda");
  assert.equal(characters.getSpecialistForTopic("Dublin City Council housing services").id, "council");
  assert.equal(characters.getSpecialistForTopic("employment rights and PAYE tax").id, "work");
  assert.equal(characters.getSpecialistForTopic("GP and medical card").id, "health");
  assert.equal(characters.getSpecialistForTopic("immigration residence permission").id, "rights");
  assert.equal(characters.getSpecialistForTopic("Can I get a refund for faulty goods?").id, "rights");
  assert.equal(characters.getSpecialistForTopic("How can I request a copy of my personal data?").id, "rights");
  assert.equal(characters.getSpecialistForTopic("How do I apply for Child Benefit?").id, "health");
  assert.equal(characters.getSpecialistForTopic("Do I need a PPS Number?").id, "work");
  assert.equal(characters.getSpecialistForTopic("What is the Habitual Residence Condition?").id, "work");
  assert.equal(characters.getSpecialistForTopic("How do I apply for an Additional Needs Payment?").id, "work");
  assert.equal(characters.getSpecialistForTopic("Can I get Rent Supplement?").id, "council");
  assert.equal(characters.getSpecialistForTopic("How do PRSI contributions work?").id, "work");
  assert.equal(characters.getSpecialistForTopic("unclassified question"), null);
});

test("visitor avatar preference is safe, optional and stored locally", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value) };
  assert.equal(characters.getSavedAvatar(storage), "man");
  assert.equal(characters.saveAvatar("man", storage), "man");
  assert.equal(characters.getSavedAvatar(storage), "man");
  assert.equal(characters.saveAvatar("other", storage), "woman");
  assert.equal(characters.getSavedAvatar(storage), "woman");
});


test("medicine schemes and patient consent route to Health & Family", () => {
  assert.equal(characters.getSpecialistForTopic("Drugs Payment Scheme monthly cap").id, "health");
  assert.equal(characters.getSpecialistForTopic("Long-Term Illness Scheme medicines").id, "health");
  assert.equal(characters.getSpecialistForTopic("medical card prescription charges").id, "health");
  assert.equal(characters.getSpecialistForTopic("Can my next of kin consent to medical treatment for me?").id, "health");
});

