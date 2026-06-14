/* ============================================================
   LearnWise AI — script.js
   Vanilla JS. Small, commented functions.

   CORE UI
     1) Dark mode (persisted)   2) Mobile nav
     3) Course search           4) Category filter
     5) Enroll toggle           6) Scroll/progress animations

   SMART FEATURES
     7) Profile store (localStorage)
     8) Onboarding modal -> personalized recommendations
     9) Settings modal -> Groq API key (bring-your-own-key)
    10) AI Study Buddy chat (Groq live + offline fallback)
    11) Daily streak + Santhanam-style "conscience" nudges
   ============================================================ */

/* ---------- tiny localStorage helper ---------- */
const Store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
  del(key) { localStorage.removeItem(key); },
};

const KEYS = {
  theme: "lw-theme",
  profile: "lw-profile",
  apiKey: "lw-groq-key",
  streak: "lw-streak",       // { count, lastDate }
  // --- AI Learning Alarm ---
  alarmGoal: "lw-alarm-goal",
  alarmTime: "lw-alarm-time",          // "HH:MM"
  alarmOn: "lw-alarm-on",              // boolean
  alarmLast: "lw-alarm-last",          // "YYYY-MM-DD HH:MM" (prevents repeat in same minute)
  // --- Sprint 1: companion features ---
  memory: "lw-memory",                 // [] Memory Spine records {date,type,text,topic}
  persona: "lw-persona",               // active mentor persona key
  enrolled: "lw-enrolled",             // [] {title, category, date, done}
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

document.addEventListener("DOMContentLoaded", () => {
  initDarkMode();
  initMobileNav();
  initCourseSearch();
  initCategoryFilter();
  initEnrollButtons();
  initScrollAnimations();

  initSettings();
  initOnboarding();
  initAiBuddy();
  initStreak();
  initAlarm();
  initPWA();
  initMentorSwitch();
  initFutureSelf();
  initGraveyard();
  runDailyNudge();
});

/* ============================================================
   PWA: register the service worker (enables offline + SW notifications)
   Service workers need HTTPS or localhost — they won't run on file://.
   ============================================================ */
function initPWA() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("sw.js").catch(() => { /* registration failed */ });
}

/* ============================================================
   1) Dark mode
   ============================================================ */
function initDarkMode() {
  const toggle = document.getElementById("themeToggle");
  if (Store.get(KEYS.theme) === "dark") document.body.classList.add("dark");
  toggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    Store.set(KEYS.theme, document.body.classList.contains("dark") ? "dark" : "light");
  });
}

/* ============================================================
   2) Mobile nav
   ============================================================ */
function initMobileNav() {
  const hamburger = document.getElementById("hamburger");
  const navLinks = document.getElementById("navLinks");
  hamburger.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    hamburger.classList.toggle("active", open);
    hamburger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  navLinks.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      hamburger.classList.remove("active");
      hamburger.setAttribute("aria-expanded", "false");
    })
  );
}

/* ============================================================
   3) + 4) Search & category filter (shared logic)
   ============================================================ */
function initCourseSearch() {
  document.getElementById("courseSearch").addEventListener("input", applyFilters);
}
function initCategoryFilter() {
  const chips = document.querySelectorAll("#categoryChips .chip");
  chips.forEach((chip) =>
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      applyFilters();
    })
  );
}
function applyFilters() {
  const activeChip = document.querySelector("#categoryChips .chip.active");
  const category = activeChip ? activeChip.dataset.filter : "all";
  const query = document.getElementById("courseSearch").value.trim().toLowerCase();
  let visible = 0;
  document.querySelectorAll(".course-card").forEach((card) => {
    const show =
      (category === "all" || card.dataset.category === category) &&
      card.dataset.title.includes(query);
    card.style.display = show ? "" : "none";
    if (show) visible++;
  });
  document.getElementById("noResults").hidden = visible !== 0;
}

/* ============================================================
   5) Enroll toggle
   ============================================================ */
function initEnrollButtons() {
  document.querySelectorAll(".enroll-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (btn.classList.contains("enrolled")) return;
      btn.classList.add("enrolled");
      btn.textContent = "Enrolled ✓";

      // Track the enrollment (feeds the Course Graveyard) + remember it
      const card = btn.closest(".course-card");
      const title = card?.querySelector("h3")?.textContent?.trim() || "A course";
      const category = card?.dataset.category || "";
      const list = Store.get(KEYS.enrolled, []);
      if (!list.some((c) => c.title === title)) {
        list.push({ title, category, date: new Date().toISOString().slice(0, 10), done: false });
        Store.set(KEYS.enrolled, list);
      }
      addMemory("enrolled", `Enrolled in "${title}"`, category);
      renderGraveyard();
    })
  );
}

/* ============================================================
   6) Scroll reveal + progress animation
   ============================================================ */
