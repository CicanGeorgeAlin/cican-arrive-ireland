(() => {
  const $ = (id) => document.getElementById(id);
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

  const state = { pathway: null, purpose: null, arrived: null, accommodation: null, work: null, step: 0 };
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
    p.textContent = text;
    bubble.appendChild(p);
    const avatar = document.createElement("div");
    avatar.className = "character-avatar " + character + (who === "user" ? " user-avatar" : " bot-avatar");
    avatar.setAttribute("role", "img");
    avatar.setAttribute("aria-label", ({ cican: "CICAN guide", "tourist-green": "New arrival in green hoodie", "tourist-yellow": "New arrival in yellow hoodie", garda: "Fictional Garda information guide" })[character] || "CICAN ARRIVE character");
    if (who === "user") row.append(bubble, avatar);
    else row.append(avatar, bubble);
    conversation.appendChild(row);
    conversation.scrollTop = conversation.scrollHeight;
    if (who === "bot" && speakReplies) speak(text);
  }

  function chooseOption(label) {
    if (activeOptionsWrap) activeOptionsWrap.remove();
    addMessage(label, "user", state.tourist || "tourist-green");
    const callback = activeOptionCallback;
    activeOptions = [];
    activeOptionCallback = null;
    activeOptionsWrap = null;
    if (callback) callback(label);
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
      button.textContent = emoji + " " + label;
      button.addEventListener("click", () => chooseOption(label));
      wrap.appendChild(button);
    });
    conversation.appendChild(wrap);
    conversation.scrollTop = conversation.scrollHeight;
  }

  function updateProgress() {
    progressWrap.hidden = false;
    progressCount.textContent = Math.min(state.step + 1, 5) + " / 5";
    progressBar.style.width = (state.step / 5 * 100) + "%";
  }

  function startPathway(path) {
    state.pathway = path;
    state.tourist = path === "eu" ? "tourist-green" : "tourist-yellow";
    $("entry-choices").remove();
    addMessage(path === "eu" ? "EU / EEA / Swiss citizen 🇪🇺" : "Non-EU citizen 🌍", "user", state.tourist);
    addMessage(path === "eu"
      ? "Lovely! Your European route has its own rules. You generally don't need an Irish employment permit, but we'll point you to the right residence and practical steps. No leprechaun paperwork required. 🍀"
      : "Welcome! 🌍 Your route depends on your nationality and Irish immigration permission. We'll help you check the right official steps — no guessing games with immigration rules.");
    addMessage("Our Garda guide points you towards official public-safety information when relevant. This is a fictional learning character, not an official Garda voice.", "bot", "garda");
    askStep(0);
  }

  function askStep(index) {
    state.step = index;
    updateProgress();
    if (index >= steps.length) return showRoadmap();
    const step = steps[index];
    addMessage(step.prompt + (step.sub ? " " + step.sub : ""));
    addOptions(step.options, (answer) => {
      state[step.key] = answer;
      askStep(index + 1);
    });
  }

  function task(icon, title, description, url, linkText) {
    return { icon, title, description, url, linkText };
  }

  function showRoadmap() {
    state.step = 4;
    progressCount.textContent = "Your plan";
    progressBar.style.width = "100%";
    addMessage("Brilliant. I've got the basics! 🎉 Here's your starter map. These are your next signposts, not a one-size-fits-all legal decision.");
    const tasks = [];
    if (state.pathway === "non-eu") {
      tasks.push(task("🛂","Check your Irish immigration route","Check whether your nationality requires a visa, what permission applies to your stay, and whether that permission allows you to work.","https://www.irishimmigration.ie/","CHECK IMMIGRATION"));
      tasks.push(task("🪪","Check registration requirements","If you are staying more than 90 days, check whether you must register your permission and obtain an Irish Residence Permit (IRP). Rules and exemptions depend on your permission.","https://www.irishimmigration.ie/registering-your-immigration-permission/","CHECK REGISTRATION"));
    } else {
      tasks.push(task("🇪🇺","Know your EU residence rights","EU/EEA/Swiss citizens generally do not need an Irish visa, employment permit or ordinary immigration registration. For residence beyond three months, check the conditions that apply to your situation.","https://www.citizensinformation.ie/en/moving-country/moving-to-ireland/","UNDERSTAND YOUR RIGHTS"));
    }
    tasks.push(task("🧾","Find out if you need a PPS Number","A PPS Number is used to access many public services. You need a valid reason to apply; check the documents and evidence required before starting.","https://www.gov.ie/en/department-of-social-protection/services/get-a-personal-public-service-pps-number/","PPS NUMBER INFORMATION"));
    tasks.push(task("💶","Get your tax setup right","If you're working, check how to register your job with Revenue and avoid emergency tax. If self-employed, check the relevant registration steps.","https://www.revenue.ie/","VISIT REVENUE"));
    tasks.push(task("🏡","Get your accommodation bearings","If renting, learn about deposits, written terms and tenant protections. If you're still looking, use trusted housing information and be alert to rental scams.","https://www.rtb.ie/","TENANCY INFORMATION"));
    tasks.push(task("🩺","Find your healthcare starting point","Learn how to access a GP and check eligibility for a Medical Card or GP Visit Card. Entitlements depend on your circumstances.","https://www2.hse.ie/","VISIT THE HSE"));

    const card = document.createElement("section");
    card.className = "result-card";
    const heading = document.createElement("h3");
    heading.textContent = "Your Ireland starter map 🗺️";
    card.appendChild(heading);
    const intro = document.createElement("p");
    intro.textContent = (state.pathway === "eu" ? "EU / EEA / Swiss route" : "Non-EU route") + " · " + state.purpose + " · " + state.accommodation;
    card.appendChild(intro);
    tasks.forEach((item) => {
      const row = document.createElement("div");
      row.className = "task";
      const emoji = document.createElement("span");
      emoji.className = "task-icon";
      emoji.textContent = item.icon;
      const body = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = item.title;
      const desc = document.createElement("small");
      desc.textContent = item.description;
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.linkText + " ↗";
      body.append(title, desc, link);
      row.append(emoji, body);
      card.appendChild(row);
    });
    const disclaimer = document.createElement("p");
    disclaimer.className = "disclaimer";
    disclaimer.textContent = "Important: This is an introductory checklist, not a final eligibility assessment. Check the official service for your nationality, permission and circumstances. CICAN ARRIVE is independent and does not make government decisions.";
    card.appendChild(disclaimer);
    conversation.appendChild(card);
    const restart = document.createElement("button");
    restart.className = "restart-button";
    restart.type = "button";
    restart.textContent = "↻ Start again";
    restart.addEventListener("click", reset);
    conversation.appendChild(restart);
    input.disabled = true;
    send.disabled = true;
    input.placeholder = "Your starter map is ready!";
    conversation.scrollTop = conversation.scrollHeight;
  }

  function reset() {
    Object.keys(state).forEach(k => state[k] = null);
    state.step = 0;
    conversation.innerHTML = "";
    input.disabled = false;
    send.disabled = true;
    input.placeholder = "Type EU or non-EU to begin…";
    progressWrap.hidden = true;
    addMessage("Fresh start! ☘️ Which journey are we taking?");
    const choices = document.createElement("div");
    choices.className = "choice-grid";
    choices.id = "entry-choices";
    choices.innerHTML = '<button class="choice-card eu-choice" data-path="eu" type="button"><span class="choice-emoji">🇪🇺</span><strong>EU / EEA / Swiss citizen</strong><small>My journey starts in Europe</small><span class="choice-arrow">Let’s go →</span></button><button class="choice-card non-eu-choice" data-path="non-eu" type="button"><span class="choice-emoji">🌍</span><strong>Non-EU citizen</strong><small>My journey starts elsewhere</small><span class="choice-arrow">Let’s go →</span></button>';
    conversation.appendChild(choices);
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

  function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      voiceStatus.textContent = "Voice input isn't available in this browser. You can still type or tap the answer buttons.";
      voiceStatus.classList.add("error");
      mic.disabled = true;
      mic.title = "Voice input is not supported by this browser";
      return;
    }
    recognition = new SpeechRecognition();
    recognition.lang = voiceLanguage.value;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      mic.classList.add("listening");
      voiceStatus.textContent = "Listening… go ahead, I'm all ears. 👂";
      voiceStatus.classList.remove("error");
    };
    recognition.onresult = event => {
      input.disabled = false;
      input.value = event.results[0][0].transcript;
      send.disabled = false;
      voiceStatus.textContent = "Got it! Check the words, then tap Send.";
      input.focus();
    };
    recognition.onerror = event => {
      voiceStatus.textContent = event.error === "not-allowed" ? "Microphone permission was blocked. You can enable it in your browser settings." : "Couldn't hear that clearly. Try again or use the buttons.";
      voiceStatus.classList.add("error");
    };
    recognition.onend = () => mic.classList.remove("listening");
  }

  $("voice-language").addEventListener("change", () => {
    if (recognition) recognition.lang = voiceLanguage.value;
    voiceStatus.textContent = "Voice recognition language set. Spoken replies use your browser's available voice.";
  });
  mic.addEventListener("click", () => {
    if (!recognition) return;
    try { recognition.start(); } catch (_) { voiceStatus.textContent = "One moment — the microphone is already listening."; }
  });
  soundToggle.addEventListener("click", () => {
    speakReplies = !speakReplies;
    soundToggle.textContent = speakReplies ? "🔈" : "🔊";
    soundToggle.setAttribute("aria-label", speakReplies ? "Turn spoken replies off" : "Turn spoken replies on");
    voiceStatus.textContent = speakReplies ? "Spoken replies are on (using your browser's voice)." : "Spoken replies are off.";
  });
  function handleTypedAnswer(value) {
    const text = value.toLowerCase();
    if (!state.pathway) {
      if (/\b(eu|european|eea|swiss|europe)\b/.test(text)) return startPathway("eu");
      if (/\b(non.?eu|outside europe|not eu|other country|non european)\b/.test(text)) return startPathway("non-eu");
      addMessage("Just tell me EU / EEA / Swiss, or non-EU. Two doors, one big Irish adventure! 🚪");
      return;
    }
    const match = activeOptions.find(([, label]) => {
      const key = label.toLowerCase();
      return text === key || text.includes(key) || key.split(/[ /]+/).some(word => word.length > 3 && text.includes(word));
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
  bindEntryChoices();
  initSpeechRecognition();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
})();