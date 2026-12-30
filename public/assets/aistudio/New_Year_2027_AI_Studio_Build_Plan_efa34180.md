# New Year 2027 — Google AI Studio Build Plan

A complete, step-by-step plan to build, customize, and publish your interactive New Year 2027 midnight sky experience directly in **Google AI Studio (Build Mode)**.

---

## 1. AI Studio–Compatible Architecture

Google AI Studio's Build Mode runs a **Vite + React + TypeScript** environment (Node/npm) rather than Python/Django. To keep the app locked at **60fps** on mobile and instant for both your girlfriend and friends:

* **Rendering Engine (`HTML5 <canvas>` inside `useRef`):** Draws the moon, twinkling background stars, glowing memory/decoy stars, tap hit-detection, and 30-second fireworks inside a single `requestAnimationFrame` loop. Zero React re-renders per frame.
* **React UI Overlay:** Renders only lightweight UI on top—Welcome/Audio Unlock screen, Countdown HUD, **"How to Play?" popup**, `X / 30` progress counter, Photo Modal, Fireworks trigger button, and Final Envelope.
* **Media & Lazy-Loading (No Backend Required):**
  * Use lightweight placeholder URLs in `src/data/memories.ts` while designing in AI Studio.
  * Swap in your **30 compressed WebP photos** and **128 kbps MP3 tracks** via a free CDN (**Cloudinary** or **Cloudflare R2**) or inside `public/photos/`.
  * Use a **sliding-window preloader** (`new Image().src = url`) so only the next **3 photos** are fetched at a time—keeping initial load tiny while making every star tap feel instantaneous.
* **Easy Personalization:** Keep your final envelope letter in its own standalone file (`src/data/letter.ts`) with a clear placeholder so you can write or edit your message anytime without touching any UI code.
* **Hosting:** Publish directly from AI Studio to a free `.ai.studio` URL, or sync to GitHub and deploy free to **Cloudflare Pages / Vercel** for zero cold starts at midnight.

---

## 2. Project File Structure (Inside AI Studio)

```text
public/
└── photos/                   # Optional: drop 01.webp .. 30.webp here if not using a CDN
src/
├── config.ts                 # All tunable timings, target date, and feature flags
├── data/
│   ├── memories.ts           # 30 photo URLs + captions + dates (placeholders -> real photos)
│   ├── letter.ts             # Easily modifiable final New Year envelope message (placeholder)
│   └── audio.ts              # Shuffled BGM playlist URLs + fireworks SFX URL
├── services/
│   ├── photoLoader.ts        # Fisher-Yates shuffle + sliding-window preloader (3 ahead)
│   └── audioManager.ts       # iOS/Android tap unlock + shuffled BGM + Web Audio SFX fallback
├── canvas/
│   ├── SkyCanvas.tsx         # Full-screen responsive canvas + touch/click hit-testing
│   ├── starEngine.ts         # Ambient stars + 3–8 glowing game stars (85% memory / 15% decoy)
│   └── fireworkEngine.ts     # 30-second particle fireworks + glowing sky wish text
├── components/
│   ├── IntroOverlay.tsx      # "Put on headphones & tap anywhere to enter 2027"
│   ├── CountdownHUD.tsx      # Live countdown to 2027-01-01T00:00:00+06:00
│   ├── HowToPlayModal.tsx    # Compact "How to Play?" popup shown right before the game starts
│   ├── ControlsHUD.tsx       # Mute/unmute, X/30 counter, "?" help button, "Launch Fireworks"
│   ├── PhotoModal.tsx        # Displays revealed memory photo + caption (pauses star timers)
│   └── EnvelopeModal.tsx     # Animated envelope that reads directly from src/data/letter.ts
└── App.tsx                   # 6-stage state machine
```

---

## 3. Core State Machine & Game Rules

1. **`INTRO` (Audio Unlock)**
   * Full-screen dreamy overlay: *"Put your headphones on and tap anywhere to enter 2027 ✨"*.
   * First tap calls `audioManager.unlock()`—silently plays and pauses both the BGM `<audio>` and Fireworks SFX `<audio>` at volume `0` so mobile Safari and Chrome allow automatic midnight playback.
   * Checks current time: if already $\ge$ `2027-01-01T00:00:00+06:00`, skips straight to `FIREWORKS`.

2. **`COUNTDOWN` (Ambient Sky)**
   * Dark starlit night sky with a soft glowing moon and live countdown (`DD : HH : MM : SS`).
   * Background music plays shuffled tracks one by one.
   * Stars twinkle gently; **clicking stars does nothing** during this phase.
   * Includes a **"Launch Fireworks 🎆"** button (or hidden `?test=1` mode) to preview/trigger fireworks anytime.

3. **`FIREWORKS` (30 Seconds)**
   * Triggers automatically at `00:00:00` (or via button).
   * Runs 30 seconds of smooth Canvas fireworks with sound effects and a glowing **"Happy New Year 2027"** wish in the sky.
   * **Background Preload:** Silently preloads the first 3 photos from the shuffled deck so the game starts with zero lag.