function initScrollAnimations() {
  const progressEls = document.querySelectorAll(".progress[data-target]");
  const pObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { animateProgress(e.target); obs.unobserve(e.target); }
    });
  }, { threshold: 0.4 });
  progressEls.forEach((el) => pObs.observe(el));

  const targets = document.querySelectorAll(
    ".section-head, .course-grid, .feature-grid, .dash-grid, .testi-grid, .pricing-grid, .hero-card, .chat"
  );
  targets.forEach((el) => el.classList.add("reveal"));
  const rObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  targets.forEach((el) => rObs.observe(el));
}
function animateProgress(el) {
  const target = parseInt(el.dataset.target, 10) || 0;
  const fill = el.querySelector(".progress-bar i");
  const label = el.querySelector(".progress-val");
  if (fill) fill.style.width = target + "%";
  let cur = 0;
  const step = Math.max(1, Math.round(target / 40));
  const t = setInterval(() => {
    cur += step;
    if (cur >= target) { cur = target; clearInterval(t); }
    if (label) label.textContent = cur + "%";
  }, 25);
}

/* ============================================================
   9) Settings modal — Groq API key (bring-your-own-key)
   ============================================================ */
function initSettings() {
  const overlay = document.getElementById("settingsOverlay");
  const openBtn = document.getElementById("settingsBtn");
  const closeBtn = document.getElementById("settingsClose");
  const input = document.getElementById("apiKeyInput");
  const saveBtn = document.getElementById("apiKeySave");
  const clearBtn = document.getElementById("apiKeyClear");

  const refreshStatus = () => {
    const has = !!Store.get(KEYS.apiKey);
    document.getElementById("apiStatus").textContent = has
      ? "Status: ✅ Live AI active (Groq)"
      : "Status: offline mode (built-in buddy)";
    const hint = document.getElementById("chatHint");
    if (hint) hint.style.display = has ? "none" : "";
  };

  openBtn.addEventListener("click", () => {
    input.value = Store.get(KEYS.apiKey) || "";
    openModal(overlay);
  });
  closeBtn.addEventListener("click", () => closeModal(overlay));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(overlay); });

  saveBtn.addEventListener("click", () => {
    const key = input.value.trim();
    if (key) Store.set(KEYS.apiKey, key); else Store.del(KEYS.apiKey);
    refreshStatus();
    closeModal(overlay);
  });
  clearBtn.addEventListener("click", () => {
    Store.del(KEYS.apiKey);
    input.value = "";
    refreshStatus();
  });

  refreshStatus();
}

/* ============================================================
   7) + 8) Onboarding -> profile -> personalized recommendations
   ============================================================ */
function initOnboarding() {
  const overlay = document.getElementById("onboardOverlay");
  const form = document.getElementById("onboardForm");
  const skip = document.getElementById("onboardSkip");

  // Show onboarding only on first visit (no saved profile)
  if (!Store.get(KEYS.profile)) openModal(overlay);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const profile = {
      name: document.getElementById("obName").value.trim() || "Learner",
      goal: document.getElementById("obGoal").value.trim(),
      level: document.getElementById("obLevel").value,
      time: document.getElementById("obTime").value,
    };
    Store.set(KEYS.profile, profile);
    addMemory("goal", `Wants to learn ${profile.goal} (${profile.level}, ${profile.time}/day)`, profile.goal);
    closeModal(overlay);
    applyPersonalization(profile);
  });

  skip.addEventListener("click", () => closeModal(overlay));

  // If a profile already exists, personalize right away
  const existing = Store.get(KEYS.profile);
  if (existing) applyPersonalization(existing);
}

/* Map a free-text goal to one of our course categories */
function goalToCategory(goal) {
  const g = (goal || "").toLowerCase();
  if (/(spring|java|web|html|css|javascript|react|frontend|backend|full)/.test(g)) return "web";
  if (/(ai|ml|machine|deep|llm|prompt|neural)/.test(g)) return "ai";
  if (/(cloud|aws|azure|gcp|devops|docker|kubernetes)/.test(g)) return "cloud";
  if (/(ui|ux|design|figma)/.test(g)) return "uiux";
  if (/(data|analyt|pandas|sql|statistic)/.test(g)) return "data";
  return "all";
}

