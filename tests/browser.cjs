const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png"
};

async function main() {
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) && file !== path.join(root, "index.html")) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        res.writeHead(404).end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store"
      });
      res.end(data);
    });
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const base = "http://127.0.0.1:" + address.port + "/";
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  async function answer(label) {
    const button = page.locator(".option-button").filter({ hasText: label }).first();
    await button.waitFor({ state: "visible" });
    await button.click();
  }

  async function restart(pathway) {
    await page.locator(".restart-button").click();
    const card = page.locator('[data-path="' + pathway + '"]');
    await card.waitFor({ state: "visible" });
    await card.click();
  }

  try {
    await page.goto(base, { waitUntil: "domcontentloaded" });
    assert.match(await page.title(), /CICAN ARRIVAL DUBLIN/);
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://cicangeorgealin.github.io/cican-arrive-ireland/");
    assert.equal(await page.locator('meta[property="og:type"]').getAttribute("content"), "website");

    // Keyboard users receive a strong visible focus indicator.
    await page.keyboard.press("Tab");
    const focusStyle = await page.evaluate(() => {
      const element = document.activeElement;
      const style = getComputedStyle(element);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    assert.notEqual(focusStyle.outlineStyle, "none", "keyboard focus must be visible");
    assert.notEqual(focusStyle.outlineWidth, "0px", "keyboard focus must have a visible outline");

    // The seven-character roster is visible; visitor-avatar choice is optional and device-local.
    assert.equal(await page.locator("#cast-grid .cast-card").count(), 7);
    assert.ok(await page.locator("#cast-grid .cast-card").filter({ hasText: "CICAN" }).count());
    assert.ok(await page.locator("#cast-grid .cast-card").filter({ hasText: "Council & Community Guide" }).count());
    assert.ok(await page.locator("#cast-grid .cast-card").filter({ hasText: "Rights & Justice Guide" }).count());
    assert.equal(await page.locator('[data-visitor-avatar="man"]').getAttribute("aria-pressed"), "true");
    await page.locator('[data-visitor-avatar="woman"]').click();
    assert.equal(await page.locator('[data-visitor-avatar="woman"]').getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => localStorage.getItem("cican-arrival-visitor-avatar-v1")), "woman");
    await page.locator('[data-visitor-avatar="man"]').click();
    assert.equal(await page.locator('[data-visitor-avatar="man"]').getAttribute("aria-pressed"), "true");

    // Ask CICAN AI is a second mode inside the same chat card; it safely returns reviewed RTB evidence when available.
    await page.locator("#ask-ai-mode-button").click();
    await page.locator("#ask-ai-panel").waitFor({ state: "visible" });
    assert.equal(await page.locator("#arrival-mode-panel").isVisible(), false);
    await page.locator("#ai-chat-input").fill("How do I challenge a notice of termination?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation").getByText("Council & Community Guide", { exact: true }).waitFor({ state: "visible" });
    const aiReply = await page.locator("#ai-conversation").innerText();
    assert.match(aiReply, /I found reviewed CICAN information/);
    assert.match(aiReply, /Residential Tenancies Board/);
    assert.ok(await page.locator("#ai-conversation .ai-evidence-card").count() >= 1);
    assert.match(aiReply, /Challenging a notice of termination/);
    await page.locator("#ai-chat-input").fill("What about the deadline?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const followUpEvidence = (await page.locator("#ai-conversation .ai-evidence-card").allInnerTexts()).join("\\n");
    assert.match(followUpEvidence, /90 days/);
    assert.match(followUpEvidence, /28 days/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("What about the deadline?");
    await page.locator("#ai-send-button").click();
    assert.equal(await page.locator("#ai-conversation .ai-evidence-card").count(), 0,
      "clearing the conversation must also clear follow-up context");
    assert.match(await page.locator("#ai-conversation").innerText(), /Is your question mainly about/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How much annual leave do employees get in Ireland?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const evidenceText = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(evidenceText, /Workplace Relations Commission/);
    assert.equal(await page.locator("#ai-conversation .ai-evidence-card a").first().getAttribute("href"), "https://www.workplacerelations.ie/en/what_you_should_know/leave/annual-leave/");
    assert.match(evidenceText, /Editorial check: CICAN editorial source check \(AI-assisted\) \(not legal-professional approval\)/);
    const evidenceCard = page.locator("#ai-conversation .ai-evidence-card").first();
    assert.match(evidenceText, /Relevant source sections: Annual Leave/);
    const limits = evidenceCard.locator("details.ai-evidence-limits");
    assert.equal(await limits.count(), 1, "evidence card should expose the source limitations");
    await limits.locator("summary").click();
    assert.match(await limits.innerText(), /does not calculate an individual's leave balance/i);
    assert.match(await limits.innerText(), /does not cover every special leave type/i);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=minimum]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const minimumWageEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(minimumWageEvidence, /Workplace Relations Commission/);
    assert.match(minimumWageEvidence, /14\.15|€14\.15/);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=faulty]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const faultyGoodsEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(faultyGoodsEvidence, /Competition and Consumer Protection Commission/);
    assert.match(faultyGoodsEvidence, /30 days/);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=personal]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const accessEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(accessEvidence, /Data Protection Commission/);
    assert.match(accessEvidence, /one month/);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=PPS]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const ppsEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(ppsEvidence, /Department of Social Protection/);
    assert.match(ppsEvidence, /looking for work/i);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=Child]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const childBenefitEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(childBenefitEvidence, /Child Benefit/);
    assert.match(childBenefitEvidence, /verified MyGovID/);
    await page.locator("#ai-clear-button").click();
    await page.locator("[data-ai-query*=Habitual]").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const hrcEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(hrcEvidence, /Department of Social Protection/);
    assert.match(hrcEvidence, /five factors/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("My landlord gave me a notice of termination in 2026. What should I check?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const noticeEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(noticeEvidence, /Residential Tenancies Board/); assert.match(noticeEvidence, /1 March 2026/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I am homeless in Dublin and need emergency accommodation");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const homelessEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(homelessEvidence, /1800 707 707/); assert.match(homelessEvidence, /10am[–-]10pm/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How do I appeal a social welfare decision?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const appealEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(appealEvidence, /Department of Social Protection/); assert.match(appealEvidence, /60 days/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("My landlord will not fix damp and heating in my rented home");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const repairsEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(repairsEvidence, /Minimum standards for rental properties/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("My landlord wants to increase my rent, is the increase legal?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const rentEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(rentEvidence, /Setting and reviewing private rents/);
    assert.match(rentEvidence, /2% or CPI/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How do I qualify for HAP and what rent do I pay?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const hapEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(hapEvidence, /How to qualify/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I am homeless in Dublin, can Homeless HAP help with a deposit?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const homelessHapEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(homelessHapEvidence, /Information for tenants/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("Can I apply for social housing if I am a foreign national?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const eligibilityEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(eligibilityEvidence, /Case Study: Local authorities used outdated circular/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How do I apply for council housing and choose areas?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const applicationEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(applicationEvidence, /Applying for Social Housing Support/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("What is the income limit for council housing in Dublin?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const incomeEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(incomeEvidence, /€40,000/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I am on the housing list, what if I refuse a council house?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const waitingListEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(waitingListEvidence, /The Ombudsman and complaints about local authorities/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("The council refused my housing application. Can I complain to the Ombudsman?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const complaintEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(complaintEvidence, /The Ombudsman and complaints about local authorities/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I am an EU citizen and the council refused my housing application because I am not working");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const residenceEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(residenceEvidence, /outdated circular/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("My medical card application was refused. How can I appeal?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const medicalAppealEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(medicalAppealEvidence, /Appeal a medical card decision/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How do I complain about an HSE hospital service?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const hseComplaintEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(hseComplaintEvidence, /Your Service Your Say/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How do I register my child for a free GP visit card under age 8?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const underEightEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(underEightEvidence, /Under 8s GP visit card/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("Three GPs refused to accept me for a medical card. What can I do?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const gpAccessEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(gpAccessEvidence, /GPs who accept medical cards or GP visit cards/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How much do I pay for medicines under the Drugs Payment Scheme?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const dpsEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(dpsEvidence, /Drugs Payment Scheme card/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("Can my next of kin consent to medical treatment for me?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const consentEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(consentEvidence, /HSE Consent Policy/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("My GP is closed and I need an urgent doctor tonight");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const outOfHoursEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(outOfHoursEvidence, /When to go to a GP out of hours/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("How does triage work in an emergency department?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const triageEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(triageEvidence, /The emergency department/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I ran out of my prescribed medicine. Can a pharmacy give an emergency supply?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const emergencySupplyEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(emergencySupplyEvidence, /Advice on Emergency Supply/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("Can a pharmacist prescribe treatment for an uncomplicated UTI?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const commonConditionsEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(commonConditionsEvidence, /Frequently Asked Questions for the Public/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("Can I get free pregnancy care without a medical card?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const maternityEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(maternityEvidence, /Going public for maternity care/);
    await page.locator("#ai-clear-button").click();
    await page.locator("#ai-chat-input").fill("I am pregnant and have bleeding. Where do I go?");
    await page.locator("#ai-send-button").click();
    await page.locator("#ai-conversation .ai-evidence-card").first().waitFor({ state: "visible" });
    const maternityEmergencyEvidence = await page.locator("#ai-conversation .ai-evidence-card").first().innerText();
    assert.match(maternityEmergencyEvidence, /When to go to maternity emergency services/);
    await page.locator("#arrival-mode-button").click();
    assert.equal(await page.locator("#arrival-mode-panel").isVisible(), true);
    assert.equal(await page.locator("#ask-ai-panel").isVisible(), false);

    // Common Travel Area route
    await page.locator('[data-path="cta"]').click();
    await answer("Work");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("I have a job");
    let result = await page.locator(".result-card").innerText();
    assert.match(result, /Understand your Common Travel Area rights/);
    assert.match(result, /Prepare to open a bank account/);
    assert.match(result, /valid photo ID and recent proof of address/);
    assert.doesNotMatch(result, /Check your first registration/);

    // Verify the host, newcomer interjections and official information checkpoint.
    const ctaConversation = await page.locator("#conversation").innerText();
    assert.match(ctaConversation, /I'll be your host/);
    assert.match(ctaConversation, /A job is exciting — but I had questions about PPS Numbers and starting work/);
    assert.match(ctaConversation, /official information checkpoint/);
    assert.match(ctaConversation, /fictional Garda information character, not a real officer/);
    assert.ok(await page.locator("#conversation .character-avatar.tourist-green").count() > 0);
    assert.equal(await page.locator("#conversation .character-avatar.tourist-yellow").count(), 0);
    assert.ok(await page.locator("#conversation .character-avatar.garda").count() > 0);

    // EU / EEA / Swiss route
    await restart("eu");
    await answer("Work");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("I have a job");
    await answer("More than 3 months");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Prepare your EU \/ EEA \/ Swiss arrival document/);
    assert.match(result, /Know your EU \/ EEA \/ Swiss residence rights/);

    // EU / EEA / Swiss short stay must not inherit non-EU visa or registration tasks.
    await restart("eu");
    await answer("Something else");
    await answer("Arriving soon");
    await answer("Temporary accommodation");
    await answer("Not working / studying");
    await answer("Up to 3 months");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /EU \/ EEA \/ Swiss entry information/i);
    assert.doesNotMatch(result, /Check whether your nationality needs an Irish visa/);
    assert.doesNotMatch(result, /Check your first registration/);
    assert.doesNotMatch(result, /Check that you have permission to work before starting a job/);

    // Non-EU short stay and temporary accommodation
    await restart("non-eu");
    await answer("Something else");
    await answer("Arriving soon");
    await answer("Temporary accommodation");
    await answer("Not working / studying");
    await answer("90 days or less");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check whether your nationality needs an Irish visa/);
    assert.match(result, /Read your landing stamp after admission/);
    assert.match(result, /expiry date/);
    assert.match(result, /Check that you have permission to work before starting a job/);
    assert.match(result, /Protect your temporary accommodation booking/);
    assert.doesNotMatch(result, /TENANCY INFORMATION/);
    assert.doesNotMatch(result, /FIND AN EIRCODE/);
    assert.doesNotMatch(await page.locator("#conversation").innerText(), /Have you already been granted permission to remain in Ireland/);

    // Family route asks for sponsor status only when joining someone already in Ireland.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("I'm joining family already in Ireland");
    await answer("An Irish citizen");
    await answer("Spouse or civil partner");
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check the Irish-citizen family route/);
    assert.match(result, /cannot assess eligibility/);
    assert.match(await page.locator("#conversation").innerText(), /This helps us find official guidance; it does not decide eligibility/);

    // A non-EU visitor joining an EU/EEA/Swiss sponsor must receive the sponsor's EU Treaty Rights route only.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("I'm joining family already in Ireland");
    await answer("An EU / EEA / Swiss citizen");
    await answer("Spouse or civil partner");
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check the EU Treaty Rights family route/);
    assert.doesNotMatch(result, /Check the family reunification route/);
    assert.doesNotMatch(result, /Check the current family reunification policy/);

    // An EU citizen bringing non-EU family members later receives EU Treaty Rights guidance, not the non-EEA sponsor policy.
    await restart("eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("More than 3 months");
    await answer("My family will join me later");
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check EU Treaty Rights for family members/);
    assert.match(result, /exercising free-movement rights in Ireland/);
    assert.doesNotMatch(result, /Check the current family reunification policy/);

    // Child arrival question is conditional and distinguishes who is travelling.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("We're arriving together");
    await answer("Yes, children are involved");
    await answer("The child is arriving with me");
    await answer("Yes, a child is under 8");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Find schools and contact them about enrolment/);
    assert.match(result, /Prepare the child's travel and care documents/);
    assert.match(result, /Check your child's vaccination record/);
    assert.match(result, /Connect with child health and public health nursing/);
    assert.match(result, /Register an eligible child under 8 for a GP Visit Card/);
    assert.doesNotMatch(result, /Check the correct parent-and-child residence route/);

    // A parent joining a child already in Ireland gets a route-specific caution.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("We're arriving together");
    await answer("Yes, children are involved");
    await answer("I'm joining a child already in Ireland");
    await answer("No, all children are 8 or older");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check the correct parent-and-child residence route/);
    assert.match(result, /does not automatically give permission to enter/);
    assert.match(result, /Connect with child health and public health nursing/);
    assert.doesNotMatch(result, /Register an eligible child under 8 for a GP Visit Card/);

    // No children means no child-arrival follow-up or child-specific tasks.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("We're arriving together");
    await answer("No children");
    assert.doesNotMatch(await page.locator("#conversation").innerText(), /Which best describes the child's arrival situation/);
    result = await page.locator(".result-card").innerText();
    assert.doesNotMatch(result, /Find schools and contact them about enrolment/);
    assert.doesNotMatch(result, /Check your child's vaccination record/);
    assert.doesNotMatch(result, /Does this include a child under 8/);

    // Other relatives are not treated as automatically eligible under the Irish-national route.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("I'm joining family already in Ireland");
    await answer("An Irish citizen");
    await answer("Another family member");
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check the exceptional Irish-national family route/);
    assert.match(result, /generally not eligible unless exceptional circumstances arise/);

    // Dependent adult relatives receive an explicit warning about higher thresholds and dependency.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("I'm joining family already in Ireland");
    await answer("A non-EU citizen with Irish residence permission");
    await answer("Adult child who may be dependent");
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /potentially dependent adult child/);
    assert.match(result, /serious medical or psychological dependency/);

    // Sponsor status is not asked for people arriving together.
    await restart("non-eu");
    await answer("Join family");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("Not working / studying");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    await answer("We're arriving together");
    assert.doesNotMatch(await page.locator("#conversation").innerText(), /Which description best fits the person you're joining/);
    await answer("No children");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check the family reunification route/);

    // Non-EU long stay asks the additional permission question
    await restart("non-eu");
    await answer("Work");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("I have a job");
    await answer("Yes, more than 90 days");
    await answer("Not yet / still checking");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Confirm your permission and registration route/);
    assert.match(result, /Read your landing stamp after admission/);

    // Non-EU long stay with permission already granted: show the first-registration instructions.
    await restart("non-eu");
    await answer("Work");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("I have a job");
    await answer("Yes, more than 90 days");
    await answer("Yes, I have permission");
    result = await page.locator(".result-card").innerText();
    assert.match(result, /Check your first registration/);
    assert.match(result, /landing stamp/);
    assert.match(result, /book as soon as possible/);
    assert.match(result, /booking is free/);
    assert.match(result, /do not pay a third party/i);
    assert.doesNotMatch(result, /Confirm your permission and registration route/);

    // Reset controls must follow the selected UI language
    await page.selectOption("#ui-language", "ro");
    await page.locator(".restart-button").click();
    const ctaChoice = page.locator('[data-path="cta"]');
    await ctaChoice.waitFor({ state: "visible" });
    assert.match(await ctaChoice.innerText(), /Cetățean irlandez sau britanic/);
    await page.selectOption("#ui-language", "en");

    // Saving and restoring a checklist must survive a page reload
    await ctaChoice.click();
    await answer("Work");
    await answer("Arriving soon");
    await answer("I have a place");
    await answer("I have a job");
    const ctaWorkResult = await page.locator(".result-card").innerText();
    assert.match(ctaWorkResult, /Common Travel Area rights/);
    assert.doesNotMatch(ctaWorkResult, /Confirm your permission and registration route/);
    assert.doesNotMatch(ctaWorkResult, /Check whether your nationality needs an Irish visa/);
    assert.match(ctaWorkResult, /do not need an Irish visa or employment permit/i);
    const firstTask = page.locator('.task input[data-plan-check]').first();
    await firstTask.check();
    const mobileType = await page.evaluate(() => ({
      message: parseFloat(getComputedStyle(document.querySelector(".message")).fontSize),
      taskDescription: parseFloat(getComputedStyle(document.querySelector(".task small")).fontSize),
      taskLink: parseFloat(getComputedStyle(document.querySelector(".task a")).fontSize)
    }));
    assert.ok(mobileType.message >= 16, "mobile chat text should be at least 16px");
    assert.ok(mobileType.taskDescription >= 14, "mobile checklist descriptions should be at least 14px");
    assert.ok(mobileType.taskLink >= 14, "mobile checklist links should be at least 14px");
    await page.locator(".save-plan-button").click();
    assert.match(await page.locator(".progress-dashboard-status").innerText(), /Last saved on this device/);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator(".result-card").waitFor({ state: "visible" });
    assert.match(await page.locator("#conversation").innerText(), /Your saved plan has been restored/);
    assert.equal(await page.locator('.task input[data-plan-check]').first().isChecked(), true,
      "checked checklist tasks should survive reload");
    await page.locator(".clear-plan-button").click();
    assert.match(await page.locator(".progress-dashboard-status").innerText(), /Saved plan cleared/);

    // Spanish UI must translate the newcomer interjection, not just the controls.
    await page.selectOption("#ui-language", "es");
    await restart("cta");
    await page.locator('.option-button[data-i18n="Work"]').click();
    const spanishConversation = await page.locator("#conversation").innerText();
    assert.match(spanishConversation, /¡Un trabajo es emocionante!/);
    assert.doesNotMatch(spanishConversation, /A job is exciting — but I had questions/);
    await page.selectOption("#ui-language", "en");

    // Emergency signposting is visible before a visitor starts the questionnaire.
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const emergency = page.locator("#emergency-title");
    await emergency.waitFor({ state: "visible" });
    const emergencyText = await page.locator(".emergency-panel").innerText();
    assert.match(emergencyText, /call 112 or 999/i);
    assert.match(emergencyText, /not a walk-in service/);
    assert.match(emergencyText, /not an emergency line/);
    assert.equal(await page.locator('.emergency-panel a[href*="hse.ie"]').count(), 4);

    // Check mobile layout for horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    const dimensions = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      const scrollWidth = document.documentElement.scrollWidth;
      const offenders = [...document.querySelectorAll("body *")].map((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          id: element.id,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          scrollWidth: element.scrollWidth,
          overflowWrap: style.overflowWrap,
          whiteSpace: style.whiteSpace
        };
      }).filter((item) => item.right > width + 1 || item.left < -1 || item.scrollWidth > item.width + 2)
        .sort((a, b) => b.right - a.right).slice(0, 12);
      return { width, scrollWidth, offenders };
    });
    assert.ok(dimensions.scrollWidth <= dimensions.width + 1,
      "mobile page should not overflow horizontally: " + JSON.stringify(dimensions));
    await page.setViewportSize({ width: 320, height: 740 });
    const narrow = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
    assert.ok(narrow.scrollWidth <= narrow.width + 1, "320px layout should not overflow horizontally: " + JSON.stringify(narrow));

    // Ask CICAN AI must remain usable at narrow mobile width and Pixel 6 CSS width.
    await page.locator("#ask-ai-mode-button").click();
    assert.equal(await page.locator("#ask-ai-panel").isVisible(), true);
    const narrowAi = await page.evaluate(() => {
      const input = document.querySelector("#ai-chat-input");
      const send = document.querySelector("#ai-send-button");
      return {
        width: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
        inputWidth: Math.round(input.getBoundingClientRect().width),
        sendWidth: Math.round(send.getBoundingClientRect().width),
        sendVisible: !!(send.offsetWidth && send.offsetHeight)
      };
    });
    assert.ok(narrowAi.scrollWidth <= narrowAi.width + 1,
      "Ask CICAN AI must not overflow at 320px: " + JSON.stringify(narrowAi));
    assert.ok(narrowAi.inputWidth >= 100, "Ask CICAN AI input must remain practical at 320px: " + JSON.stringify(narrowAi));
    assert.ok(narrowAi.sendVisible && narrowAi.sendWidth >= 44,
      "Ask CICAN AI send button must remain accessible at 320px: " + JSON.stringify(narrowAi));

    await page.setViewportSize({ width: 412, height: 915 });
    const pixelAi = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      panelWidth: Math.round(document.querySelector("#ask-ai-panel").getBoundingClientRect().width),
      inputVisible: !!(document.querySelector("#ai-chat-input").offsetWidth)
    }));
    assert.ok(pixelAi.scrollWidth <= pixelAi.width + 1,
      "Ask CICAN AI must not overflow at Pixel 6 width: " + JSON.stringify(pixelAi));
    assert.ok(pixelAi.panelWidth > 0 && pixelAi.inputVisible,
      "Ask CICAN AI panel and input must be visible at Pixel 6 width: " + JSON.stringify(pixelAi));

    // Legal pages load and are available from the offline cache
    await page.goto(base + "privacy.html", { waitUntil: "domcontentloaded" });
    assert.match(await page.locator("h1").innerText(), /Privacy notice/);
    await page.goto(base + "sources.html", { waitUntil: "domcontentloaded" });
    assert.match(await page.locator("h1").innerText(), /Sources & methodology/);

    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistrations()).some((registration) => !!registration.active));
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await context.setOffline(true);
    await page.goto(base + "privacy.html", { waitUntil: "domcontentloaded" });
    assert.match(await page.locator("h1").innerText(), /Privacy notice/);
    await page.goto(base + "sources.html", { waitUntil: "domcontentloaded" });
    assert.match(await page.locator("h1").innerText(), /Sources & methodology/);
    await page.goto(base, { waitUntil: "domcontentloaded" });
    assert.match(await page.title(), /CICAN ARRIVAL DUBLIN/);
    await context.setOffline(false);

    assert.deepEqual(pageErrors, [], "browser should not report uncaught JavaScript errors");
    process.stdout.write("Browser smoke tests passed: CTA, EU, non-EU, family routes, conditional child-arrival situations, accommodation, language reset, save/restore, mobile layout, legal pages and offline cache.\n");
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
