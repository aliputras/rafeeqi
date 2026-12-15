# رفيقي (Rafeeqi) — Hands-Free Arabic Conversation Buddy PWA

**رفيقي (Rafeeqi)** is a production-ready Progressive Web App (PWA) designed specifically for **iPhone and iPad** (Safari *Add to Home Screen* standalone mode) with full cross-device sync via **Firebase Authentication + Cloud Firestore** and powered server-side by **Gemini 2.5 Flash**.

---

## Key Features

- **Hands-Free Voice Priority + Seamless Typing Fallback**
  - Central animated **Voice Orb** with real-time microphone energy rings and **Automatic Voice Activity Detection (VAD)** so you can speak naturally without holding a button.
  - Supports both **Smart VAD Loop** (Gemini 2.5 Flash Audio Understanding + Gemini 2.5 Flash Neural Arabic TTS -> Safari-safe WAV) and **Gemini Multimodal Live API** (WebSocket voice-to-voice via short-lived server-minted ephemeral tokens).
  - Handles **iOS Safari `AudioContext` unlocking** cleanly on the first tap and acquires the **Screen Wake Lock API** during active voice sessions.
  - Always-accessible bottom Arabic typing bar for quiet environments.
- **Strict Pedagogical Arabic Immersion Persona**
  - Warm, patient Arab friend who stays strictly in Arabic—gently steering you back to Arabic even if you type or speak in English.
  - **3-Step Escalating Vocabulary Definition Rule** (tracked in session state and enforced in system instructions):
    1. *Attempt 1:* Simpler Arabic synonyms, antonyms, and an example sentence.
    2. *Attempt 2:* Simplest possible everyday Arabic words.
    3. *Attempt 3 (Last Resort):* Hesitant 1–3 word English gloss before returning immediately to Arabic.
  - **Seamless, Caring Correction:** Naturally models corrected phrasing/sarf in context without harsh grammar lectures.
- **Full Tashkeel with Instant Zero-Latency Toggle**
  - Every AI response is generated with full, accurate Tashkeel (`حركات التشكيل الكاملة`).
  - Top-bar toggle (**تشكيل: مفعّل / مخفي**) strips or restores diacritics (`[\u064B-\u065F\u0670]`) across the entire UI and Vocabulary Notebook instantly.
- **Tap-to-Inspect Word & Synced Vocabulary Notebook**
  - Every Arabic word in Rafeeqi's messages is individually tappable to ask its meaning (*ما معنى هذه الكلمة؟*), listen to its pronunciation, or save it with full Tashkeel and context to your synced **Vocabulary Notebook**.
- **Dialect Switcher + Permanent Custom Dialect Slot (`+`)**
  - Built-in presets: **الفُصحى (Fusha — Default)**, **المَصريّة (Egyptian)**, **الشّاميّة (Syrian/Shami)**, **اليَمنيّة (Yemeni)**.
  - Tap **`+ لهجة جديدة`** to add any regional accent (Moroccan Darija, Iraqi, Hijazi, Sudanese, Gulf, etc.) and sync it permanently to your Firebase profile.
- **iPhone & iPad Responsive Craft**
  - **iPhone:** Single-column thumb-friendly controls with safe-area padding (`env(safe-area-inset-*)`) and a slide-over Vocabulary & History drawer.
  - **iPad:** Split-view conversational canvas with a persistent right-side Vocabulary Notebook, Conversation History, and Voice/Sync Settings sidebar.

---

## Project Structure