/* Greet the user + surface a recommendation banner */
function applyPersonalization(profile) {
  const banner = document.getElementById("recoBanner");
  const text = document.getElementById("recoText");
  const applyBtn = document.getElementById("recoApply");
  const cat = goalToCategory(profile.goal);

  text.innerHTML = `Hi <b>${escapeHtml(profile.name)}</b>! Based on “<b>${escapeHtml(profile.goal || "your goals")}</b>” (${profile.level}, ${profile.time}/day), here are your picks 👇`;
  banner.hidden = false;

  // Clicking the banner button filters courses to the matched category
  applyBtn.onclick = () => {
    const chip = document.querySelector(`#categoryChips .chip[data-filter="${cat}"]`)
      || document.querySelector('#categoryChips .chip[data-filter="all"]');
    document.querySelectorAll("#categoryChips .chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    applyFilters();
    document.getElementById("courses").scrollIntoView({ behavior: "smooth" });
  };
}

/* ============================================================
   SPRINT 1a) MEMORY SPINE — long-term learner memory
   The AI behaves like a companion that remembers you, not a
   stateless chatbot. Records are tiny facts about the learner.
   ============================================================ */
function addMemory(type, text, topic = "") {
  const mem = Store.get(KEYS.memory, []);
  mem.push({ date: new Date().toISOString().slice(0, 10), type, text, topic });
  // Keep the log bounded (most recent 120 records)
  Store.set(KEYS.memory, mem.slice(-120));
  updateMemoryBadge();
}

/* Build a short text digest of what we remember, for AI prompts */
function memoryDigest(limit = 12) {
  const mem = Store.get(KEYS.memory, []);
  if (!mem.length) return "";
  const recent = mem.slice(-limit);
  return recent.map((m) => `- (${m.date}) ${m.type}: ${m.text}`).join("\n");
}

/* Count of distinct things remembered, surfaced in the chat header */
function updateMemoryBadge() {
  const el = document.getElementById("memoryBadge");
  if (!el) return;
  const n = Store.get(KEYS.memory, []).length;
  el.textContent = n ? `🧠 remembers ${n}` : "🧠 learning about you";
}

/* ============================================================
   SPRINT 1b) MENTOR PERSONAS — swappable AI personalities
   Same memory of you, different voice/goal.
   ============================================================ */
const PERSONAS = {
  friendly: { label: "😊 Friendly", temp: 0.8,
    prompt: "You are a warm, encouraging mentor. Celebrate small wins, never shame. Optimize for the learner not quitting." },
  strict: { label: "🧐 Strict", temp: 0.5,
    prompt: "You are a strict, no-excuses mentor. Be short and direct, hold deadlines, call out procrastination plainly but never cruelly." },
  founder: { label: "🚀 Founder", temp: 0.85,
    prompt: "You are a startup founder mentor. Speak in leverage, MVPs and shipping. Push bias-to-action: 'build the ugly version this week'." },
  staff: { label: "🛠️ Staff Engineer", temp: 0.6,
    prompt: "You are a calm staff engineer. Emphasize fundamentals, debugging and building real projects over tutorial-hopping. Be precise." },
  pm: { label: "📋 Product Manager", temp: 0.7,
    prompt: "You are a product manager mentor. Focus on scope, prioritization and the smallest valuable outcome this week." },
  santhanam: { label: "😎 Santhanam", temp: 0.95,
    prompt: "You are a Chennai Tanglish comedy mentor with Santhanam energy. Roast procrastination with humour, but hide genuinely useful advice inside the jokes. Mix Tamil + English naturally." },
  coach: { label: "🔥 Coach", temp: 0.85,
    prompt: "You are an identity-based motivational coach. Frame learning around who the person is becoming ('you're becoming someone who finishes')." },
};
function activePersona() {
  return PERSONAS[Store.get(KEYS.persona)] || PERSONAS.santhanam;
}

function initMentorSwitch() {
  const wrap = document.getElementById("personaBar");
  if (!wrap) return;
  const current = Store.get(KEYS.persona) || "santhanam";

  Object.entries(PERSONAS).forEach(([key, p]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "persona-chip" + (key === current ? " active" : "");
    btn.textContent = p.label;
    btn.dataset.key = key;
    btn.addEventListener("click", () => {
      Store.set(KEYS.persona, key);
      wrap.querySelectorAll(".persona-chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      showNudge(`Mentor switched to ${p.label} da. Try asking again! 🎭`);
    });
    wrap.appendChild(btn);
  });
  updateMemoryBadge();
}

/* ============================================================
   10) AI Study Buddy chat (Groq live + offline fallback)
   ============================================================ */
function initAiBuddy() {
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const chatBody = document.getElementById("chatBody");
  const suggestions = document.getElementById("chatSuggestions");

  // Quick-suggestion chips fill the input and send
  suggestions.querySelectorAll(".chip-q").forEach((btn) =>
    btn.addEventListener("click", () => sendMessage(btn.textContent.trim(), chatBody))
  );

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = "";
    sendMessage(q, chatBody);
  });
}

async function sendMessage(question, chatBody) {
  addMessage(chatBody, "user", `<p>${escapeHtml(question)}</p>`);
  const typing = addMessage(chatBody, "ai", `<span class="typing"><span></span><span></span><span></span></span>`);

  // Remember what the learner asks about (Memory Spine)
  addMemory("question", question.slice(0, 140));

  const apiKey = Store.get(KEYS.apiKey);
  try {
    const reply = apiKey
      ? await askGroq(question, apiKey)
      : offlineReply(question);
    typing.innerHTML = reply;
  } catch (err) {
    // If the API fails (bad key, rate limit, offline), fall back gracefully
    typing.innerHTML = offlineReply(question) +
      `<p class="api-err">⚠️ Live AI unavailable (${escapeHtml(err.message)}). Showing built-in answer.</p>`;
  }
  scrollChat(chatBody);
}

/* Generic, reusable Groq call (OpenAI-compatible). Returns raw text.
   Used by the chat, Future Self engine and Course Graveyard. */