4. **`HOW_TO_PLAY` (Little Popup Before the Game)**
   * Appears smoothly right after the 30s fireworks end, pausing star spawning until she is ready.
   * Compact, glassmorphic dark card titled **"How to Play ✨"** with 3 quick bullet points:
     1. **Watch the sky:** Glowing stars will appear across the night sky.
     2. **Catch Memory Stars:** Tap glowing stars to unlock our 30 memories—watch out for a few playful shooting stars!
     3. **No rush:** There is no time limit. Collect all 30 memories to unlock a special New Year envelope.
   * Primary button: **"Start Catching Stars ✨"** transitions into `STAR_GAME`.
   * Also accessible anytime during the game via a small **`?`** icon in the top corner.

5. **`STAR_GAME` (Untimed)**
   * **Active Stars:** 3 to 8 stars glow brightly at any time.
   * **Ratio:** 85% Memory Stars, 15% Decoy Stars.
   * **Glow Duration:** Configurable in `src/config.ts` (start at `2500ms–5500ms` with smooth fade-in/out; adjust while testing on your phone).
   * **On Memory Star Tap:** Pauses star-fade timers, opens `PhotoModal` with the next photo from the shuffled deck of 30 (no repeats), removes that star, increments `foundCount`, and preloads photo `#N + 3`.
   * **On Decoy Star Tap:** Bursts into tiny sparkles with a cute floating whisper (*"Just a shooting star—try another!"*).

6. **`ENVELOPE` (Grand Finale)**
   * Appears once `foundCount === 30` and the last photo modal closes.
   * Clicking the glowing envelope animates it open and renders the letter from `src/data/letter.ts`.
   * **Optional Public/Private Split:** Include a quick secret question (configurable in `src/data/letter.ts`) so your girlfriend unlocks your private letter while friends see a warm public *"Happy New Year 2027!"* card.

---

## 4. Managing Your Photos & Placeholders in AI Studio

Keep **all 30 photos** in one clean file (`src/data/memories.ts`) with a `USE_PLACEHOLDERS` toggle. That way, you can build and test the entire app in AI Studio immediately without waiting to upload 30 images.

### Option A: Placeholder Mode (While Building & Testing)
Use deterministic Picsum URLs (`https://picsum.photos/seed/our-2026-1/900/1200`) so every one of the 30 slots loads a fast, distinct image in AI Studio preview.

### Option B: Swapping in Your Real 30 Photos
1. **Compress first:** Resize your 30 photos to max `1200px` wide and convert to **WebP** (~100–200 KB each) using Squoosh or TinyPNG.
2. **Choose where to store them:**
   * **Best for Friends Traffic (CDN):** Upload all 30 WebP files to a free **Cloudinary** or **Cloudflare R2** bucket and paste the 30 HTTPS URLs into `src/data/memories.ts`.
   * **Fastest Inside AI Studio (`public/photos/`):** Name them `01.webp` through `30.webp` and upload them into the `public/photos/` folder in AI Studio's Code panel, then reference them as `"/photos/01.webp"`.

### Clean `src/data/memories.ts` Template

```typescript
export interface MemoryPhoto {
  id: number;
  url: string;
  caption: string;
  date?: string;
}

// Flip this to false once you paste your real photo URLs or upload to /public/photos/
const USE_PLACEHOLDERS = true;

const REAL_MEMORIES: MemoryPhoto[] = [
  { id: 1, url: "/photos/01.webp", caption: "Our first coffee date of 2026", date: "Jan 2026" },
  { id: 2, url: "/photos/02.webp", caption: "Still my favorite sunset with you", date: "Feb 2026" },
  // ...add up to id: 30
];

export const MEMORIES: MemoryPhoto[] = USE_PLACEHOLDERS
  ? Array.from({ length: 30 }, (_, i) => ({
      id: i + 1,
      url: `https://picsum.photos/seed/our-2026-${i + 1}/900/1200`,
      caption: `Memory #${i + 1} — Replace with our favorite moment!`,
      date: "2026",
    }))
  : REAL_MEMORIES;
