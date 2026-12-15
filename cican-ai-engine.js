(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.CICAN_AI_ENGINE = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const STOP_WORDS = new Set([
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do",
    "for", "from", "how", "i", "in", "is", "it", "me", "my", "of", "on",
    "or", "the", "to", "what", "when", "where", "which", "who", "with",
    "you", "your", "ireland", "irish"
  ]);

  function normalise(value) {
    return String(value || "")
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  function tokens(value) {
    return [...new Set(normalise(value).split(" ").filter(token => token.length > 1 && !STOP_WORDS.has(token)))];
  }

  function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00.000Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function isEligible(record, today) {
    if (!record || record.status !== "reviewed") return false;
    if (!validDate(record.checkedAt) || !validDate(record.reviewDue)) return false;
    if (record.reviewDue < today || record.checkedAt > today) return false;
    if (!record.source || typeof record.source.url !== "string" || !record.source.url.startsWith("https://")) return false;
    if (!record.source.title || !record.source.publisher || !record.source.sourceType || !record.title || !record.plainLanguageSummary || !record.reviewedBy) return false;
    if (record.supersededBy) return false;
    return true;
  }

  function scoreRecord(record, queryTokens, phrase) {
    const title = tokens(record.title);
    const topics = tokens([record.domain, ...(record.topics || [])].join(" "));
    const summary = tokens(record.plainLanguageSummary);
    const content = tokens(record.content);
    const sourceTitle = tokens(record.source && record.source.title);
    let score = 0;
    const matched = [];

    for (const token of queryTokens) {
      let weight = 0;
      if (title.includes(token)) weight = Math.max(weight, 6);
      if (topics.includes(token)) weight = Math.max(weight, 4);
      if (summary.includes(token)) weight = Math.max(weight, 3);
      if (content.includes(token)) weight = Math.max(weight, 1);
      if (sourceTitle.includes(token)) weight = Math.max(weight, 1);
      if (weight > 0) {
        score += weight;
        matched.push(token);
      }
    }

    const normalTitle = normalise(record.title);
    const normalSummary = normalise(record.plainLanguageSummary);
    if (phrase.length >= 5 && normalTitle.includes(phrase)) score += 5;
    else if (phrase.length >= 5 && normalSummary.includes(phrase)) score += 2;

    return { score, matchedTerms: matched };
  }

  function search(query, records, options) {
    const settings = options || {};
    const today = settings.today || new Date().toISOString().slice(0, 10);
    const minimumScore = Number.isFinite(settings.minimumScore) ? settings.minimumScore : 3;
    const limit = Number.isInteger(settings.limit) ? Math.max(1, Math.min(settings.limit, 10)) : 5;
    const queryTokens = tokens(query);
    const phrase = normalise(query);

    if (!queryTokens.length || !Array.isArray(records)) return [];

    return records
      .filter(record => isEligible(record, today))
      .map(record => {
        const result = scoreRecord(record, queryTokens, phrase);
        return { record, score: result.score, matchedTerms: result.matchedTerms };
      })
      .filter(result => result.score >= minimumScore && result.matchedTerms.length > 0)
      .sort((a, b) => b.score - a.score || a.record.id.localeCompare(b.record.id))
      .slice(0, limit)
      .map(result => ({
        id: result.record.id,
        title: result.record.title,
        domain: result.record.domain,
        summary: result.record.plainLanguageSummary,
        source: {
          title: result.record.source.title,
          publisher: result.record.source.publisher,
          sourceType: result.record.source.sourceType,
          url: result.record.source.url,
          pinpoint: result.record.source.pinpoint || ""
        },
        whatThisDoesNotEstablish: Array.isArray(result.record.whatThisDoesNotEstablish) ? result.record.whatThisDoesNotEstablish.slice() : [],
        checkedAt: result.record.checkedAt,
        reviewDue: result.record.reviewDue,
        reviewedBy: result.record.reviewedBy,
        matchedTerms: result.matchedTerms,
        relevanceScore: result.score
      }));
  }

  function buildEvidenceReply(query, results) {
    if (!Array.isArray(results) || results.length === 0) {
      return {
        status: "not_found",
        text: "I could not find a reviewed, in-date CICAN source that safely answers that question. I don't want to guess about Irish law. Try a more specific question, or check the responsible official service or a qualified adviser.",
        sources: []
      };
    }

    return {
      status: "evidence_found",
      text: "I found reviewed CICAN information that may help with your question. Please read the source details and check the original publication before acting. This is information, not an individual legal assessment.",
      sources: results
    };
  }

  return Object.freeze({ normalise, tokens, isEligible, search, buildEvidenceReply });
});