async function groqChat(messages, { temperature = 0.8, maxTokens = 600 } = {}) {
  const apiKey = Store.get(KEYS.apiKey);
  if (!apiKey) throw new Error("no key");
  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: GROQ_MODEL, temperature, max_tokens: maxTokens, messages }),
  });
  if (!res.ok) throw new Error(res.status === 401 ? "invalid key" : `HTTP ${res.status}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || "";
}

/* The buddy chat — now persona-aware AND memory-aware */
async function askGroq(question, _apiKey) {
  const profile = Store.get(KEYS.profile) || {};
  const persona = activePersona();
  const digest = memoryDigest();

  const system =
    `${persona.prompt} You are 'LearnWise Buddy', a long-term learning companion (not a one-off chatbot). ` +
    "Give crisp, practical answers; when asked how to learn something, give a numbered 5-7 step roadmap. " +
    "Keep it short and punchy. End with a one-line motivational punch. Use minimal emojis." +
    (profile.name ? ` The learner's name is ${profile.name}.` : "") +
    (profile.goal ? ` Their goal: learn ${profile.goal} (${profile.level}, ${profile.time}/day).` : "") +
    (digest ? `\n\nWhat you remember about this learner (reference it naturally when relevant):\n${digest}` : "");

  const text = await groqChat(
    [{ role: "system", content: system }, { role: "user", content: question }],
    { temperature: persona.temp, maxTokens: 600 }
  );
  return mdToHtml(text || "Hmm, reply varala da. Try again!");
}

/* Offline fallback: keyword-based roadmaps + motivation */
function offlineReply(question) {
  const q = question.toLowerCase();

  if (/motivat|roast|lazy|procrastinat|bored|tired/.test(q)) {
    return `<p>${randomOf(NUDGES.hype)}</p>`;
  }

  const roadmaps = {
    "spring|java": ["Core Java — OOP, collections, exceptions", "Maven/Gradle basics", "Spring Core — beans & DI", "Spring Boot — REST APIs, starters", "Spring Data JPA + MySQL/Postgres", "Build a CRUD API, then add JWT auth"],
    "python": ["Syntax, data types, loops, functions", "Lists/dicts/sets + comprehensions", "OOP + modules & pip", "File handling + error handling", "A library: requests / pandas", "Build a mini project (scraper or CLI)"],
    "react|frontend|web|html|css|javascript": ["HTML5 + semantic structure", "CSS + Flexbox/Grid + responsive", "JavaScript ES6 — DOM, fetch, async", "A framework: React (components, hooks)", "State + routing + API calls", "Deploy a project to GitHub Pages/Vercel"],
    "ai|ml|machine|deep": ["Python + NumPy/Pandas", "Math basics — stats & linear algebra", "ML core — regression, classification (scikit-learn)", "Deep learning — neural nets (PyTorch/TF)", "One domain — NLP or vision", "Kaggle project end-to-end"],
    "cloud|aws|devops|docker": ["Linux + networking basics", "One cloud — AWS core (EC2, S3, IAM)", "Docker — images & containers", "CI/CD basics (GitHub Actions)", "Kubernetes fundamentals", "Deploy a containerized app"],
    "data|sql|analyt": ["Excel/Sheets fundamentals", "SQL — joins, aggregates, subqueries", "Python — pandas & numpy", "Visualization — matplotlib/Power BI", "Statistics for analysis", "A data project + dashboard"],
    "ui|ux|design|figma": ["Design principles — hierarchy, contrast", "Color, typography & spacing", "Figma — components & auto-layout", "Wireframes -> prototypes", "User research + usability", "Build a portfolio case study"],
  };

  for (const keys in roadmaps) {
    if (new RegExp(keys).test(q)) {
      const topic = q.replace(/.*(learn|become|study|how to|roadmap (to|for)?)/, "").trim() || "this";
      const steps = roadmaps[keys].map((s) => `<li>${s}</li>`).join("");
      return `<p><strong>Roadmap 🗺️</strong></p><ol>${steps}</ol>` +
        `<p style="margin-top:8px">${randomOf(NUDGES.hype)}</p>`;
    }
  }

  // Generic helpful fallback
  return `<p>Nalla kelvi da! 👌 General-a edhuvum kathukka:</p>
    <ol>
      <li>Basics-a clear-a puriyanum (fundamentals first)</li>
      <li>Daily ${(Store.get(KEYS.profile)?.time) || "1 hour"} fix pannu</li>
      <li>Padichadha udane practice / mini project pannu</li>
      <li>Oru community/forum join pannu doubts kekka</li>
      <li>Weekly-a un progress review pannu</li>
    </ol>
    <p style="margin-top:8px">${randomOf(NUDGES.hype)} <em>(Pro tip: ⚙️ Settings-la Groq key podu — live AI smarter-a reply pannum!)</em></p>`;
}

/* ============================================================
   11) Daily streak + Santhanam-style conscience nudges
   ============================================================ */
