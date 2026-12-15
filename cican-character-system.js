(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CICAN_CHARACTER_SYSTEM = api;
  if (typeof document !== "undefined") api.mount(document);
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const STORAGE_KEY = "cican-arrival-visitor-avatar-v1";
  const roster = [
    { id: "cican", name: "CICAN", role: "Host & arrival guide", description: "Welcomes visitors, explains the journey and coordinates the conversation.", avatar: "../assets/cican.jpg", always: true },
    { id: "arrival", name: "New Arrival", role: "The visitor", description: "The person asking questions and exploring real-life situations.", avatar: "arrival-woman.svg", selectable: true },
    { id: "garda", name: "Garda Guide", role: "Policing & public safety", description: "Fictional educational character for Garda procedures and safety signposting.", avatar: "garda-guide.svg" },
    { id: "council", name: "Council & Community Guide", role: "Local authority services", description: "Housing services, local services, planning, libraries and community support.", avatar: "council-guide.svg" },
    { id: "work", name: "Work & Money Guide", role: "Employment & public finances", description: "Workplace rights, Revenue, tax and social-protection information.", avatar: "work-money-guide.svg" },
    { id: "health", name: "Health & Family Guide", role: "Health, children & education", description: "Healthcare access, family services, schools and child-related information.", avatar: "health-family-guide.svg" },
    { id: "rights", name: "Rights & Justice Guide", role: "Law, rights & complaints", description: "Courts, legal aid, immigration rights, consumer rights and dispute pathways.", avatar: "rights-justice-guide.svg" }
  ];
  const specialists = [
    { id: "garda", patterns: /garda|police|policing|crime|emergency|safety|report a crime/ },
    { id: "council", patterns: /council|local authority|housing|homeless|rent|tenan|deposit|landlord|tenant|notice of termination|eviction|planning|waste|bin collection|library|community/ },
    { id: "work", patterns: /work|job|employment|salary|wage|payslip|annual leave|holiday pay|public holiday|working hours|breaks|rest period|revenue|tax|paye|social welfare|jobseeker|carer|disability allowance|additional needs payment|rent supplement|supplementary welfare|community welfare|social protection|prsi|habitual residence condition|pps/ },
    { id: "health", patterns: /health|doctor|gp|hospital|medical card|prescription|pharmacy|medicine|medicines|drugs payment scheme|long term illness|consent|next of kin|medical treatment|treatment decision|patient rights|emergency department|injury unit|out of hours|triage|hospital appointment|cancel appointment|waiting list|emergency supply|pharmacist prescribe|common conditions service|generic medicine|foreign prescription|maternity|pregnan|antenatal|postnatal|obstetrician|child benefit|maternity benefit|paternity benefit|parent benefit|family payment|child|children|school|education|family|guardian/ },
    { id: "rights", patterns: /court|solicitor|law|legal|immigration|visa|residence|rights|complaint|consumer|faulty goods|faulty product|refund|repair|replacement|data protection|privacy|personal data|subject access|access request|gdpr|appeal|eu|eea|swiss|free movement/ }
  ];
  function getSpecialistForTopic(topic) {
    const value = String(topic || "").toLocaleLowerCase();
    const match = specialists.find(item => item.patterns.test(value));
    return match ? roster.find(item => item.id === match.id) : null;
  }
  function getSavedAvatar(storage) {
    try {
      const value = storage && storage.getItem(STORAGE_KEY);
      return value === "man" || value === "woman" ? value : "man";
    } catch (_) { return "man"; }
  }
  function saveAvatar(value, storage) {
    const safe = value === "man" ? "man" : "woman";
    try { if (storage) storage.setItem(STORAGE_KEY, safe); } catch (_) {}
    return safe;
  }
  function mount(doc) {
    const grid = doc.getElementById("cast-grid");
    if (!grid) return;
    let storage = null;
    try { storage = doc.defaultView && doc.defaultView.localStorage; } catch (_) {}
    let selected = getSavedAvatar(storage);
    const avatarPath = (id) => id === "arrival" ? "./assets/characters/arrival-" + selected + ".svg"
      : id === "cican" ? "./assets/cican.jpg" : "./assets/characters/" + roster.find(item => item.id === id).avatar;
    function render() {
      grid.replaceChildren();
      roster.forEach(item => {
        const card = doc.createElement("article");
        card.className = "cast-card";
        const avatar = doc.createElement("div");
        avatar.className = "crew-avatar crew-avatar-" + item.id;
        avatar.style.backgroundImage = 'url("' + avatarPath(item.id) + '")';
        avatar.setAttribute("role", "img");
        avatar.setAttribute("aria-label", item.name + " portrait");
        const name = doc.createElement("strong");
        name.textContent = item.name;
        const role = doc.createElement("small");
        role.textContent = item.role;
        card.append(avatar, name, role);
        card.title = item.description;
        grid.append(card);
      });
      const arrival = grid.querySelector(".crew-avatar-arrival");
      if (arrival) arrival.dataset.avatar = selected;
    }
    const controls = doc.getElementById("visitor-avatar-choice");
    if (controls) {
      controls.querySelectorAll("[data-visitor-avatar]").forEach(button => {
        const value = button.dataset.visitorAvatar;
        button.setAttribute("aria-pressed", String(value === selected));
        button.addEventListener("click", () => {
          selected = saveAvatar(value, storage);
          controls.querySelectorAll("[data-visitor-avatar]").forEach(option => option.setAttribute("aria-pressed", String(option.dataset.visitorAvatar === selected)));
          render();
          if (doc.defaultView) doc.defaultView.dispatchEvent(new doc.defaultView.CustomEvent("cican:visitor-avatar-change", { detail: { avatar: selected } }));
        });
      });
    }
    render();
  }
  return { roster, getSpecialistForTopic, getSavedAvatar, saveAvatar, mount, STORAGE_KEY };
});
