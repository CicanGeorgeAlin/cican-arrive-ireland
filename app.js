(() => {
  const $ = (id) => document.getElementById(id);
  const t = (value) => window.CICAN_I18N ? window.CICAN_I18N.t(value) : value;
  const conversation = $("conversation");
  const input = $("chat-input");
  const send = $("send-button");
  const mic = $("mic-button");
  const voiceStatus = $("voice-status");
  const progressWrap = $("progress-wrap");
  const progressBar = $("progress-bar");
  const progressCount = $("progress-count");
  const voiceLanguage = $("voice-language");
  const soundToggle = $("sound-toggle");
  const SAVED_PLAN_KEY = "cican-arrive-plan-v1";

  function savedVisitorCharacter() {
    try { return localStorage.getItem("cican-arrival-visitor-avatar-v1") === "man" ? "tourist-green" : "tourist-yellow"; }
    catch (_) { return "tourist-yellow"; }
  }
  const state = { pathway: null, purpose: null, arrived: null, accommodation: null, work: null, permission: null, duration: null, familyPlan: null, sponsorStatus: null, familyRelationship: null, children: null, childSituation: null, childUnder8: null, tourist: savedVisitorCharacter(), step: 0 };
  window.addEventListener("cican:visitor-avatar-change", event => {
    state.tourist = event.detail && event.detail.avatar === "man" ? "tourist-green" : "tourist-yellow";
  });
  let recognition = null;
  let speakReplies = false;
  let activeOptions = [];
  let activeOptionCallback = null;
  let activeOptionsWrap = null;

  const steps = [
    { key: "purpose", prompt: "What's bringing you to Ireland? ☘️", sub: "No wrong answers. Well, unless it's to steal all the teabags. 🫖", options: [["💼","Work"],["📚","Study"],["❤️","Join family"],["🧳","Something else"]] },
    { key: "arrived", prompt: "Have you landed already, or are you planning your big Irish entrance? ✈️", options: [["🛬","I've arrived"],["🗓️","Arriving soon"],["🏡","I've been here a while"]] },
    { key: "accommodation", prompt: "And where will you be resting your head? 🏠", options: [["🏨","Temporary accommodation"],["🏠","I have a place"],["🔎","Still looking"]] },
    { key: "work", prompt: "What's the work situation? 💼", options: [["✅","I have a job"],["🔍","Looking for work"],["🎓","Not working / studying"],["🤔","Not sure yet"]] }
  ];

  function addMessage(text, who = "bot", character = "cican") {
    const row = document.createElement("div");
    row.className = who === "user" ? "message-row user-row" : "message-row";
    const bubble = document.createElement("div");
    bubble.className = "message " + (who === "user" ? "user-message" : "bot-message");
    const p = document.createElement("p");
    p.dataset.i18n = text;
    p.textContent = t(text);
    bubble.appendChild(p);
    const avatar = document.createElement("div");
    if (character === "tourist-green" || character === "tourist-yellow") character = state.tourist || character;
    avatar.className = "character-avatar " + character + (who === "user" ? " user-avatar" : " bot-avatar");
    avatar.setAttribute("role", "img");
    avatar.setAttribute("aria-label", ({ cican: "CICAN guide", "tourist-green": "New arrival", garda: "Fictional Garda information guide" })[character] || "CICAN ARRIVAL DUBLIN character");
    if (who === "user") row.append(bubble, avatar);
    else row.append(avatar, bubble);
    conversation.appendChild(row);
    conversation.scrollTop = conversation.scrollHeight;
    if (who === "bot" && speakReplies) speak(t(text));
  }

  function chooseOption(label) {
    if (activeOptionsWrap) activeOptionsWrap.remove();
    addMessage(label, "user", state.tourist || "tourist-green");
    const callback = activeOptionCallback;
    activeOptions = [];
    activeOptionCallback = null;
    activeOptionsWrap = null;
    if (callback) callback(label);
    const nextFocus = activeOptionsWrap
      ? activeOptionsWrap.querySelector("button")
      : conversation.querySelector(".restart-button");
    if (nextFocus) nextFocus.focus();
  }

  function addOptions(options, callback) {
    const wrap = document.createElement("div");
    wrap.className = "option-list";
    activeOptions = options;
    activeOptionCallback = callback;
    activeOptionsWrap = wrap;
    options.forEach(([emoji, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option-button";
      button.dataset.i18n = label;
      button.dataset.i18nPrefix = emoji + " ";
      button.textContent = emoji + " " + t(label);
      button.addEventListener("click", () => chooseOption(label));
      wrap.appendChild(button);
    });
    conversation.appendChild(wrap);
    conversation.scrollTop = conversation.scrollHeight;
  }

  function journeySteps() {
    const shared = [...steps];
    if (state.pathway === "non-eu") {
      shared.push(
        { key: "duration", prompt: "Are you planning to stay in Ireland for more than 90 days? 📅", options: [["🗓️","Yes, more than 90 days"],["🧳","90 days or less"],["🤔","I'm not sure"]] }
      );
      if (state.duration === "Yes, more than 90 days" || state.duration === "I'm not sure") {
        shared.push(
          { key: "permission", prompt: "Have you already been granted permission to remain in Ireland? 🛂", options: [["✅","Yes, I have permission"],["⏳","Not yet / still checking"],["🤔","I'm not sure"]] }
        );
      }
    } else if (state.pathway === "eu") {
      shared.push(
        { key: "duration", prompt: "How long do you expect to stay in Ireland? 📅", options: [["🧳","Up to 3 months"],["🏡","More than 3 months"],["🤔","I'm not sure"]] }
      );
    }
    if (state.purpose === "Join family") {
      shared.push(
        { key: "familyPlan", prompt: "What's your family situation? ❤️", options: [["🤝","I'm joining family already in Ireland"],["👨‍👩‍👧","We're arriving together"],["✈️","My family will join me later"],["🤔","I'm not sure yet"]] },
        ...(state.familyPlan === "I'm joining family already in Ireland" ? [{ key: "sponsorStatus", prompt: "Which description best fits the person you're joining? This helps us find official guidance; it does not decide eligibility. 🧭", options: [["🇮🇪","An Irish citizen"],["🇪🇺","An EU / EEA / Swiss citizen"],["🇬🇧","A UK citizen"],["🛂","A non-EU citizen with Irish residence permission"],["🕊️","A person granted international protection"],["🤔","I'm not sure"]] }] : []),
        ...(state.familyPlan === "I'm joining family already in Ireland" ? [{ key: "familyRelationship", prompt: "Which family relationship best describes you? Choose the closest option; this is only to find the right official guidance. ❤️", options: [["💍","Spouse or civil partner"],["❤️","De facto partner"],["🧒","Child under 18"],["🧑","Adult child who may be dependent"],["👵","Dependent parent"],["👪","Another family member"],["🤔","I'm not sure"]] }] : []),
        { key: "children", prompt: "Are any children moving with you or joining you? 🧒", options: [["👧","Yes, children are involved"],["👤","No children"],["🤔","I'd rather not say"]] },
        ...(state.children === "Yes, children are involved" ? [{ key: "childSituation", prompt: "Which best describes the child's arrival situation? No names or personal details needed. 🧒", options: [["🧳","The child is arriving with me"],["✈️","The child will join me later"],["🏡","I'm joining a child already in Ireland"],["🤔","I'm not sure / prefer not to say"]] }] : []),
        ...(state.children === "Yes, children are involved" ? [{ key: "childUnder8", prompt: "Does this include a child under 8? No names or dates of birth needed. 🩺", options: [["🧒","Yes, a child is under 8"],["👦","No, all children are 8 or older"],["🤔","I'm not sure / prefer not to say"]] }] : [])
      );
    }
    return shared;
  }

  function updateProgress() {
    const total = journeySteps().length;
    progressWrap.hidden = false;
    progressCount.textContent = Math.min(state.step + 1, total) + " / " + total;
    progressBar.style.width = (state.step / total * 100) + "%";
  }

  function startPathway(path) {
    state.pathway = path;
    state.tourist = savedVisitorCharacter();
    $("entry-choices").remove();
    addMessage(path === "eu" ? "EU / EEA / Swiss citizen 🇪🇺" : path === "cta" ? "Irish or UK citizen 🇮🇪" : "Non-EU citizen 🌍", "user", state.tourist);
    addMessage(path === "eu"
      ? "Lovely! Your European route has its own rules. You generally don't need an Irish employment permit, but we'll point you to the right residence and practical steps. No leprechaun paperwork required. 🍀"
      : path === "cta" ? "Welcome! 🇮🇪 Irish and UK citizens have rights under the Common Travel Area. We'll show you the practical steps and explain that family members who are not Irish or UK citizens may need a separate route."
      : "Welcome! 🌍 Your route depends on your nationality and Irish immigration permission. We'll help you check the right official steps — no guessing games with immigration rules.");
    addMessage("I'll be your host — I'll ask the questions, keep the paperwork jokes coming, and make sure we don't miss a step. Our new-arrival companion will share practical questions many people have. The Garda information checkpoint will step in only when an official rule or safety point needs highlighting. ☘️");
    askStep(0);
  }

  function askStep(index) {
    state.step = index;
    updateProgress();
    const currentSteps = journeySteps();
    if (index >= currentSteps.length) return showRoadmap();
    const step = currentSteps[index];
    const speaker = "cican";
    addMessage(step.prompt + (step.sub ? " " + step.sub : ""), "bot", speaker);
    addOptions(step.options, (answer) => {
      state[step.key] = answer;
      const reaction = ({
        purpose: answer === "Work" ? "Great — we'll keep employment steps in view. 💼" : answer === "Study" ? "Lovely! We'll include the study signposts that may matter. 📚" : answer === "Join family" ? "Family journeys can have their own rules, so we'll keep the guidance careful. ❤️" : "No problem — we'll keep the next steps general and practical. 🧭",
        arrived: answer === "I've arrived" ? "Welcome to Ireland! Let's get you oriented. 🇮🇪" : answer === "Arriving soon" ? "A little preparation can make arrival day easier. ✈️" : "Then let's check the practical things that may still be on your list. ☘️",
        accommodation: answer === "Still looking" ? "House-hunting can be a sport of its own. We'll add safe-search signposting. 🏡" : "Good to know — we'll include the right housing information. 🏠",
        work: answer === "I have a job" ? "Brilliant — we'll add the Revenue starting-a-job information. 💶" : answer === "Looking for work" ? "We'll keep the job and permission checks clear. 🔎" : "Got it — we'll leave out steps that don't apply yet. 😊",
        duration: "Thanks — the length of stay can change which official guidance matters. 📅",
        permission: answer === "Yes, I have permission" ? "Good — check the conditions written on your permission before making plans. 🛂" : "That's important to clarify with the official service before relying on any assumptions. 🧭",
        familyPlan: answer === "I'm joining family already in Ireland" ? "We'll help you find the route that matches the person you're joining. Their status matters. ❤️" : answer === "We're arriving together" ? "Welcome, team Ireland! We'll add practical family and child signposts where relevant. 👨‍👩‍👧" : answer === "My family will join me later" ? "We'll keep the family joining process visible, but remember permission is never automatic. ✈️" : "That's okay — the official family route pages will help you compare the possibilities. 🧭",
        children: answer === "Yes, children are involved" ? "We'll add school, healthcare and family support signposts. Every child deserves a smooth start. 🎒" : answer === "No children" ? "Got it — we'll keep the checklist focused on your family situation. 😊" : "No problem. You can still use the general family information whenever you need it. ❤️"
      })[step.key];
      addMessage(reaction, "bot", "cican");
      const arrivalDialogue = ({
        purpose: answer === "Work" ? t("A job is exciting — but I had questions about PPS Numbers and starting work! 💼") : answer === "Study" ? "I want to know what I should arrange before my course begins. 📚" : answer === "Join family" ? "I want to make sure I am following the right route for my family. ❤️" : "I am still figuring things out. It is helpful to take this one step at a time. 😊",
        arrived: answer === "I have arrived" ? "There is a lot to organise on the first days — transport, somewhere to stay and a phone. 🚌" : answer === "Arriving soon" ? "I will keep my travel documents and first address details easy to find. ✈️" : "Even after settling in, I may still have a few things to sort out. ☘️",
        accommodation: answer === "Still looking" ? "How can I spot a rental scam before I send money or a deposit? 🏡" : answer === "Temporary accommodation" ? "I will keep my booking confirmation and check-in details handy. 🧳" : "I have an address, but I may need different proof for different services. 🏠",
        work: answer === "I have a job" ? "What should I do about tax and payroll before my first payday? 💶" : answer === "Looking for work" ? "I need to check whether my immigration route allows me to work. 🔎" : "Good to know — I can focus on the steps that apply to me. 😊",
        duration: "I had not realised the length of my stay could change which rules apply. 📅",
        permission: "I do not want to guess about my permission. I will check the official instructions for my own situation. 🛂",
        familyPlan: "I can see why the family member status matters. I want to check the route before making plans. ❤️",
        sponsorStatus: "I will check the official route for that person's status and my own family category before making travel plans. ❤️",
        familyRelationship: "I will check the exact family category and evidence requirements on the official page. ❤️",
        children: "For children, school and healthcare arrangements matter just as much as the paperwork. 🎒"
      })[step.key];
      if (arrivalDialogue) addMessage(arrivalDialogue, "bot", "tourist-green");
      const gardaCheckpoint = ({
        work: "Official information check: the right to work depends on your citizenship and, where relevant, the conditions of your immigration permission. Check the official work-permission guidance before starting a job.",
        duration: state.pathway === "non-eu" ? "Official information check: if you are a non-EU/EEA/Swiss/UK national, permission and registration rules depend on your circumstances and intended stay. Use Immigration Service Delivery current instructions for your route." : null,
        permission: "Official information check: a visa and permission to remain are not the same thing. Follow the conditions and registration instructions attached to your own permission, and contact Immigration Service Delivery if anything is unclear.",
        familyPlan: "Official information check: family reunification is not automatic. The route depends on the sponsor status, your relationship and the applicable policy. Check the current official family route before making travel plans.",
        sponsorStatus: "Official information check: this sponsor description is only a starting point. Eligibility can depend on the exact immigration permission, relationship, application date, waiting periods, finances and evidence. I am a fictional educational character, not a real Garda officer or legal adviser.",
        familyRelationship: "Official information check: family categories are not interchangeable. Some routes include only a spouse or partner and minor children; dependent parents or adult children may face stricter dependency and financial tests, while other relatives may not qualify. Check the precise route. I am a fictional educational character, not a real Garda officer or legal adviser."
      })[step.key];
      if (gardaCheckpoint) addMessage(gardaCheckpoint + " I am a fictional educational character, not a real Garda officer or legal adviser. ☘️", "bot", "garda");
      askStep(index + 1);
    });
  }

  function task(icon, title, description, url, linkText) {
    return { icon, title, description, url, linkText };
  }

  function categoryForTask(title) {
    const value = title.toLowerCase();
    if (/immigration|residence|registration|permission|visa|family reunification|family residence|sponsor|family route/.test(value)) return "Immigration";
    if (/employment|job|work|payslip|bank account|pps number|revenue|tax/.test(value)) return "Work & money";
    if (/accommodation|housing|rent|tenancy|rental|eircode|address|school/.test(value)) return "Housing & family";
    if (/gp|health|medical|vaccin|child benefit/.test(value)) return "Health & care";
    if (/airport|journey|transport|leap card|mobile phone/.test(value)) return "Transport & phone";
    if (/citizens information|urgent help|garda/.test(value)) return "Support & safety";
    return "Essentials";
  }

  function readSavedPlan() {
    try {
      const raw = localStorage.getItem(SAVED_PLAN_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || !saved.state || !["eu", "non-eu", "cta"].includes(saved.state.pathway) || !saved.state.purpose || !saved.state.arrived || !saved.state.accommodation || !Array.isArray(saved.completed) || !saved.completed.every(key => typeof key === "string")) return null;
      return saved;
    } catch (_) {
      return null;
    }
  }

  function savedPlanStatus(saved) {
    if (!saved || !saved.savedAt) return t("Saved on this device only. You can clear it at any time.");
    const date = new Date(saved.savedAt);
    if (Number.isNaN(date.getTime())) return t("Saved on this device only. You can clear it at any time.");
    const locale = window.CICAN_I18N && window.CICAN_I18N.getLanguage() === "ro" ? "ro-RO" : "en-IE";
    return t("Last saved on this device:") + " " + date.toLocaleString(locale);
  }

  function savePlanProgress(statusElement) {
    const completed = [...conversation.querySelectorAll("input[data-plan-check]:checked")].map(box => box.dataset.planCheck);
    try {
      const savedAt = new Date().toISOString();
      localStorage.setItem(SAVED_PLAN_KEY, JSON.stringify({ version: 1, state: { ...state }, completed, savedAt }));
      if (statusElement) statusElement.textContent = savedPlanStatus({ savedAt });
      return true;
    } catch (_) {
      if (statusElement) statusElement.textContent = t("Could not save here. Check your browser storage settings.");
      return false;
    }
  }

  function clearSavedPlan() {
    try { localStorage.removeItem(SAVED_PLAN_KEY); } catch (_) {}
  }

  function restoreSavedPlan() {
    const saved = readSavedPlan();
    if (!saved || !saved.state.purpose || !saved.state.arrived || !saved.state.accommodation) return false;
    Object.assign(state, saved.state);
    addMessage("Welcome back! Your saved plan has been restored on this device. ☘️");
    showRoadmap();
    return true;
  }


  function showRoadmap() {
    state.step = journeySteps().length;
    progressCount.textContent = "Your plan";
    progressBar.style.width = "100%";
    addMessage("Brilliant. I've got the basics! 🎉 Here's your starter map. These are your next signposts, not a one-size-fits-all legal decision.");
    const tasks = [];
    tasks.push(task("🤝","Find your local Citizens Information Centre","Citizens Information offers information, advice and advocacy on public services and rights. Search for a local centre and check opening hours before visiting; phone and email support may also be available.","https://centres.citizensinformation.ie/","FIND LOCAL INFORMATION SUPPORT"));
    if (state.pathway === "non-eu") {
      tasks.push(task("🛃","Check whether your nationality needs an Irish visa","Irish visa requirements depend on your nationality, or on the country that issued your travel document in some cases. Check the official list before travelling. A visa allows you to travel to Ireland but does not guarantee permission to enter.","https://www.irishimmigration.ie/visa-non-visa-required-nationalities/","CHECK IRISH VISA REQUIREMENTS"));
      tasks.push(task("🧳","Prepare your documents for Irish border control","If arriving by air or sea from outside the State, be ready to show your passport, visa if required and boarding card. Keep supporting documents about your visit, accommodation, travel plans and finances accessible. The immigration officer makes the entry decision.","https://www.irishimmigration.ie/at-the-border/entry-for-non-eu-non-eea-non-swiss-and-non-uk-nationals/","BORDER ENTRY DOCUMENTS"));
      tasks.push(task("🛂","Read your landing stamp after admission","If you are admitted, read the stamp in your passport before leaving border control. It records the permitted stay and its conditions. Note the expiry date. If you have a short-stay C visa, leave before the landing stamp expires; if you have a long-stay D visa and intend to stay beyond three months, follow the registration instructions before the stamp expires.","https://www.irishimmigration.ie/at-the-border/entry-for-non-eu-non-eea-non-swiss-and-non-uk-nationals/","LANDING STAMP AND PERMITTED STAY"));
      tasks.push(task("🛂","Check your immigration permission","Your entry visa and permission to remain are not the same thing. Check the conditions attached to the permission granted for your purpose and whether it allows work or study.","https://www.irishimmigration.ie/","CHECK IMMIGRATION"));
      tasks.push(task("💼","Check that you have permission to work before starting a job","If you are not an EU/EEA/Swiss or UK citizen, you generally need a valid employment permit or an immigration permission that specifically allows you to work. An employment permit is not itself an entry visa or permission to reside in Ireland: visa requirements, border admission and residence permission are separate checks. Check the conditions for your own permission before accepting or starting employment.","https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/employment-permit-eligibility/who-needs-an-employment-permit-/","CHECK WHO NEEDS A WORK PERMIT"));
      if (state.duration === "Yes, more than 90 days") {
        if (state.permission === "Yes, I have permission") {
          tasks.push(task("🪪","Check your first registration","If you are from outside the EU, EEA, UK or Switzerland and have been granted permission to stay for more than 90 days, follow the instruction on your landing stamp and register within 90 days of arrival. After you arrive and receive the instruction to register, create your own account on the ISD Customer Service Portal and book as soon as possible. Appointment booking is free and can only be done through the official portal; do not pay a third party to obtain a slot. A separate registration fee may apply when you attend, depending on your permission. Keep your appointment confirmation and check the current document requirements.","https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/information-on-registering-your-immigration-permission-for-the-first-time/","FIRST REGISTRATION"));
        } else {
          tasks.push(task("🧭","Confirm your permission and registration route","You selected that permission is not yet granted or you're unsure. Do not assume you can remain or work. Check your individual position directly with Immigration Service Delivery or a qualified immigration adviser before acting.","https://www.irishimmigration.ie/","CHECK YOUR POSITION"));
        }
      } else if (state.duration === "I'm not sure") {
        tasks.push(task("📅","Confirm your intended length of stay","The 90-day registration rules depend on your circumstances and intended stay. Check the official guidance before making travel or residence plans.","https://www.irishimmigration.ie/registering-your-immigration-permission/","CHECK STAY RULES"));
      }
    } else if (state.pathway === "eu") {
      tasks.push(task("🪪","Prepare your EU / EEA / Swiss arrival document","On arrival, be ready to show a valid passport or national identity card to an immigration officer. Eligible adults with biometric passports may be able to use Dublin Airport eGates; check current airport arrangements.","https://www.irishimmigration.ie/at-the-border/entry-for-eu-eea-and-swiss-citizens/","EU / EEA / SWISS ENTRY INFORMATION"));
      tasks.push(task("🇪🇺","Know your EU / EEA / Swiss residence rights","You generally do not need an Irish visa or immigration registration. If staying longer than three months, residence conditions can depend on work, self-employment, study, resources and health insurance.","https://www.citizensinformation.ie/en/moving-country/moving-to-ireland/rights-of-residence-in-ireland/residence-rights-eu-national/","UNDERSTAND YOUR RIGHTS"));
    } else {
      tasks.push(task("🪪","Have evidence ready for your Common Travel Area arrival","Irish and British citizens may be asked to establish their nationality and where they travelled from. Keep your boarding card and suitable documentary evidence of your name and nationality accessible, especially when arriving from the UK.","https://www.irishimmigration.ie/at-the-border/common-travel-area/","COMMON TRAVEL AREA ARRIVAL INFORMATION"));
      tasks.push(task("🇮🇪","Understand your Common Travel Area rights","Irish and UK citizens can live and work in Ireland under the Common Travel Area. UK citizens do not need an Irish visa or employment permit. These rights are separate from EU free movement rules.","https://www.irishimmigration.ie/at-the-border/common-travel-area/","COMMON TRAVEL AREA GUIDE"));
    }
    if (state.purpose === "Join family") {
      // When the visitor is joining someone already in Ireland, route by the sponsor's status below.
      // Do not also show a generic pathway-based route: it can conflict with the sponsor-specific scheme.
      if (state.familyPlan !== "I'm joining family already in Ireland") {
        if (state.pathway === "eu") {
          tasks.push(task("❤️","Check EU Treaty Rights for family members","If you are an EU/EEA/Swiss citizen and non-EU family members will accompany or join you, they may need to use the EU Treaty Rights route. For residence beyond three months, you generally need to be exercising free-movement rights in Ireland; qualifying and permitted family-member categories have different tests. The non-EU family member generally applies from within Ireland for a residence card. Check visa requirements before travel. A residence card issued by another EU country is not, by itself, Irish long-term residence permission.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-eea-or-swiss-national/eu-treaty-rights/","EU TREATY RIGHTS FOR FAMILY"));
        } else if (state.pathway === "non-eu") {
          tasks.push(task("❤️","Check the family reunification route","If you are a non-EEA resident and your family will join you, sponsorship is limited to specified immigration categories and family relationships. Waiting periods, finances, accommodation and dependency may matter. Some student and graduate permissions and Temporary Protection do not qualify under the general policy; international-protection holders use a separate statutory route. Check the current policy and FAQ for your exact permission before making travel plans.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/","CURRENT FAMILY REUNIFICATION RULES"));
          tasks.push(task("📋","Check the current family reunification policy","Immigration Service Delivery publishes the policy version that applies according to the date an application is submitted. Check the latest policy and the separate route for your family member if your status is not covered by the general policy.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/policy-document-archive/","POLICY VERSION ARCHIVE"));
        } else {
          tasks.push(task("👨‍👩‍👧","Check the separate route for non-Irish or non-UK family members","Common Travel Area rights belong to Irish and UK citizens; they do not automatically extend to relatives who are neither Irish nor UK citizens. Non-EEA family members may need a separate visa or preclearance application before travel. Check the correct scheme and relationship category for each family member.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/","FAMILY MEMBERS OF IRISH OR UK CITIZENS"));
        }
      }
      if (state.familyPlan === "I'm joining family already in Ireland") {
        const sponsorRoutes = {
          "An Irish citizen": task("🇮🇪","Check the Irish-citizen family route","Irish-citizen sponsors use a distinct family route. Separate conditions apply to spouses or partners, minor children, dependent parents and certain dependent adult children. Check the category-specific requirements, financial rules and current policy; this guide cannot assess eligibility.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-irish-national/","IRISH NATIONAL FAMILY ROUTE"),
          "An EU / EEA / Swiss citizen": task("🇪🇺","Check the EU Treaty Rights family route","EU Treaty Rights may apply where the EU/EEA/Swiss citizen is exercising free-movement rights in Ireland. The family relationship category and the sponsor's activity or resources matter. Irish citizens generally use a different route, subject to limited exceptions.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-eea-or-swiss-national/eu-treaty-rights/","EU TREATY RIGHTS"),
          "A UK citizen": task("🇬🇧","Check the UK-national family route","UK citizens have Common Travel Area rights, but non-EEA family members may need a separate visa or preclearance route. The scheme has its own relationship, sponsor and application conditions; do not assume CTA rights extend to you.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-your-uk-national-family-member/","JOIN A UK NATIONAL"),
          "A non-EU citizen with Irish residence permission": task("🛂","Check whether the non-EEA sponsor can bring family","Only specified immigration categories can sponsor under the non-EEA family reunification policy. Sponsor categories, qualifying residence periods and the family member's category all matter. Many student permissions, graduate permissions and Temporary Protection do not qualify under this policy. Check the current sponsor list, relationship, waiting period, finances and accommodation rules.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-a-non-eea-non-swiss-national/","NON-EEA SPONSOR RULES"),
          "A person granted international protection": task("🕊️","Check the separate international-protection family route","Family routes for Convention Refugees, Programme Refugees and beneficiaries of Subsidiary Protection are governed separately by the International Protection Act 2026. Both sections define family members by reference to relationships that existed before the sponsor arrived in Ireland. Section 204 is a narrow in-country route: the family member must already be physically in Ireland on the application date (whether lawfully or unlawfully), and the application must be made within 12 months of the sponsor's grant. For an adult sponsor, the section 204 family categories are the spouse or civil partner and the sponsor's or couple's unmarried minor or adult dependent children; where the sponsor is a minor, the section also covers their parents or another responsible adult. Section 205 provides permission to enter and reside for eligible family members not covered by section 204, and generally cannot be applied for until two years after the sponsor's grant. Its family categories include a spouse, civil or de facto partner, unmarried minor child, qualifying dependent adult child or parent, and specified family members of a minor sponsor. Section 205 also has separate income, social-welfare, housing-support and reception-cost conditions. Certain unaccompanied minors may seek a written waiver of the two-year wait. ISD's public overview currently highlights the two-year rule but does not explain the section 204 in-country route; check the Act and obtain route-specific confirmation from ISD before relying on either pathway. Applications made before 12 June 2026 remain subject to the 2015 Act.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/family-reunification-of-international-protection-holders/","INTERNATIONAL PROTECTION FAMILY ROUTE")
        };
        const relationshipNotes = {
          "Spouse or civil partner": "Your selected category is spouse or civil partner. Check how the relevant route defines and proves the relationship, and whether any prior-relationship or cohabitation conditions apply.",
          "De facto partner": "Your selected category is de facto partner. Routes may require evidence of a durable, genuine relationship and a period of cohabitation; the exact test differs by route.",
          "Child under 18": "Your selected category is a child under 18. Check age, unmarried/dependency rules, birth or adoption evidence, and any custody or other-parent consent requirements before travel.",
          "Adult child who may be dependent": "Your selected category is a potentially dependent adult child. Some routes require serious medical or psychological dependency, long-term support evidence and higher financial thresholds; ordinary adult-child status alone is not enough.",
          "Dependent parent": "Your selected category is a potentially dependent parent. Some routes require substantial evidence of dependency, limited alternative support and higher sponsor financial thresholds; age and route-specific rules also differ.",
          "Another family member": "Your selected category is another family member. Extended relatives are not automatically eligible. Some routes allow only narrow exceptional or permitted-family-member assessments, with strict evidence and conditions.",
          "I'm not sure": "Confirm the legal family category before making plans. The same everyday description can be treated differently across immigration routes."
        };
        const relationshipNote = relationshipNotes[state.familyRelationship] || relationshipNotes["I'm not sure"];
        const routeRelationshipNotes = {
          "An EU / EEA / Swiss citizen": "For EU Treaty Rights, qualifying family members and permitted family members are different categories. The sponsor must be exercising free-movement rights; some permitted-family-member assessments require both people to be living in Ireland. Irish citizens generally use another route, subject to limited exceptions.",
          "A UK citizen": "For the UK-national scheme, eligible categories are limited and non-EEA applicants generally need visa or preclearance approval before travel. Do not travel as a visitor intending to switch into this scheme.",
          "A non-EU citizen with Irish residence permission": "Under the non-EEA policy, the sponsor's exact category and qualifying residence period matter. Dependent parents and adult children face higher financial and dependency requirements; do not assume every Stamp or permit allows sponsorship.",
          "A person granted international protection": "Under the International Protection Act 2026, section 204 is a narrow route for specified family members already physically in Ireland on the application date (whether lawfully or unlawfully); the application must be made within 12 months of the sponsor's grant. For an adult sponsor, its family categories are the spouse or civil partner and unmarried minor or adult dependent children. Section 205 applies to eligible family members not covered by section 204 and generally has a two-year wait; its relationship and financial conditions differ. ISD's public overview highlights the two-year rule but does not explain section 204, so confirm the statutory route directly with ISD before relying on it."
        };
        const routeRelationshipNote = routeRelationshipNotes[state.sponsorStatus] || "";
        if (state.sponsorStatus === "An Irish citizen" && state.familyRelationship === "Another family member") {
          tasks.push(task("🧭","Check the exceptional Irish-national family route",relationshipNote + " ISD says other relatives are generally not eligible unless exceptional circumstances arise. Read the policy carefully before considering an application.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-irish-national/","IRISH NATIONAL FAMILY CATEGORIES"));
        } else {
          const routeTask = sponsorRoutes[state.sponsorStatus];
          if (routeTask) {
            routeTask.description += " " + relationshipNote + " " + routeRelationshipNote;
            tasks.push(routeTask);
          } else {
            tasks.push(task("🧭","Identify the sponsor's exact status and your family category",relationshipNote + " Ask the person you are joining to confirm their citizenship and, if relevant, exact Irish immigration permission or protection status. This guide cannot decide eligibility.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/","COMPARE OFFICIAL FAMILY ROUTES"));
          }
        }
      }
      if (state.children === "Yes, children are involved") {
        tasks.push(task("🏫","Find schools and contact them about enrolment","Use the Department of Education's Find a School map to identify primary and post-primary schools, then contact schools directly to ask about places and their published admissions policy and annual admissions notice. You can apply to more than one school, but accept only one place. If you cannot find a place or need help with enrolment, contact Tusla's Education Welfare Service (TESS). The map is a search tool, not an enrolment application.","https://www.gov.ie/en/department-of-education/services/find-a-school/","FIND A SCHOOL"));
        tasks.push(task("👩‍⚕️","Connect with child health and public health nursing","The HSE provides free health and development checks for children from birth to age 5, usually through a public health nurse, GP practice nurse or GP at home or in a local health centre. Contact the local health centre or Local Health Office to ask how to connect your child with the service and how to transfer or update contact details. Keep existing child health and vaccination records available for the healthcare team.","https://www2.hse.ie/babies-children/checks-milestones/health-checks/health-development-checks/","CHILD HEALTH CHECKS"));
        if (state.childUnder8 === "Yes, a child is under 8") {
          tasks.push(task("🧒","Register an eligible child under 8 for a GP Visit Card","Children under 8 who live in Ireland and intend to live here for at least one year can register for an Under 8s GP Visit Card. It covers visits to a participating GP and specified assessments, but not medicines or hospital charges. A child who already has a Medical Card does not need a separate under-8 card. Check that the chosen GP participates and is accepting patients; HSE registration asks for the child's PPS Number and GP details, with a route for babies under 4 months whose PPS Number is not yet available.","https://www2.hse.ie/services/schemes-allowances/gp-visit-cards/under-8s/","UNDER 8s GP VISIT CARD"));
        }
        tasks.push(task("💉","Check your child's vaccination record","Bring every available vaccination record and ask a GP, public health nurse or local immunisation team to compare it with the Irish schedule. The catch-up plan depends on the child's date of birth and documented previous doses. A healthcare professional should review the record and advise on missing doses. Your Local Immunisation Office can help with vaccination records and certificates.","https://www2.hse.ie/babies-children/vaccines-your-child/","CHILD VACCINATION GUIDANCE"));
        tasks.push(task("👨‍👩‍👧","Check Child Benefit eligibility","Child Benefit is not automatic for every newcomer. Qualifying-child age and education/disability rules apply, and the applicant generally must satisfy the Habitual Residence Condition (HRC). EU/EEA worker and cross-border family-benefit coordination rules can change which country is responsible; nationality alone does not decide entitlement. Check the circumstances and evidence with the Department before applying.","https://www.citizensinformation.ie/en/social-welfare/families-and-children/child-benefit/","CHILD BENEFIT ELIGIBILITY AND HRC"));
        if (state.childSituation === "The child is arriving with me" || state.childSituation === "The child will join me later" || state.childSituation === "I'm joining a child already in Ireland") tasks.push(task("🧾","Prepare the child's travel and care documents","Keep the child's valid travel document and relevant birth/adoption or guardianship documents accessible. If the child travels without both parents or legal guardians, check airline and destination/transit requirements and carry any custody order, consent letter or supporting evidence that applies. Requirements depend on the circumstances. Do not send these documents to CICAN.","https://www.irishimmigration.ie/at-the-border/","CHECK OFFICIAL BORDER GUIDANCE"));
        if (state.childSituation === "I'm joining a child already in Ireland") tasks.push(task("👪","Check the correct parent-and-child residence route","Being a child's parent does not automatically give permission to enter, live or work in Ireland. The route depends on the child's status, your relationship and care arrangements, and the relevant immigration rules. Ask ISD which route applies before travelling or making commitments.","https://www.irishimmigration.ie/coming-to-join-family-in-ireland/","CHECK OFFICIAL FAMILY ROUTES"));
      }
    }
    if (state.arrived === "Arriving soon" || state.arrived === "I've arrived") {
      tasks.push(task("🚌","Get from Dublin Airport to your destination","Dublin Airport is served by public bus routes and commercial coaches. Check the current routes, terminal bus zones, fares and timetables before travelling; services and pickup points can change. Use the airport's official transport guide to choose a service for your destination.","https://www.dublinairport.com/to-from-the-airport/by-bus","AIRPORT BUS AND COACH GUIDE"));
      tasks.push(task("🗺️","Plan your first journeys around Dublin","Use the official TFI Journey Planner or TFI Live for door-to-door routes, timetables and live departures across Dublin Bus, Go-Ahead Ireland, Luas, DART and rail. If you need step-free or wheelchair-accessible travel, check the accessibility information for the specific service and stop in the planner before setting off.","https://www.transportforireland.ie/plan-a-journey/","PLAN A JOURNEY"));
      tasks.push(task("💳","Understand the TFI Leap Card","A TFI Leap Card is a reusable prepaid travel card accepted on many Dublin public transport services. Check current fares, card types, where to buy and whether a Visitor Card suits your stay. Airport coach operators may have separate ticket rules.","https://www.transportforireland.ie/fares/leap-card/","LEAP CARD INFORMATION"));
    }
    tasks.push(task("🏦","Prepare to open a bank account","Banks set their own account-opening checks. The CCPC explains that providers commonly ask for valid photo ID and recent proof of address, but accepted documents and application methods vary. Contact your chosen provider before applying; never send bank details through this guide.","https://www.ccpc.ie/manage-your-money/day-to-day-finances/current-accounts-and-bank-cards/opening-a-bank-account/","BANK ACCOUNT CHECKLIST"));
    if (state.arrived === "Arriving soon" || state.arrived === "I've arrived") {
      tasks.push(task("📱","Choose a mobile phone plan","Compare prepaid and bill-pay options, coverage, data allowances, contract length and total cost before choosing. ComReg provides a free comparison tool; availability and prices change, so check providers directly.","https://www.comreg.ie/compare-phone-and-broadband-plans/","COMPARE MOBILE PLANS"));
      if (state.accommodation === "I have a place") {
        tasks.push(task("📍","Find the Eircode for your address","An Eircode is the unique postcode for an address. Use the official Eircode Finder to look up an existing property; you do not need to apply for an Eircode yourself. Some new or unusual addresses may not appear immediately.","https://www.eircode.ie/getting-an-eircode","FIND AN EIRCODE"));
      }
    }
    if (state.work === "I have a job" || state.children === "Yes, children are involved") {
      tasks.push(task("🧾","Check whether you need a PPS Number","Apply only if you need a PPS Number for a specific public service and have not already been issued one. If you are starting a job, you will need one for tax; a child may need one to start school. You do not need a PPS Number if you are only looking for work. The MyWelfare application requires a basic MyGovID account and an in-person appointment for residents; the service provides the document list and appointment details during the application. If you already have a PPS Number, do not apply for another. Check the current instructions with MyWelfare. Never enter your PPS Number in this guide.","https://services.mywelfare.ie/en/topics/identity-services/personal-public-service-pps-number/","PPS NUMBER INFORMATION"));
    }
    if (state.work === "I have a job") {
      tasks.push(task("📄","Check your written employment terms and payslips","Employees should receive core written terms within five days and the remaining written terms within one month. You should also receive a payslip each time you are paid. Check the current Workplace Relations Commission guidance if anything is missing.","https://www.workplacerelations.ie/en/what_you_should_know/employer-obligations/terms-of-employment/","CHECK EMPLOYMENT TERMS"));

      tasks.push(task("💶","Get your employment tax setup right","If this is your first job in Ireland, register it yourself through Revenue myAccount as soon as possible to help avoid Emergency Tax. You will need your employer’s Tax Registration Number, your start date and your pay frequency. Your employer registers later jobs. If you have worked in Ireland before, ask your employer to confirm the new employment has been reported to Revenue.","https://www.revenue.ie/en/jobs-and-pensions/starting-your-first-job/index.aspx","STARTING A JOB"));
    }
    if (state.purpose === "Study") {
      tasks.push(task("📚","Check your study arrangements","Confirm that your course is full-time and meets the requirements for your intended student permission; non-EEA students generally need a programme on the current Interim List of Eligible Programmes (ILEP). Read the conditions on your own permission. For eligible non-EEA students with valid Stamp 2, casual work is limited to 20 hours per week during term and 40 hours during the specified holiday periods (June–September and 15 December–15 January); Stamp 2A does not permit work. These Stamp 2 and 2A rules are non-EEA immigration conditions, not general work limits for EU/EEA/Swiss or Irish/UK students. ISD expects non-EEA students to show they can support themselves without relying on casual work. Non-EEA students are generally not permitted to bring family members as dependants, subject to limited exceptions. Check the current student FAQ and your own permission before making plans.","https://www.irishimmigration.ie/coming-to-study-in-ireland/frequently-asked-questions-for-students/","STUDENT RULES AND FAQ"));
    }
    if (state.accommodation === "Still looking") {
      tasks.push(task("🏡","Search safely and avoid rental scams","View the property in person, verify who is offering it, get written terms and a receipt, and do not pay a deposit before you have checked the property and agreement. Be wary of pressure, unusually cheap listings and requests to pay before a viewing.","https://www.ccpc.ie/manage-your-money/scams-and-frauds/common-scams/rental-scams/","AVOID RENTAL SCAMS"));
    } else if (state.accommodation === "I have a place") {
      tasks.push(task("🏡","Understand your accommodation rights","If you rent, a landlord generally cannot require a security deposit of more than one month’s rent. The amount of rent requested in advance to secure a tenancy is also generally limited to one month, although specific exceptions can apply to student-specific accommodation. Agree payments in writing and get a signed, dated receipt. Check the RTB guidance for the rules that apply to your tenancy.","https://rtb.ie/renting/rights-responsibilities/security-deposits/","DEPOSIT AND RENT LIMITS"));
    } else {
      tasks.push(task("🧳","Protect your temporary accommodation booking","Keep your booking confirmation, receipt, full address, check-in details and cancellation terms. If the accommodation is not as described or a booking is cancelled, check the CCPC guidance on your consumer rights.","https://www.ccpc.ie/consumer-advice/travel/accommodation","TEMPORARY ACCOMMODATION RIGHTS"));
    }
    tasks.push(task("🩺","Find a GP and confirm registration details","Use the HSE Find a GP directory to search by place or address, then contact practices directly to ask whether they accept new patients, whether they offer appointments to private patients and medical/GP Visit Card holders, and what their consultation fees are. GP practices may have full patient lists. You do not need a PPS Number or other documentation simply to visit a GP; bring relevant health information and ask the practice what it needs for registration.","https://www.hse.ie/services/find-a-gp/","FIND A GP"));
    tasks.push(task("💚","Check GP Visit Card and Medical Card eligibility","A GP Visit Card covers GP visits, including participating out-of-hours GP services, but not medicines or hospital charges. A Medical Card covers a wider range of services, including GP visits and most prescribed medicines (prescription charges may still apply). For a GP Visit Card, children under 8 and people aged 70 or over generally qualify without a means test if ordinarily resident; people aged 8 to 69 are means-tested, with separate rules for some carers. Medical Card eligibility is assessed separately and depends on ordinary residence, income and circumstances, with some groups qualifying under specific rules. If a Medical Card application is unsuccessful, the HSE says it will also assess the applicant for a GP Visit Card. Arrival alone does not establish eligibility. Check the current HSE rules and apply directly.","https://www.hse.ie/services/schemes-allowances/medical-cards/applying/apply/","CHECK CARD ELIGIBILITY"));
    tasks.push(task("🚨","Know how to get urgent help","If there is immediate danger, a serious risk to life or a crime in progress, call 999 or 112. For non-emergency crime reports or general enquiries, contact your local Garda Station. This is official contact information, not advice from our fictional character.","https://www.garda.ie/en/contact-us/useful-contact-numbers/","GARDA CONTACT INFORMATION"));

    const card = document.createElement("section");
    card.className = "result-card";
    const heading = document.createElement("h3");
    heading.textContent = "Your Ireland starter map 🗺️";
    card.appendChild(heading);
    const intro = document.createElement("p");
    intro.textContent = t(state.pathway === "eu" ? "EU / EEA / Swiss route" : state.pathway === "cta" ? "Irish / UK Common Travel Area route" : "Non-EU route") + " · " + t(state.purpose) + " · " + t(state.arrived) + " · " + t(state.accommodation);
    card.appendChild(intro);
    const dashboard = document.createElement("section");
    dashboard.className = "progress-dashboard";
    const dashboardTitle = document.createElement("h4");
    dashboardTitle.dataset.i18n = "Your progress";
    dashboardTitle.textContent = t("Your progress");
    const dashboardCount = document.createElement("strong");
    dashboardCount.className = "progress-dashboard-count";
    const dashboardTrack = document.createElement("div");
    dashboardTrack.className = "progress-dashboard-track";
    const dashboardFill = document.createElement("div");
    dashboardFill.className = "progress-dashboard-fill";
    dashboardTrack.appendChild(dashboardFill);
    const dashboardStatus = document.createElement("p");
    dashboardStatus.className = "progress-dashboard-status";
    dashboardStatus.dataset.i18n = "Not saved yet. Choose Save my progress if you want to return later.";
    dashboardStatus.textContent = t(dashboardStatus.dataset.i18n);
    const existingSavedPlan = readSavedPlan();
    if (existingSavedPlan) dashboardStatus.textContent = savedPlanStatus(existingSavedPlan);
    const dashboardPrivacy = document.createElement("small");
    dashboardPrivacy.className = "progress-dashboard-privacy";
    dashboardPrivacy.dataset.i18n = "Saving stores your journey answers and checked tasks in this browser on this device. Nothing is sent to CICAN.";
    dashboardPrivacy.textContent = t(dashboardPrivacy.dataset.i18n);
    const updateDashboard = () => {
      const checks = [...card.querySelectorAll("input[data-plan-check]")];
      const done = checks.filter(box => box.checked).length;
      dashboardCount.textContent = done + " / " + checks.length + " " + t("steps complete");
      dashboardFill.style.width = (checks.length ? done / checks.length * 100 : 0) + "%";
    };
    dashboard.append(dashboardTitle, dashboardCount, dashboardTrack, dashboardPrivacy, dashboardStatus);
    card.appendChild(dashboard);
    const timelineHeading = document.createElement("h4");
    timelineHeading.className = "first-month-heading";
    timelineHeading.dataset.i18n = "Your first month — a gentle timeline";
    timelineHeading.textContent = t("Your first month — a gentle timeline");
    card.appendChild(timelineHeading);
    const timelineIntro = document.createElement("p");
    timelineIntro.dataset.i18n = "These are suggested priorities, not legal deadlines. Your own order may differ depending on your circumstances.";
    timelineIntro.textContent = t(timelineIntro.dataset.i18n);
    card.appendChild(timelineIntro);
    const milestones = [
      { title: "FIRST 24 HOURS", items: ["Save 999 and 112 for emergencies and keep your accommodation address accessible.", "Keep your passport and important documents secure; do not share PPSN or bank details in this app."] },
      { title: "FIRST WEEK", items: ["Make a short list of essential appointments and services you need to arrange.", "Check your address, transport options and how to contact your landlord or accommodation provider."] },
      { title: "FIRST MONTH", items: ["Review your work, study or family arrangements against the official guidance for your situation.", "Keep copies of important letters, agreements, payslips and application confirmations in a secure place.", "Ask a Citizens Information Centre if you need help understanding public services or your rights."] },
      { title: "FIRST 90 DAYS", items: ["If your immigration permission needs registration, follow the deadline and appointment instructions given by Immigration Service Delivery; this does not apply to every arrival pathway.", "Review your housing, work, study and healthcare arrangements and keep official correspondence in a secure place.", "Check any expiry dates or conditions attached to your visa, permission, course or employment."] }
    ];
    milestones.forEach((milestone) => {
      const phase = document.createElement("h4");
      phase.className = "first-month-phase";
      phase.dataset.i18n = milestone.title;
      phase.textContent = t(milestone.title);
      card.appendChild(phase);
      milestone.items.forEach((label) => {
        const row = document.createElement("div");
        row.className = "task first-month-task";
        const icon = document.createElement("span");
        icon.className = "task-icon";
        icon.textContent = "☑️";
        const body = document.createElement("div");
        const title = document.createElement("strong");
        title.dataset.i18n = label;
        title.textContent = t(label);
        const completion = document.createElement("label");
        completion.className = "task-completion";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.dataset.planCheck = "timeline:" + label;
        const saved = readSavedPlan();
        checkbox.checked = !!(saved && saved.completed.includes(checkbox.dataset.planCheck));
        checkbox.addEventListener("change", () => {
          updateDashboard();
          if (readSavedPlan()) savePlanProgress(dashboardStatus);
        });
        checkbox.setAttribute("aria-label", t("Mark this step as complete"));
        const completionText = document.createElement("span");
        completionText.dataset.i18n = "Mark as done";
        completionText.textContent = t("Mark as done");
        completion.append(checkbox, completionText);
        body.append(title, completion);
        row.append(icon, body);
        card.appendChild(row);
      });
    });

    const categories = ["All topics", "Immigration", "Work & money", "Housing & family", "Health & care", "Transport & phone", "Support & safety", "Essentials"];
    const categoryNav = document.createElement("nav");
    categoryNav.className = "roadmap-category-nav";
    categoryNav.setAttribute("aria-label", t("Jump to a topic"));
    const taskRows = [];
    let activeCategory = "All topics";
    const categoryButtons = new Map();
    const updateCategoryView = () => {
      let visible = 0;
      taskRows.forEach(({ row, category }) => {
        const show = activeCategory === "All topics" || category === activeCategory;
        row.hidden = !show;
        if (show) visible++;
      });
      categoryButtons.forEach((button, category) => {
        const active = category === activeCategory;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      categoryCount.textContent = visible + " " + t("topics shown");
    };
    categories.forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "roadmap-category-button";
      button.dataset.i18n = category;
      button.textContent = t(category);
      button.addEventListener("click", () => {
        activeCategory = category;
        updateCategoryView();
      });
      categoryButtons.set(category, button);
      categoryNav.appendChild(button);
    });
    const categoryCount = document.createElement("p");
    categoryCount.className = "roadmap-category-count";
    categoryNav.appendChild(categoryCount);
    card.appendChild(categoryNav);

    const nearby = document.createElement("section");
    nearby.className = "nearby-services";
    const nearbyHeading = document.createElement("h4");
    nearbyHeading.dataset.i18n = "Find services near you";
    nearbyHeading.textContent = t("Find services near you");
    const nearbyIntro = document.createElement("p");
    nearbyIntro.dataset.i18n = "Open a nearby search in Google Maps. CICAN does not receive your location; Google Maps may use its own location settings.";
    nearbyIntro.textContent = t(nearbyIntro.dataset.i18n);
    const nearbyGrid = document.createElement("div");
    nearbyGrid.className = "nearby-service-grid";
    [
      ["🏥","GPs and clinics","GP near me"],
      ["💊","Pharmacies","Pharmacy near me"],
      ["🚓","Garda stations","Garda station near me"],
      ["🛒","Supermarkets","Supermarket near me"],
      ["🚌","Public transport","Public transport near me"],
      ["🏛️","Citizens Information","Citizens Information Centre near me"]
    ].forEach(([emoji, label, query]) => {
      const link = document.createElement("a");
      link.className = "nearby-service-link";
      link.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = emoji + " " + t(label) + " ↗";
      link.dataset.i18n = label;
      link.dataset.i18nPrefix = emoji + " ";
      link.dataset.i18nSuffix = " ↗";
      nearbyGrid.appendChild(link);
    });
    nearby.append(nearbyHeading, nearbyIntro, nearbyGrid);
    card.appendChild(nearby);

    tasks.forEach((item) => {
      const row = document.createElement("div");
      row.className = "task";
      const category = categoryForTask(item.title);
      row.dataset.category = category;
      taskRows.push({ row, category });
      const emoji = document.createElement("span");
      emoji.className = "task-icon";
      emoji.textContent = item.icon;
      const body = document.createElement("div");
      const completion = document.createElement("label");
      completion.className = "task-completion";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.dataset.planCheck = "task:" + item.title;
      const saved = readSavedPlan();
      checkbox.checked = !!(saved && saved.completed.includes(checkbox.dataset.planCheck));
      checkbox.addEventListener("change", () => {
        updateDashboard();
        if (readSavedPlan()) savePlanProgress(dashboardStatus);
      });
      checkbox.setAttribute("aria-label", t("Mark this step as complete"));
      const completionText = document.createElement("span");
      completionText.dataset.i18n = "Mark as done";
      completionText.textContent = t("Mark as done");
      completion.append(checkbox, completionText);
      const title = document.createElement("strong");
      title.dataset.i18n = item.title;
      title.textContent = t(item.title);
      const desc = document.createElement("small");
      desc.dataset.i18n = item.description;
      desc.textContent = t(item.description);
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.dataset.i18n = item.linkText;
      link.dataset.i18nSuffix = " ↗";
      link.textContent = t(item.linkText) + " ↗";
      const sourceHost = document.createElement("small");
      sourceHost.className = "task-source";
      sourceHost.textContent = t("Source:") + " " + new URL(item.url).hostname.replace(/^www\./, "");
      body.append(title, desc, link, sourceHost, completion);
      row.append(emoji, body);
      card.appendChild(row);
    });
    updateCategoryView();
    const disclaimer = document.createElement("p");
    disclaimer.className = "disclaimer";
    disclaimer.dataset.i18n = "Important: This is a personalised starting checklist based only on the choices you made. It is not a legal assessment or a decision about eligibility. Immigration conditions depend on your nationality, permission and individual circumstances. Check the linked official source before acting. CICAN ARRIVAL DUBLIN is independent and does not make government decisions.";
    disclaimer.textContent = t(disclaimer.dataset.i18n);
    card.appendChild(disclaimer);
    const planActions = document.createElement("div");
    planActions.className = "plan-actions";
    const printButton = document.createElement("button");
    printButton.type = "button";
    printButton.className = "print-plan-button";
    printButton.dataset.i18n = "Print or save as PDF";
    printButton.textContent = t("Print or save as PDF") + " 🖨️";
    printButton.addEventListener("click", () => window.print());
    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.className = "save-plan-button";
    saveButton.dataset.i18n = "Save my progress";
    saveButton.textContent = t("Save my progress") + " 💾";
    saveButton.addEventListener("click", () => {
      if (savePlanProgress(dashboardStatus)) saveButton.textContent = t("Progress saved") + " ✓";
    });
    const clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.className = "clear-plan-button";
    clearButton.dataset.i18n = "Clear saved plan";
    clearButton.textContent = t("Clear saved plan");
    clearButton.addEventListener("click", () => {
      clearSavedPlan();
      dashboardStatus.textContent = t("Saved plan cleared from this device.");
      saveButton.textContent = t("Save my progress") + " 💾";
    });
    planActions.append(saveButton, printButton, clearButton);
    updateDashboard();
    card.appendChild(planActions);
    conversation.appendChild(card);
    addMessage("Now let's switch from friendly arrival chat to the official information checkpoint. I'll keep the questions human; the links in your plan will take you to the public bodies that make the actual rules and decisions. ☘️", "bot", "cican");
    addMessage("A quick clarification: I'm the fictional Garda information character, not a real officer. I can point you to official Garda safety contacts, but I cannot decide immigration status or give legal advice. For immigration, PPS, tax, housing and healthcare, follow the official department links in your checklist.", "bot", "garda");
    addMessage("That helps. I know where to check the official information instead of relying on rumours. 💚", "bot", "tourist-green");
    addMessage("One important safety signpost before you go: if someone is in immediate danger, or a crime is happening now, call 999 or 112. For non-emergency reports, contact your local Garda Station. Please use the official contact information below.", "bot", "garda");
    const restart = document.createElement("button");
    restart.className = "restart-button";
    restart.type = "button";
    restart.textContent = "↻ " + t("Start again");
    restart.addEventListener("click", reset);
    conversation.appendChild(restart);
    input.disabled = true;
    send.disabled = true;
    input.placeholder = t("Your starter map is ready!");
    conversation.scrollTop = conversation.scrollHeight;
  }

  function reset() {
    clearSavedPlan();
    Object.keys(state).forEach(k => state[k] = null);
    state.step = 0;
    conversation.innerHTML = "";
    input.disabled = false;
    send.disabled = true;
    input.placeholder = t("Type Irish / UK, EU or non-EU to begin…");
    progressWrap.hidden = true;
    addMessage("Fresh start! ☘️ Which journey are we taking?");
    const choices = document.createElement("div");
    choices.className = "choice-grid";
    choices.id = "entry-choices";
    choices.innerHTML = '<button class="choice-card cta-choice" data-path="cta" type="button"><span class="choice-emoji">🇮🇪</span><strong><span data-i18n="Irish or UK citizen">Irish or UK citizen</span></strong><small><span data-i18n="My rights come from the Common Travel Area">My rights come from the Common Travel Area</span></small><span class="choice-arrow" data-i18n="Let\'s go →">Let\'s go →</span></button><button class="choice-card eu-choice" data-path="eu" type="button"><span class="choice-emoji">🇪🇺</span><strong><span data-i18n="EU / EEA / Swiss citizen">EU / EEA / Swiss citizen</span></strong><small><span data-i18n="My journey starts in Europe">My journey starts in Europe</span></small><span class="choice-arrow" data-i18n="Let\'s go →">Let\'s go →</span></button><button class="choice-card non-eu-choice" data-path="non-eu" type="button"><span class="choice-emoji">🌍</span><strong><span data-i18n="Non-EU citizen">Non-EU citizen</span></strong><small><span data-i18n="My journey starts elsewhere">My journey starts elsewhere</span></small><span class="choice-arrow" data-i18n="Let\'s go →">Let\'s go →</span></button>';
    conversation.appendChild(choices);
    if (window.CICAN_I18N && window.CICAN_I18N.apply) window.CICAN_I18N.apply();
    bindEntryChoices();
  }

  function bindEntryChoices() {
    document.querySelectorAll("[data-path]").forEach(button => button.addEventListener("click", () => startPathway(button.dataset.path)));
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLanguage.value;
    window.speechSynthesis.speak(utterance);
  }

  function setVoiceStatus(message, isError = false) {
    voiceStatus.textContent = t(message);
    voiceStatus.classList.toggle("error", isError);
  }

  function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus("Voice input isn't available in this browser. You can still type or tap the answer buttons.", true);
      mic.disabled = true;
      mic.title = t("Voice input is not supported by this browser");
      return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = voiceLanguage.value;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      mic.classList.add("listening");
      setVoiceStatus("Listening… go ahead, I'm all ears. 👂");
    };
    recognition.onresult = event => {
      const transcript = event.results && event.results[0] && event.results[0][0] ? event.results[0][0].transcript : "";
      if (!transcript.trim()) {
        setVoiceStatus("No speech was recognised. Try again, type, or tap an answer.", true);
        return;
      }
      input.disabled = false;
      input.value = transcript;
      send.disabled = false;
      setVoiceStatus("Got it! Check the words, then tap Send.");
      input.focus();
    };
    recognition.onerror = event => {
      const messages = {
        "not-allowed": "Microphone permission was blocked. You can enable it in your browser settings.",
        "service-not-allowed": "Microphone access is not allowed by this browser or device. You can still type or tap an answer.",
        "audio-capture": "No microphone was found. You can still type or tap an answer.",
        "no-speech": "No speech was recognised. Try again, type, or tap an answer."
      };
      setVoiceStatus(messages[event.error] || "Couldn't hear that clearly. Try again, type, or tap an answer.", true);
    };
    recognition.onend = () => mic.classList.remove("listening");
  }

  $("voice-language").addEventListener("change", () => {
    if (recognition) recognition.lang = voiceLanguage.value;
    setVoiceStatus("Voice recognition language set. Spoken replies use your browser's available voice.");
  });
  mic.addEventListener("click", () => {
    if (!recognition) return;
    try { recognition.start(); } catch (_) { setVoiceStatus("One moment — the microphone is already listening.", true); }
  });
  soundToggle.addEventListener("click", () => {
    speakReplies = !speakReplies;
    soundToggle.textContent = speakReplies ? "🔈" : "🔊";
    soundToggle.setAttribute("aria-label", speakReplies ? "Turn spoken replies off" : "Turn spoken replies on");
    setVoiceStatus(speakReplies ? "Spoken replies are on (using your browser's voice)." : "Spoken replies are off.");
  });
  function normaliseAnswer(value) {
    return value.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
  }

  function handleTypedAnswer(value) {
    const text = normaliseAnswer(value);
    if (!state.pathway) {
      if (/\b(irish|british|uk|united kingdom|common travel area|cta|irlandez|britanic)\b/.test(text)) return startPathway("cta");
      if (/\b(eu|ue|european|eea|swiss|europe|uniunea europeana)\b/.test(text)) return startPathway("eu");
      if (/\b(non eu|non european|outside europe|not eu|other country|din afara ue|din afara uniunii europene)\b/.test(text)) return startPathway("non-eu");
      addMessage("Choose Irish / UK, EU / EEA / Swiss, or non-EU to begin. ☘️");
      return;
    }
    const match = activeOptions.find(([, label]) => {
      const key = normaliseAnswer(label);
      const translated = normaliseAnswer(t(label));
      return text === key || text === translated || (key.length >= 8 && text.includes(key)) || (translated.length >= 8 && text.includes(translated));
    });
    if (match) {
      chooseOption(match[1]);
      return;
    }
    addMessage("I don't want to guess and send you down the wrong road. 😊 Please tap the closest button above, or try a shorter answer.");
  }

  $("chat-input-form").addEventListener("submit", event => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value || input.disabled) return;
    input.value = "";
    send.disabled = true;
    handleTypedAnswer(value);
  });
  input.addEventListener("input", () => { send.disabled = !input.value.trim(); });
  if (!restoreSavedPlan()) bindEntryChoices();
  initSpeechRecognition();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
})();