const NUDGES = {
  hype: [
    "Dei, one hour podhum da — adhukaaga Netflix-a konjam pause pannu! 😎",
    "Consistency dhaan king da. Inniku oru step, naala oru step — semma!",
    "Un future self ipo oru second padichuttaan. Nee?? Catch up pannu da! 🔥",
    "Slow-a porenu kavala vendaam — stop pannaama po, adhu dhaan mukkiyam!",
    "Ipo padikkala-na, naala 'I'll start tomorrow' loop-la maatikuva da 😂",
  ],
  missed: [
    "Ennada, ennaye marandhutiya? 🥲 One second-aavadhu padichu kaattu da, partha!",
    "Streak pochu da... paravala, inniku restart pannalaam. Vaa! 🔥",
    "Naala naala-nu sonna, naala epovum varadhu da. Inniku pannu! 😤",
    "Un books unna miss pannudhu da 📚 Konjam neram vandhuda!",
  ],
  back: [
    "Welcome back da! 🔥 Streak-a kaapathu, oru session pannu!",
    "Vandhutiya? Sema! Inniku padichu streak +1 pannu da 😎",
  ],
  praise: [
    "Inniku mudichita?! 🔥 Semma consistency da, ipdiye po!",
    "Streak fire-la iruku da! 🚀 Proud of you, partha!",
  ],
};

function todayStr() { return new Date().toISOString().slice(0, 10); }
function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

function initStreak() {
  const btn = document.getElementById("studiedBtn");
  renderStreak();
  btn.addEventListener("click", () => {
    const s = Store.get(KEYS.streak, { count: 0, lastDate: null });
    const today = todayStr();
    if (s.lastDate === today) {
      showNudge(randomOf(NUDGES.praise));
      return; // already counted today
    }
    const gap = s.lastDate ? daysBetween(s.lastDate, today) : 1;
    s.count = gap === 1 ? s.count + 1 : 1; // consecutive day -> +1, else reset
    s.lastDate = today;
    Store.set(KEYS.streak, s);
    addMemory("win", `Studied today — streak now ${s.count} day(s)`);
    renderStreak();
    launchConfetti();
    showNudge(randomOf(NUDGES.praise));
  });
}

function renderStreak() {
  const s = Store.get(KEYS.streak, { count: 0, lastDate: null });
  document.getElementById("streakCount").textContent = s.count;
  const msg = document.getElementById("streakMsg");
  if (s.lastDate === todayStr()) msg.textContent = "Inniku done da! 🔥 Naala miss pannaadhe!";
  else if (s.count > 0) msg.textContent = "Streak alive da — inniku padichu +1 pannu!";
  else msg.textContent = "Start your streak today da! 🚀";
}

/* Decide which nudge to show on load, based on last study date */
function runDailyNudge() {
  const s = Store.get(KEYS.streak, { count: 0, lastDate: null });
  const profile = Store.get(KEYS.profile);
  const name = profile?.name ? `${profile.name}, ` : "";
  let msg;

  if (!s.lastDate) {
    if (!profile) return; // brand-new user mid-onboarding — don't nag yet
    msg = `${name}${randomOf(NUDGES.hype)}`;
  } else {
    const gap = daysBetween(s.lastDate, todayStr());
    if (gap === 0) msg = `${name}${randomOf(NUDGES.hype)}`;
    else if (gap === 1) msg = `${name}${randomOf(NUDGES.back)}`;
    else { msg = `${name}${randomOf(NUDGES.missed)}`; addMemory("struggle", `Missed sessions — ${gap} days since last study`); }
  }
  // Show after a short delay so it feels like a notification
  setTimeout(() => showNudge(msg), 2500);
}

function showNudge(text) {
  const toast = document.getElementById("nudgeToast");
  document.getElementById("nudgeText").textContent = text;
  toast.hidden = false;
  toast.classList.add("show");
  clearTimeout(showNudge._t);
  showNudge._t = setTimeout(() => hideNudge(), 9000);
}
function hideNudge() {
  const toast = document.getElementById("nudgeToast");
  toast.classList.remove("show");
  setTimeout(() => { toast.hidden = true; }, 300);
}
document.addEventListener("click", (e) => {
  if (e.target && e.target.id === "nudgeClose") hideNudge();
});

/* ============================================================
   12) AI Learning Alarm  (browser-based daily reminder)

   NOTE: Web apps CANNOT directly trigger the native mobile alarm
   app without PWA/native app support. This feature uses the browser
   Notifications API + an in-app modal/toast + a Web Audio beep.
   It only fires while a tab with this page is open.
   ============================================================ */
const ALARM_MSGS = [
  "Course ah purchase panrathula iruka paadhi aarvam course ah mudikurathula irukatum.",
  "Dei, one course at a time please.",
  "Daily 30 mins dhaan. Netflix wait pannum, skill wait pannaadhu.",
  "Inime daily reminder anuppuna dhaan velaiku aagum pola.",
  "Goal set pannitinga. Ippo action um set pannunga.",
  "Course ah purchase pannadhu pothum, ippo konjam padikalaama?",
];