```text
rafeeqi/
├── public/
│   ├── manifest.json                  # Standalone Arabic RTL PWA manifest
│   ├── sw.js                          # Offline-resilient PWA service worker
│   ├── favicon.ico
│   └── icons/
│       ├── rafeeqi-logo.png           # Official sculpted white ribbon teal logo mark
│       ├── apple-touch-icon.png       # 180x180 iPhone Home Screen icon
│       ├── apple-touch-icon-167.png   # 167x167 iPad Pro Home Screen icon
│       ├── apple-touch-icon-152.png   # 152x152 iPad / iPad Air / mini icon
│       ├── icon-192.png
│       ├── icon-512.png
│       └── icon-maskable-512.png
├── firestore.rules                    # Strict per-user Firestore security rules
├── firestore.indexes.json             # Composite indexes for conversations & vocab
├── firebase.json
├── .env.example                       # Server & client environment variable template
└── src/
    ├── app/
    │   ├── layout.tsx                 # RTL Arabic layout, Apple PWA meta tags, fonts
    │   ├── globals.css                # Teal-and-white brand palette, Tashkeel legibility, safe areas
    │   ├── page.tsx
    │   └── api/
    │       ├── chat/route.ts          # Server-side Gemini 2.5 Flash (text + audio + JSON schema)
    │       ├── tts/route.ts           # Server-side Gemini 2.5 Flash Neural TTS -> WAV
    │       └── live-token/route.ts    # Server-side Ephemeral Token for Gemini Live WebSockets
    ├── components/
    │   ├── RafeeqiApp.tsx             # Main responsive iPhone/iPad orchestrator
    │   ├── VoiceOrb.tsx               # Hands-free reactive Voice Orb
    │   ├── MessageBubble.tsx          # Tappable Arabic words + Word Inspector Popover
    │   ├── DialectSwitcher.tsx        # Top dialect pill switcher + custom (+) slot
    │   ├── AddDialectModal.tsx        # Custom dialect creation modal
    │   ├── SidebarPanel.tsx           # Vocabulary Notebook, History & Settings
    │   ├── AuthModal.tsx              # Google Sign-In + Email/PIN sync modal
    │   ├── ChatInputBar.tsx           # Always-accessible RTL Arabic typing input
    │   └── ServiceWorkerRegistrar.tsx
    ├── contexts/
    │   └── AuthContext.tsx            # Firebase Auth (iOS standalone redirect-safe)
    ├── hooks/
    │   ├── useVoiceSession.ts         # Smart VAD loop + Gemini Live WebSocket engine
    │   └── useWakeLock.ts             # Screen Wake Lock API manager
    ├── lib/
    │   ├── arabic.ts                  # Tashkeel stripping, tokenization, lookup detection
    │   ├── audio.ts                   # iOS Safari AudioContext unlock, WAV/PCM playback
    │   ├── dialects.ts                # Built-in presets & custom dialect builder
    │   ├── firebase.ts                # Firebase client + offline IndexedDB persistence
    │   ├── firestore.ts               # Real-time Firestore subscriptions & writes
    │   ├── gemini-server.ts           # Server-only Gemini SDK & PCM->WAV encoder
    │   └── prompts.ts                 # Strict Rafeeqi Arabic persona & 3-step rule
    └── types/
        └── rafeeqi.ts                 # Shared TypeScript interfaces
```

---

## Setup & Deployment

### 1. Install Dependencies
```bash
cd rafeeqi
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```
- **`GEMINI_API_KEY`** (server-side only): Get from [Google AI Studio](https://aistudio.google.com/). Never prefix with `NEXT_PUBLIC_`.
- **`NEXT_PUBLIC_FIREBASE_*`**: Create a Firebase project -> Enable **Authentication** (Google + Email/Password) and **Cloud Firestore** -> Copy the Web App config into `.env.local`.

> **Note:** Rafeeqi works immediately in local-storage mode even before Firebase keys are added, and seamlessly enables real-time iPhone ↔ iPad cloud sync once configured.

### 3. Deploy Firestore Security Rules & Indexes
```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
firebase deploy --only firestore:rules,firestore:indexes
```

### 4. Run Locally
```bash
npm run dev
```

### 5. Deploy to Production (Vercel Recommended)
1. Push `rafeeqi/` to a GitHub repository and import it in [Vercel](https://vercel.com/).
2. Add all variables from `.env.example` under **Project Settings -> Environment Variables**.
3. Add your production Vercel domain to **Firebase Console -> Authentication -> Settings -> Authorized domains** (required for Google Sign-In on iPhone/iPad).

### 6. Install on iPhone & iPad (Safari PWA)
1. Open your deployed HTTPS URL in **Safari** on iPhone or iPad (HTTPS is required by iOS for microphone access & Service Workers).
2. Tap the **Share** button -> **Add to Home Screen** (*إضافة إلى الشاشة الرئيسية*).
3. Launch **رفيقي** from your Home Screen for full-screen standalone mode!
