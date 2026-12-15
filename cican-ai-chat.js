(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const arrivalMode = $("arrival-mode-button");
  const askMode = $("ask-ai-mode-button");
  const arrivalPanel = $("arrival-mode-panel");
  const askPanel = $("ask-ai-panel");
  const conversation = $("ai-conversation");
  const form = $("ai-chat-input-form");
  const input = $("ai-chat-input");
  const send = $("ai-send-button");
  const status = $("ai-chat-status");
  const clear = $("ai-clear-button");
  if (!arrivalMode || !askMode || !arrivalPanel || !askPanel || !conversation || !form || !input || !send) return;

  const engine = window.CICAN_AI_ENGINE;
  const characters = window.CICAN_CHARACTER_SYSTEM;
  let records = [];
  let lastQuestion = "";
  const portrait = {
    cican: "./assets/cican.jpg",
    arrival: visitorPortrait(),
    garda: "./assets/characters/garda-guide.svg",
    council: "./assets/characters/council-guide.svg",
    work: "./assets/characters/work-money-guide.svg",
    health: "./assets/characters/health-family-guide.svg",
    rights: "./assets/characters/rights-justice-guide.svg"
  };
  function visitorPortrait() {
    try {
      return localStorage.getItem("cican-arrival-visitor-avatar-v1") === "woman"
        ? "./assets/characters/arrival-woman.svg" : "./assets/characters/arrival-man.svg";
    } catch (_) { return "./assets/characters/arrival-man.svg"; }
  }
  function setMode(mode) {
    const ask = mode === "ask";
    arrivalPanel.hidden = ask;
    askPanel.hidden = !ask;
    arrivalMode.setAttribute("aria-pressed", String(!ask));
    askMode.setAttribute("aria-pressed", String(ask));
    if (ask) input.focus();
  }
  arrivalMode.addEventListener("click", () => setMode("arrival"));
  askMode.addEventListener("click", () => setMode("ask"));

  function addMessage(characterId, text, isUser) {
    const row = document.createElement("div");
    row.className = "ai-message-row" + (isUser ? " ai-user-row" : "");
    const avatar = document.createElement("div");
    avatar.className = "ai-portrait ai-portrait-" + characterId;
    avatar.style.backgroundImage = 'url("' + (characterId === "arrival" ? visitorPortrait() : portrait[characterId] || portrait.cican) + '")';
    avatar.setAttribute("role", "img");
    avatar.setAttribute("aria-label", isUser ? "Your selected visitor character" : (characters && characters.roster.find(item => item.id === characterId)?.name || "CICAN"));
    const bubble = document.createElement("div");
    bubble.className = "ai-message" + (isUser ? " ai-user-message" : "");
    const label = document.createElement("strong");
    label.textContent = isUser ? "You" : (characters && characters.roster.find(item => item.id === characterId)?.name || "CICAN");
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    bubble.append(label, paragraph);
    if (isUser) row.append(bubble, avatar);
    else row.append(avatar, bubble);
    conversation.append(row);
    conversation.scrollTop = conversation.scrollHeight;
    return row;
  }
  function addEvidenceCards(results) {
    results.forEach(result => {
      const card = document.createElement("article");
      card.className = "ai-evidence-card";
      const heading = document.createElement("h3");
      heading.textContent = result.title;
      const summary = document.createElement("p");
      summary.textContent = result.summary;
      const source = document.createElement("a");
      source.href = result.source.url;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = "Open " + result.source.title + " ↗";
      const pinpoint = document.createElement("p");
      pinpoint.className = "ai-evidence-pinpoint";
      pinpoint.textContent = result.source.pinpoint ? "Relevant source sections: " + result.source.pinpoint : "";
      const metadata = document.createElement("small");
      metadata.textContent = result.source.publisher + " · " + result.source.sourceType.replace(/_/g, " ") + " · Checked " + result.checkedAt + " · Review due " + result.reviewDue + " · Editorial check: " + result.reviewedBy + " (not legal-professional approval)";
      card.append(heading, summary, source);
      if (pinpoint.textContent) card.append(pinpoint);
      card.append(metadata);
      if (Array.isArray(result.whatThisDoesNotEstablish) && result.whatThisDoesNotEstablish.length) {
        const limits = document.createElement("details");
        limits.className = "ai-evidence-limits";
        const label = document.createElement("summary");
        label.textContent = "Important limits — what this source does not establish";
        const list = document.createElement("ul");
        result.whatThisDoesNotEstablish.forEach(item => {
          const entry = document.createElement("li");
          entry.textContent = item;
          list.append(entry);
        });
        limits.append(label, list);
        card.append(limits);
      }
      conversation.append(card);
    });
  }
  function addWelcome() {
    conversation.replaceChildren();
    addMessage("cican", "Welcome to Ask CICAN AI. Tell me what you need help with. I'll identify the relevant specialist and search only reviewed, in-date information.");
  }
  function isFollowUpQuestion(query) {
    const words = query.split(/\s+/).filter(Boolean).length;
    return words <= 7 && /^(and\b|what about\b|how about\b|what if\b|does that\b|is that\b|how long\b|what happens if\b|is it\b|are they\b|will that\b)/i.test(query);
  }
  function askQuestion(question) {
    const query = String(question || "").trim();
    if (!query) return;
    addMessage("arrival", query, true);
    input.value = "";
    send.disabled = true;
    const searchQuery = lastQuestion && isFollowUpQuestion(query) ? lastQuestion + " " + query : query;
    const specialist = characters && characters.getSpecialistForTopic(searchQuery);
    if (!specialist) {
      addMessage("cican", "I want to bring in the right person rather than guess. Is your question mainly about local council services, work and tax, health and family, Garda procedures, or legal rights?");
      status.textContent = "Choose a topic or add one detail so CICAN can route your question.";
      send.disabled = false;
      input.focus();
      return;
    }
    addMessage("cican", "This sounds like a " + specialist.role.toLowerCase() + " question. I'm bringing in the " + specialist.name + " to help us find the right information.");
    lastQuestion = searchQuery;
    const results = engine ? engine.search(searchQuery, records) : [];
    const reply = engine ? engine.buildEvidenceReply(searchQuery, results) : {
      status: "not_found",
      text: "The evidence search is temporarily unavailable. I don't want to guess about Irish law or public services.",
      sources: []
    };
    if (reply.status === "evidence_found") {
      addMessage(specialist.id, reply.text);
      addEvidenceCards(reply.sources);
      status.textContent = "Evidence found. Open the original source and check its scope before acting.";
    } else {
      addMessage(specialist.id, "I can help direct this topic, but the reviewed evidence library for this area is still being built. I won't invent an answer or pretend this is an official department response. Please check the responsible official service or a qualified adviser while this topic is reviewed.");
      status.textContent = "No reviewed, in-date CICAN evidence is available for this question yet.";
    }
    conversation.scrollTop = conversation.scrollHeight;
    input.focus();
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    askQuestion(input.value);
  });
  input.addEventListener("input", () => { send.disabled = !input.value.trim(); });
  document.querySelectorAll("[data-ai-query]").forEach(button => {
    button.addEventListener("click", () => askQuestion(button.dataset.aiQuery));
  });
  if (clear) clear.addEventListener("click", () => {
    lastQuestion = "";
    addWelcome();
    status.textContent = "Conversation cleared. Ask another question when you're ready.";
    input.value = "";
    send.disabled = true;
    input.focus();
  });
  window.addEventListener("cican:visitor-avatar-change", () => {
    portrait.arrival = visitorPortrait();
  });
  addWelcome();
  fetch("./data/knowledge-base.json")
    .then(response => {
      if (!response.ok) throw new Error("Knowledge catalogue unavailable");
      return response.json();
    })
    .then(data => {
      records = Array.isArray(data.records) ? data.records : [];
      status.textContent = records.filter(record => record.status === "reviewed").length
        ? "Evidence search · reviewed records only."
        : "Evidence search preview · the reviewed evidence library is still being built. No legal answer will be guessed.";
    })
    .catch(() => {
      status.textContent = "The evidence catalogue could not be loaded. No answer will be generated.";
    });
})();