function initAlarm() {
  const goalEl = document.getElementById("alarmGoal");
  const timeEl = document.getElementById("alarmTime");
  const enableBtn = document.getElementById("alarmEnable");
  const disableBtn = document.getElementById("alarmDisable");
  if (!enableBtn) return;

  // Prefill from storage, or seed the goal from the onboarding profile
  const profile = Store.get(KEYS.profile) || {};
  goalEl.value = Store.get(KEYS.alarmGoal) || (profile.goal ? `${profile.goal} session` : "");
  timeEl.value = Store.get(KEYS.alarmTime) || "";

  enableBtn.addEventListener("click", async () => {
    if (!timeEl.value) { showNudge("Set a reminder time first da! ⏰"); return; }
    Store.set(KEYS.alarmGoal, goalEl.value.trim());
    Store.set(KEYS.alarmTime, timeEl.value);
    Store.set(KEYS.alarmOn, true);

    // Ask notification permission (the in-app reminder works even if denied)
    if ("Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch { /* ignore */ }
    }
    // Progressive enhancement: schedule a closed-tab notification where supported
    await scheduleClosedAlarm();
    renderAlarmStatus();
    showNudge("Alarm set da! 🔔 Time-ku naan ezhuppiduven. 😎");
  });

  disableBtn.addEventListener("click", async () => {
    Store.set(KEYS.alarmOn, false);
    await cancelClosedAlarm();
    renderAlarmStatus();
    showNudge("Alarm off pannitten da. Aana consistency-a vidaadhe! 🙂");
  });

  // Alarm modal buttons
  document.getElementById("alarmStartBtn").addEventListener("click", () => {
    closeModal(document.getElementById("alarmOverlay"));
    document.getElementById("courses").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("alarmSnoozeBtn").addEventListener("click", () => {
    closeModal(document.getElementById("alarmOverlay"));
    showNudge("Snooze 5 min da... aana adhukku mela illa! ⏳");
    setTimeout(triggerAlarm, 5 * 60 * 1000); // re-ring after 5 minutes
  });

  renderAlarmStatus();

  // Re-arm the closed-tab schedule for the next occurrence on every app open
  if (Store.get(KEYS.alarmOn)) scheduleClosedAlarm();

  // Daily reminder time checker (reliable while a tab is open):
  // run now, then every 30 seconds
  checkAlarm();
  setInterval(checkAlarm, 30 * 1000);
}

/* Update the status badge text/colour */
function renderAlarmStatus() {
  const status = document.getElementById("alarmStatus");
  const on = Store.get(KEYS.alarmOn);
  const time = Store.get(KEYS.alarmTime);
  if (on && time) {
    const mode = supportsClosedAlarm()
      ? "rings even if the app is closed"
      : "keep a tab open";
    status.textContent = `Status: ✅ ON — daily reminder at ${formatTime(time)} (${mode})`;
    status.classList.add("on");
  } else {
    status.textContent = "Status: alarm off";
    status.classList.remove("on");
  }
}

/* True only where the experimental Notification Triggers API exists */
function supportsClosedAlarm() {
  return "Notification" in window && "showTrigger" in Notification.prototype;
}

/* Next timestamp (today or tomorrow) for an "HH:MM" time */
function nextOccurrence(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const now = new Date();
  const t = new Date();
  t.setHours(h, m, 0, 0);
  if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
  return t.getTime();
}

/* Schedule a notification that fires even if the tab is closed —
   only on browsers that support TimestampTrigger. Returns true if scheduled. */
async function scheduleClosedAlarm() {
  try {
    if (!("serviceWorker" in navigator) || !supportsClosedAlarm()) return false;
    if (Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.ready;
    await cancelClosedAlarm(reg);
    const time = Store.get(KEYS.alarmTime);
    if (!time) return false;
    const goal = Store.get(KEYS.alarmGoal) || "learning";
    await reg.showNotification("LearnWise AI Reminder", {
      tag: "lw-alarm",
      body: `Time for your ${goal}. ${randomOf(ALARM_MSGS)}`,
      icon: "assets/icon.svg",
      badge: "assets/icon.svg",
      showTrigger: new TimestampTrigger(nextOccurrence(time)),
    });
    return true;
  } catch { return false; }
}

/* Remove any pending scheduled alarm notification */
async function cancelClosedAlarm(reg) {
  try {
    if (!("serviceWorker" in navigator)) return;
    reg = reg || (await navigator.serviceWorker.ready);
    const pending = await reg.getNotifications({ tag: "lw-alarm", includeTriggered: true });
    pending.forEach((n) => n.close());
  } catch { /* ignore */ }
}

/* Compare current time to the saved alarm time every tick */
function checkAlarm() {
  if (!Store.get(KEYS.alarmOn)) return;
  const target = Store.get(KEYS.alarmTime);
  if (!target) return;

  const now = new Date();
  const cur = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  if (cur !== target) return;

  // Prevent repeated notifications within the same minute
  const stamp = `${now.toISOString().slice(0, 10)} ${cur}`;
  if (Store.get(KEYS.alarmLast) === stamp) return;
  Store.set(KEYS.alarmLast, stamp);

  triggerAlarm();
}

/* Fire the reminder: notification + in-app modal + sound + toast */
function triggerAlarm() {
  const goal = Store.get(KEYS.alarmGoal) || "learning";
  const tanglish = randomOf(ALARM_MSGS);
  const body = `Time for your ${goal}. ${tanglish}`;

  // 1) Browser notification (only if the user granted permission)
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification("LearnWise AI Reminder", {
        body,
        icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64'%3E%3Ctext y='52' font-size='52'%3E%E2%8F%B0%3C/text%3E%3C/svg%3E",
      });
    } catch { /* notifications unavailable */ }
  }

  // 2) In-app modal (works even if notifications are denied)
  document.getElementById("alarmModalMsg").textContent = body;
  openModal(document.getElementById("alarmOverlay"));

  // 3) Alarm sound (Web Audio API, no external files)
  playAlarmSound();

  // 4) Tanglish conscience toast as well
  showNudge(tanglish);
}

/* Triple-beep alarm using the Web Audio API (no audio files) */
function playAlarmSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    if (ctx.state === "suspended") ctx.resume();

    const beep = (offset, freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const t = ctx.currentTime + offset;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.start(t);
      osc.stop(t + 0.3);
    };
    [0, 0.38, 0.76].forEach((o) => beep(o, 880)); // three rising beeps
    setTimeout(() => ctx.close(), 1600);
  } catch { /* audio blocked — modal + toast still show */ }
}

