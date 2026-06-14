# 🎓 LearnWise AI

A modern, responsive, AI-powered **learning platform** front-end — inspired by Udemy, but built as a *smart learning assistant* with its own creative touch.

Built with **semantic HTML5**, **clean CSS (Flexbox + responsive design)**, and **vanilla JavaScript** — no frameworks, no build step.

> *"Course collect panna easy... complete panna dhaan mass."* 😄

---

## ✨ Features

- 🚀 **Onboarding flow** — asks your name, goal, level & daily time, then **personalizes course picks**
- 🤖 **Real AI Study Buddy** — free-text chat powered by **Groq** (bring your own free key), with a smart **offline fallback** that generates roadmaps with no key at all
- 🔥 **Daily "conscience" nudges** — Santhanam-style Tanglish motivation & guilt-trips ("Bro oru hour podhum da", "Future self un one second pannitaan, nee?? 🤨")
- ⏰ **AI Learning Alarm** — set a daily reminder time; get a browser notification + in-app popup + a Web Audio beep + a Tanglish conscience message
- 📲 **Installable PWA** — add to home screen / desktop, works offline (service worker), with background notification support where the browser allows it
- 🧠 **Memory Spine** — the AI remembers your goals, wins, struggles & missed sessions, and references them like a long-term companion
- 🎭 **Mentor Switch** — 7 swappable AI personalities (Friendly, Strict, Founder, Staff Engineer, PM, Santhanam, Coach) — same memory of you, different voice
- ✨ **Future Self Simulator** — two AI-written letters from "you, one year later": the timeline where you stayed consistent vs the one where you gave up
- 🪦 **Course Graveyard** — courses you enrolled in and ghosted, each with a roast epitaph (AI-written with a key, built-in otherwise); "Resurrect" to revive them
- 🎯 **Daily streak tracker** with a confetti burst when you log a study day
- 🌗 **Dark mode toggle** (remembers your choice via `localStorage`)
- 🔍 **Course search** + **category filters** (Web, AI/ML, Cloud, UI/UX, Data Science)
- ✅ **Enroll** buttons that flip to *"Enrolled ✓"*
- 📊 **Student dashboard** with animated progress bars (on scroll)
- 📱 Fully **responsive**: desktop (multi-column) → tablet (2-column) → mobile (single-column)

> 🔒 **Privacy:** your profile, streak, and API key are stored **only in your browser** (`localStorage`). Nothing is uploaded or committed to GitHub.

---

## ⏰ AI Learning Alarm

A browser-based daily reminder in the **Student Dashboard → Daily Learning Alarm** card.

- Enter a **learning goal** + a **reminder time** (`<input type="time">`) and click **🔔 Enable Alarm**.
- At that time each day (while a tab is open), LearnWise AI fires: a **browser notification**, an **in-app popup**, a **Web Audio beep**, and a **Tanglish conscience message**.
- Settings persist in `localStorage` (`lw-alarm-goal`, `lw-alarm-time`, `lw-alarm-on`); a `lw-alarm-last` stamp prevents repeat alerts in the same minute.

> ⚠️ **Browser limitation:** a web app **cannot** trigger the phone/system alarm app directly. With the page **open** it always works. When the page is **closed**, exact-time alerts need either a browser that supports the experimental **Notification Triggers API** *or* a backend **Push** server (see PWA note below). The app auto-detects this: the status badge says *"rings even if the app is closed"* on supported browsers, otherwise *"keep a tab open"*.

**How to test (takes 1 minute):**
1. Open the site (use the local server, not `file://`).
2. Scroll to **Daily Learning Alarm**, set the time to the **next minute**, click **🔔 Enable Alarm**.
3. Allow notifications when prompted (optional).
4. **Keep the tab open** and wait — you'll get the notification, popup, and beep.

---

## 📲 Install as an app (PWA)

LearnWise AI is a Progressive Web App: installable, offline-capable, with a service worker (`sw.js`) and a web app manifest (`manifest.webmanifest`).

**Install:**
- **Desktop (Chrome/Edge):** click the **install icon** in the address bar → *Install*.
- **Android (Chrome):** menu → *Add to Home screen / Install app*.
- **iOS (Safari):** Share → *Add to Home Screen*.

**Offline:** once visited, the app keeps working with no network (network-first caching, falls back to cache).

> ⚠️ **Service workers require `https://` or `localhost`** — they do **not** run from `file://`. So install/offline/notifications need the app served (local server or GitHub Pages), not a double-clicked file.

**About "alarm when fully closed":** the PWA tries the experimental **Notification Triggers API** (`TimestampTrigger`) to fire a notification at the set time even if closed. It only works on browsers that ship it (and was removed from stable Chrome), so most browsers fall back to the in-page checker (page must be open). For a guaranteed closed-app alarm you'd add a **backend Push server** (Web Push + VAPID) — happy to scaffold that on a free Cloudflare/Vercel function if you want it.

---

## 🤖 Enabling live AI (optional)

The AI Buddy works **offline** out of the box (built-in roadmap engine). For smarter, live replies:

1. Get a **free** Groq API key → [console.groq.com/keys](https://console.groq.com/keys) (sign up, create key — no card needed).
2. On the site, click the **⚙️ settings** icon in the navbar.
3. Paste your key and **Save**. Status flips to *"✅ Live AI active"*.

> The key never leaves your browser. Because this is a static front-end, **do not hardcode a key in the code** — anyone could read it from a public repo. The "paste your own key" approach keeps it safe.

Provider/model are set in `script.js` (`GROQ_URL`, `GROQ_MODEL` = `llama-3.3-70b-versatile`). It's OpenAI-compatible, so you can point it at any compatible endpoint.

---

## 📁 Folder structure

```
LearnWise_AI/
├── index.html             # All sections (semantic HTML5) + PWA manifest link
├── style.css              # Theme variables, Flexbox layout, responsive + dark mode
├── script.js              # All interactivity (vanilla JS): AI, alarm, streaks, PWA
├── sw.js                  # Service worker (offline cache + notifications)
├── manifest.webmanifest   # PWA manifest (installable app)
├── assets/
│   ├── icon.svg           # App icon (self-contained SVG)
│   └── README.txt         # Notes (visuals are CSS/SVG-based)
├── start.bat              # One-click local launcher (Windows)
├── package.json           # npm start script
├── .gitignore
├── LICENSE
└── README.md
```

---

## 🚀 Run locally

Just open `index.html` in any browser — no server needed. Everything is self-contained.

---

## 🐙 Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: AI powered learning platform"
git branch -M main
git remote add origin https://github.com/<your-username>/learnwise-ai.git
git push -u origin main
```

## 🌐 Deploy with GitHub Pages

1. Go to your repo on GitHub → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait ~1 minute. Your site goes live at:

```
https://<your-username>.github.io/learnwise-ai/
```

## 🔗 Live demo

👉 **Live link:** _add your GitHub Pages URL here once deployed_

---

Built with 💜 using HTML, CSS & JavaScript.