```

---

## 5. Easily Modifiable Envelope Letter (`src/data/letter.ts`)

Whenever you are ready to write your real New Year message, just open `src/data/letter.ts` and edit the text inside the quotes—no HTML or component changes needed:

```typescript
export const ENVELOPE_LETTER = {
  // Appears on the outside of the sealed envelope
  envelopeLabel: "A Special Note for You ✨",

  // Inside the opened letter (EDIT THESE WITH YOUR OWN MESSAGE)
  title: "Happy New Year 2027, [Her Name] ❤️",
  paragraphs: [
    "[Placeholder Paragraph 1: Write about your favorite moments together in 2026 and what she means to you.]",
    "[Placeholder Paragraph 2: Add a few inside jokes, things you appreciate about her, or memories from the 30 photos she just caught.]",
    "[Placeholder Paragraph 3: Share your wishes and promises for the two of you in 2027.]",
  ],
  signOff: "Forever yours,",
  senderName: "[Your Name]",
  date: "January 1, 2027",
};
```

---

## 6. Central Configuration (`src/config.ts`)

```typescript
export const CONFIG = {
  TARGET_DATE_ISO: "2027-01-01T00:00:00+06:00",
  FIREWORKS_DURATION_MS: 30000,

  // Star Game Tuning
  MIN_GLOWING_STARS: 3,
  MAX_GLOWING_STARS: 8,
  MEMORY_STAR_PROBABILITY: 0.85,
  STAR_MIN_GLOW_MS: 2500, // Tune while testing on phone
  STAR_MAX_GLOW_MS: 5500,
  STAR_HIT_RADIUS_PX: 32,

  // Media & Preloading
  TOTAL_PHOTOS: 30,
  PRELOAD_AHEAD_COUNT: 3,
};
```

---

## 7. Copy-Paste Master Prompt for AI Studio Build Mode

Paste this directly into **Google AI Studio → Build** to generate the complete app:

```text
Build a fast, mobile-first New Year 2027 web app using Vite, React, TypeScript, and an HTML5 Canvas engine. Do not include any @google/genai SDK or API key dependencies. Keep all sky, moon, star, and firework animations inside a single requestAnimationFrame canvas loop so React does not re-render every frame.

1. CONFIG (src/config.ts):
- TARGET_DATE_ISO: "2027-01-01T00:00:00+06:00"
- FIREWORKS_DURATION_MS: 30000
- MIN_GLOWING_STARS: 3, MAX_GLOWING_STARS: 8
- MEMORY_STAR_PROBABILITY: 0.85
- STAR_MIN_GLOW_MS: 2500, STAR_MAX_GLOW_MS: 5500
- TOTAL_PHOTOS: 30, PRELOAD_AHEAD_COUNT: 3

2. EASILY MODIFIABLE DATA FILES:
- src/data/memories.ts: Include a USE_PLACEHOLDERS boolean toggle (default true). When true, auto-generate 30 distinct placeholder memories using https://picsum.photos/seed/our-2026-{i}/900/1200 with sample captions and dates. When false, read from a clean REAL_MEMORIES array (ready for /photos/01.webp or CDN URLs).
- src/data/letter.ts: Export a clean ENVELOPE_LETTER object containing envelopeLabel, title, paragraphs (string[]), signOff, senderName, and date, filled with clearly marked placeholder text so I can easily write my own New Year message later without touching component code.
- src/data/audio.ts: Export shuffled BGM track URLs + fireworks SFX URL with a Web Audio synthesized fireworks fallback.

3. APP STATES (6 stages):
- INTRO: Dreamy dark overlay ("Put your headphones on and tap anywhere to enter 2027"). First tap unlocks BGM and fireworks audio for mobile Safari/Chrome. If current time >= TARGET_DATE_ISO, skip to FIREWORKS.
- COUNTDOWN: Starlit night sky with glowing moon, twinkling stars (clicking stars does nothing here), live countdown, shuffled BGM playing one by one, and a "Launch Fireworks" button.
- FIREWORKS: 30s smooth canvas fireworks with sound and glowing "Happy New Year 2027" sky wish. Silently preload the first 3 photos during fireworks.
- HOW_TO_PLAY: Right after the 30s fireworks end, show a compact, glassmorphic "How to Play?" popup explaining in 3 short steps: (1) Watch for glowing stars, (2) Tap Memory Stars to reveal our 30 photos while avoiding playful shooting-star decoys, (3) No time limit—collect all 30 to unlock the final envelope. Clicking "Start Catching Stars" begins STAR_GAME. Also add a small "?" button in the HUD to reopen this popup anytime.
- STAR_GAME: Untimed game. 3-8 stars glow brightly at a time (85% memory, 15% decoy). Tapping a memory star pauses star timers, opens the next photo from a Fisher-Yates shuffled deck of 30 (no repeats), removes that star, and preloads photo N+3. Tapping a decoy star bursts sparkles with a cute floating message. Show a corner counter (e.g., "12 / 30").
- ENVELOPE: After all 30 photos are collected, show a glowing animated envelope that opens to display the letter from src/data/letter.ts, with a "Replay Fireworks" button at the bottom.
```

---

## 8. Publish & Mobile Verification Checklist

* **Publish Directly in AI Studio:** Click **Publish** (top-right)—*never* use **Share**—choose a free `.ai.studio` subdomain, and open the link at **11:57 PM** to warm up the instance.
* **Or Deploy via GitHub:** Sync to GitHub and deploy free on **Cloudflare Pages** or **Vercel** for zero cold starts if many friends are visiting at once.

- [ ] Opened live URL in an **incognito mobile browser**.
- [ ] First tap unlocks both background music and fireworks sound.
- [ ] Clicking stars during `COUNTDOWN` does nothing.
- [ ] `FIREWORKS` runs smoothly for 30s and opens the **"How to Play?"** popup.
- [ ] Tapping **"Start Catching Stars"** starts the game, and the **`?`** icon reopens instructions.
- [ ] Switched `USE_PLACEHOLDERS` to `false` and verified all 30 real WebP photos load cleanly with no repeats.
- [ ] Replaced the placeholder text in `src/data/letter.ts` with your real New Year message.