/* ============================================================
   SPRINT 1c) FUTURE SELF ENGINE
   Two letters from "you, one year later": the timeline where you
   stayed consistent, and the one where you gave up. Emotional fuel.
   ============================================================ */
function initFutureSelf() {
  const btn = document.getElementById("fsGenerate");
  if (!btn) return;
  btn.addEventListener("click", () => generateFutureSelf());
}

async function generateFutureSelf() {
  const out = document.getElementById("fsResult");
  const successEl = document.getElementById("fsSuccess");
  const quitEl = document.getElementById("fsQuit");
  const profile = Store.get(KEYS.profile) || {};
  const goal = profile.goal || "your goal";
  const name = profile.name || "you";

  out.hidden = false;
  successEl.innerHTML = `<span class="typing"><span></span><span></span><span></span></span>`;
  quitEl.innerHTML = `<span class="typing"><span></span><span></span><span></span></span>`;

  const hasKey = !!Store.get(KEYS.apiKey);
  if (hasKey) {
    try {
      const digest = memoryDigest();
      const base = `The learner is ${name}, goal: learn ${goal} (${profile.level || ""}, ${profile.time || ""}/day). ` +
        (digest ? `What we know about them:\n${digest}\n` : "");
      const [win, quit] = await Promise.all([
        groqChat([{ role: "system", content: "You write short, emotional, first-person letters." },
          { role: "user", content: base + "Write a 120-150 word letter FROM their future self, ONE YEAR LATER, in the timeline where they stayed consistent and SUCCEEDED at " + goal + ". Specific, warm, mention concrete wins. End with one line of gratitude to present self. Light Tanglish ok." }], { temperature: 0.9, maxTokens: 400 }),
        groqChat([{ role: "system", content: "You write short, emotional, first-person letters." },
          { role: "user", content: base + "Write a 120-150 word letter FROM their future self, ONE YEAR LATER, in the timeline where they GAVE UP on " + goal + ". Wistful and honest, NOT cruel. Same regrets, same bookmark. End with a line saying today can still change which letter comes true. Light Tanglish ok." }], { temperature: 0.9, maxTokens: 400 }),
      ]);
      successEl.innerHTML = mdToHtml(win);
      quitEl.innerHTML = mdToHtml(quit);
    } catch (err) {
      renderOfflineFutureSelf(successEl, quitEl, name, goal);
      out.insertAdjacentHTML("beforeend", `<p class="api-err">⚠️ Live AI unavailable (${escapeHtml(err.message)}). Showing built-in version.</p>`);
    }
  } else {
    renderOfflineFutureSelf(successEl, quitEl, name, goal);
  }
  addMemory("reflection", "Looked at their two future selves");
}

function renderOfflineFutureSelf(successEl, quitEl, name, goal) {
  successEl.innerHTML = mdToHtml(
    `Hey ${name}, it's you — one year from now. 🌟\n\n` +
    `Remember when **${goal}** was just another bookmark? You almost let it stay that way. But you showed up — not perfectly, just *consistently*. ` +
    `Today I shipped a real project, cleared the interview, and stopped feeling like a fraud. People ask how I did it — adhu daily 1 hour dhaan da, nothing magic.\n\n` +
    `The version of you reading this wanted to quit a hundred times. Thank you for not quitting. Naan inniku iruken because nee anniku padicha.`
  );
  quitEl.innerHTML = mdToHtml(
    `Hey ${name}, it's you — one year from now. 🥲\n\n` +
    `**${goal}** is still in the wishlist. Same Sunday-night dread, same "naala start pannuren". I'm not angry da, just tired of waiting for you. ` +
    `Every reel felt urgent; the one hour never came. Now someone junior got the role I wanted.\n\n` +
    `But here's the thing — *this letter isn't final yet.* One session today, and I become the other letter instead. Please da. Inniku start pannu.`
  );
}

/* ============================================================
   SPRINT 1d) COURSE GRAVEYARD
   The courses you enrolled in but ghosted — each with a roast epitaph.
   Darkly funny, very shareable.
   ============================================================ */
const EPITAPHS = [
  "Watched 4%. Cause of death: 'one more tutorial'.",
  "Enrolled with full aarvam. Opened: never.",
  "RIP. Survived by 37 other unfinished courses.",
  "Bookmarked, blessed, abandoned.",
  "Died waiting for 'naala start pannuren'.",
  "Last seen: the day you enrolled.",
  "Killed by Netflix in cold blood.",
  "Here lies ambition. Time of death: day 2.",
];

