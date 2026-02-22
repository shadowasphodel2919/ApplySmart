# ApplySmart — Chrome Extension

**Generate personalized "Why do you want to apply?" answers using Google Gemini AI.**

---

## Quick Setup

### 1. Load the Extension in Chrome

1. Open Chrome and go to: `chrome://extensions`
2. Toggle **"Developer mode"** ON (top-right corner)
3. Click **"Load unpacked"**
4. Select the `ApplySmart` folder
5. The extension icon will appear in your toolbar

> **Tip:** Pin it by clicking the puzzle piece icon 🧩 → Pin next to ApplySmart

---

### 2. Create Icons (Required)

Chrome requires icon files in `icons/`. You have two options:

**Option A — Use the provided script (requires Node.js):**
```bash
cd ApplySmart
npm install canvas
node generate_icons.js
```

**Option B — Manual:** Create any PNG images named:
- `icons/icon16.png` (16×16)
- `icons/icon48.png` (48×48)
- `icons/icon128.png` (128×128)

---

### 3. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **"Create API key"**
3. Copy the key

---

### 4. Enter Your API Key in the Extension

1. Click the **ApplySmart** extension icon
2. Click **⚙️** (Settings, top-right)
3. Paste your Gemini API key
4. Click **Save Key**

---

### 5. Fill in Your Profile

In the **"My Profile / Background"** textarea, write a few lines about yourself:
- Your tech skills and experience
- What kind of work you love
- Any side projects or achievements

This is **saved automatically** and persists across sessions.

---

## How to Use It

1. Open a job listing page (Wellfound, LinkedIn, Greenhouse, Lever, etc.)
2. Click the **ApplySmart** icon
3. The job description is **auto-scraped** (green "✓ Auto-filled" badge appears)
   - If not, paste the job description manually
4. Set **Max Characters** (match the field limit on the application form)
5. Click **✦ Generate Answer**
6. Review and edit the answer in the output box
7. Click **📋 Copy to Clipboard**
8. Paste it into the job application form

---

## How Max Characters Works

| Setting | Best For |
|---------|----------|
| 300 | Short text fields on most job portals |
| 500 | Standard application fields |
| 800 | Longer "motivation" fields |
| 1000+ | Cover-letter-style fields |

- ApplySmart asks Gemini to stay **within your limit**
- If the first response is too long, it **automatically requests a shorter version**
- As a last resort, it trims to the exact limit
- A live **character counter** shows below the output box:
  - 🟨 Yellow = within 10% of limit
  - 🔴 Red = over limit

---

## File Structure

```
ApplySmart/
├── manifest.json          # Extension config (MV3)
├── popup.html             # Extension popup UI
├── popup.css              # Dark premium styling
├── popup.js               # Main logic + Gemini API
├── content.js             # Page scraping script
├── generate_icons.js      # Icon generator (optional)
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Supported Job Sites

| Site | Auto-scrape |
|------|-------------|
| LinkedIn | ✅ |
| Wellfound / AngelList | ✅ |
| Greenhouse | ✅ |
| Lever | ✅ |
| Workday | ✅ |
| Generic pages | ✅ (best-effort) |

---

## Privacy

- Your API key and profile are stored **locally** in your browser (`chrome.storage.local`)
- Nothing is sent to any server except the Gemini API for text generation
- No data is auto-submitted anywhere

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Missing API key" error | Click ⚙️ and save your Gemini key |
| Page not scraped | Refresh the job page, then click ↻ Scrape Page |
| Answer too long | Lower the Max Characters value |
| API error 400 | Check if your API key is valid |
| API error 429 | You've hit the rate limit; wait a minute |