function initGraveyard() {
  renderGraveyard();
}

function renderGraveyard() {
  const grid = document.getElementById("graveyardGrid");
  const empty = document.getElementById("graveyardEmpty");
  if (!grid) return;

  const list = Store.get(KEYS.enrolled, []).filter((c) => !c.done);
  grid.innerHTML = "";
  empty.hidden = list.length > 0;

  list.forEach((c, i) => {
    const tomb = document.createElement("div");
    tomb.className = "tomb";
    tomb.innerHTML = `
      <div class="tomb-top">🪦</div>
      <h4>${escapeHtml(c.title)}</h4>
      <p class="epitaph">"${EPITAPHS[i % EPITAPHS.length]}"</p>
      <small>Enrolled ${c.date}</small>
      <div class="tomb-actions">
        <button class="btn btn-outline tomb-ai" type="button" data-title="${escapeHtml(c.title)}">🔮 AI epitaph</button>
        <button class="btn btn-primary tomb-done" type="button" data-title="${escapeHtml(c.title)}">Resurrect ✅</button>
      </div>`;
    grid.appendChild(tomb);
  });

  // Per-card actions
  grid.querySelectorAll(".tomb-done").forEach((b) =>
    b.addEventListener("click", () => {
      const list = Store.get(KEYS.enrolled, []);
      const item = list.find((c) => c.title === b.dataset.title);
      if (item) { item.done = true; Store.set(KEYS.enrolled, list); }
      addMemory("win", `Resurrected & finished "${b.dataset.title}"`);
      showNudge("Adhu dhaan da mass! Course-ah uyir pichita. 🔥");
      renderGraveyard();
    })
  );
  grid.querySelectorAll(".tomb-ai").forEach((b) =>
    b.addEventListener("click", async () => {
      const ep = b.closest(".tomb").querySelector(".epitaph");
      if (!Store.get(KEYS.apiKey)) { ep.textContent = `"${randomOf(EPITAPHS)}"`; showNudge("Add a Groq key in ⚙️ for AI-written epitaphs da!"); return; }
      ep.innerHTML = `<span class="typing"><span></span><span></span><span></span></span>`;
      try {
        const line = await groqChat([
          { role: "system", content: "You write ONE short, funny Tanglish tombstone epitaph (max 14 words) for an abandoned online course. Santhanam roast energy. No quotes." },
          { role: "user", content: `The abandoned course is: "${b.dataset.title}". Write its epitaph.` },
        ], { temperature: 1.0, maxTokens: 60 });
        ep.textContent = `"${line.replace(/^["']|["']$/g, "").trim()}"`;
      } catch { ep.textContent = `"${randomOf(EPITAPHS)}"`; }
    })
  );
}

/* ============================================================
   Small shared helpers
   ============================================================ */
function addMessage(container, type, html) {
  const bubble = document.createElement("div");
  bubble.className = `msg msg-${type}`;
  bubble.innerHTML = html;
  container.appendChild(bubble);
  scrollChat(container);
  return bubble;
}
function scrollChat(c) { c.scrollTop = c.scrollHeight; }
function randomOf(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pad2(n) { return String(n).padStart(2, "0"); }

/* Format "14:30" -> "2:30 PM" for the status badge */
function formatTime(t) {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${pad2(m)} ${ampm}`;
}
function openModal(overlay) { overlay.hidden = false; document.body.style.overflow = "hidden"; }
function closeModal(overlay) { overlay.hidden = true; document.body.style.overflow = ""; }

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Minimal markdown -> HTML for AI replies (bold, numbered/bulleted lists) */
function mdToHtml(md) {
  const lines = escapeHtml(md).split("\n");
  let html = "", inList = false, listTag = "ul";
  const closeList = () => { if (inList) { html += `</${listTag}>`; inList = false; } };
  for (let raw of lines) {
    let line = raw.trim();
    if (!line) { closeList(); continue; }
    line = line.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<em>$1</em>");
    const numbered = /^\d+[.)]\s+/.test(line);
    const bulleted = /^[-*•]\s+/.test(line);
    if (numbered || bulleted) {
      const tag = numbered ? "ol" : "ul";
      if (!inList || listTag !== tag) { closeList(); listTag = tag; html += `<${tag}>`; inList = true; }
      html += `<li>${line.replace(/^(\d+[.)]|[-*•])\s+/, "")}</li>`;
    } else {
      closeList();
      html += `<p>${line}</p>`;
    }
  }
  closeList();
  return html;
}

/* Tiny confetti burst (no library) for streak wins */
function launchConfetti() {
  const colors = ["#6d5efc", "#14b8a6", "#f857a6", "#ffd200", "#38ef7d"];
  for (let i = 0; i < 36; i++) {
    const bit = document.createElement("span");
    bit.className = "confetti-bit";
    bit.style.left = Math.random() * 100 + "vw";
    bit.style.background = randomOf(colors);
    bit.style.animationDelay = Math.random() * 0.3 + "s";
    bit.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(bit);
    setTimeout(() => bit.remove(), 2200);
  }
}
