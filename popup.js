/**
 * popup.js — ApplySmart
 * Handles UI interactions, chrome.storage, page scraping, and Gemini API calls.
 */

// ── DOM References ───────────────────────────────────────────────────────────
const elApiKey = document.getElementById('api-key');
const elBtnSaveKey = document.getElementById('btn-save-key');
const elBtnSettings = document.getElementById('btn-settings');
const elSettingsPanel = document.getElementById('settings-panel');

const elJobDesc = document.getElementById('job-desc');
const elMyProfile = document.getElementById('my-profile');
const elMaxChars = document.getElementById('max-chars');
const elBtnGenerate = document.getElementById('btn-generate');
const elBtnGenerateTx = document.getElementById('btn-generate-text');
const elSpinner = document.getElementById('spinner');

const elOutputWrapper = document.getElementById('output-wrapper');
const elOutputText = document.getElementById('output-text');
const elCharCount = document.getElementById('char-count');
const elBtnCopy = document.getElementById('btn-copy');
const elStatusMsg = document.getElementById('status-msg');

const elBtnScrape = document.getElementById('btn-scrape');
const elScrapeBadge = document.getElementById('scrape-badge');

// ── Gemini API Config ────────────────────────────────────────────────────────
const GEMINI_API_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent';

// ── Storage Helpers ──────────────────────────────────────────────────────────

/** Save a key-value pair to chrome.storage.local */
function storeSave(key, value) {
    return new Promise((resolve) => chrome.storage.local.set({ [key]: value }, resolve));
}

/** Load a value from chrome.storage.local */
function storeLoad(key) {
    return new Promise((resolve) =>
        chrome.storage.local.get([key], (result) => resolve(result[key]))
    );
}

// ── Status Message Helpers ───────────────────────────────────────────────────

/** Show a status message of type: 'error' | 'info' | 'success' */
function showStatus(message, type = 'info') {
    elStatusMsg.textContent = message;
    elStatusMsg.className = `status-msg visible ${type}`;
}

function hideStatus() {
    elStatusMsg.className = 'status-msg';
    elStatusMsg.textContent = '';
}

// ── Character Count ──────────────────────────────────────────────────────────

function updateCharCount() {
    const max = parseInt(elMaxChars.value, 10) || 300;
    const current = elOutputText.value.length;
    elCharCount.textContent = `${current} / ${max} characters`;

    elCharCount.className = 'char-count';
    if (current > max) {
        elCharCount.classList.add('over-limit');
    } else if (current >= max * 0.9) {
        elCharCount.classList.add('near-limit');
    }
}

// ── Loading State Helpers ────────────────────────────────────────────────────

function setLoading(on) {
    elBtnGenerate.disabled = on;
    elBtnGenerateTx.textContent = on ? 'Generating…' : '✦ Generate Answer';
    elSpinner.style.display = on ? 'inline-block' : 'none';
}

// ── Page Scraping ────────────────────────────────────────────────────────────

/**
 * Sends a message to the content script on the active tab requesting scraped
 * job/company data. Returns a promise resolving to the response object.
 */
async function scrapeCurrentTab() {
    return new Promise((resolve) => {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs || !tabs.length) return resolve({ success: false, combined: '' });
            chrome.tabs.sendMessage(tabs[0].id, { action: 'scrape_job' }, (response) => {
                if (chrome.runtime.lastError || !response) {
                    return resolve({ success: false, combined: '' });
                }
                resolve(response);
            });
        });
    });
}

/** Triggered by the Scrape Page button or on popup open */
async function handleScrape(silent = false) {
    const result = await scrapeCurrentTab();

    if (result.success && result.combined) {
        elJobDesc.value = result.combined;
        elScrapeBadge.classList.add('visible');
        if (!silent) showStatus('✓ Page scraped successfully!', 'success');
    } else {
        elScrapeBadge.classList.remove('visible');
        if (!silent) showStatus('Could not auto-detect job info on this page. Paste it manually.', 'info');
    }
}

// ── Gemini API Call ──────────────────────────────────────────────────────────

/**
 * Builds the prompt to send to Gemini.
 * @param {string} jobInfo  - Job description / company info
 * @param {string} profile  - User's background/profile text
 * @param {number} maxChars - Target character limit
 */
function buildPrompt(jobInfo, profile, maxChars) {
    return `You are helping a software professional write a brief, genuine, and specific answer to the question: "Why do you want to apply to this company?"

Here is the company / job description:
<job_info>
${jobInfo}
</job_info>

Here is the applicant's background:
<profile>
${profile}
</profile>

Write a 3–5 sentence answer to "Why do you want to apply to this company?" following these rules:
- Target approximately ${maxChars} characters total (be thorough but concise — do not pad unnecessarily).
- Write all sentences as a single flowing paragraph — no bullet points or line breaks.
- Make it specific to this company and role — reference real details from the job description.
- Show genuine motivation: what excites you about the mission, the problems, or the tech.
- Reflect the applicant's engineering mindset, curiosity, and desire for impact.
- Keep it professional and human — no buzzwords, no marketing language, no clichés.
- Do NOT start with "I am excited to" or similar generic openers.
- Do NOT end with fluffy closing lines ("I believe I would be a great fit…").
- Output only the answer text itself — no labels, quotes, or explanation.`.trim();
}

/**
 * Calls the Gemini REST API and returns the generated text.
 * @param {string} apiKey
 * @param {string} prompt
 */
async function callGemini(apiKey, prompt) {
    const url = `${GEMINI_API_URL}?key=${encodeURIComponent(apiKey)}`;

    const body = {
        contents: [
            {
                parts: [{ text: prompt }],
            },
        ],
        generationConfig: {
            temperature: 0.7,
            topP: 0.9,
        },
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });
    console.log(response);


    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const errMsg = errData?.error?.message || `HTTP ${response.status}`;
        throw new Error(`Gemini API error: ${errMsg}`);
    }

    const data = await response.json();
    console.log(data);


    // Extract text from the response
    const candidate = data?.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;

    if (!text) {
        // Check for blocked content
        const reason = candidate?.finishReason;
        throw new Error(reason === 'SAFETY' ? 'Response blocked for safety reasons.' : 'Gemini returned an empty response.');
    }

    return text.trim();
}

/**
 * If the answer exceeds the character limit, ask Gemini to shorten it.
 */
async function shortenAnswer(apiKey, original, maxChars) {
    const prompt = `The following text is ${original.length} characters long and must be shortened to strictly under ${maxChars} characters. Preserve the key ideas, keep it genuine and specific. Output only the shortened text — no explanation.

Text:
${original}`.trim();

    return callGemini(apiKey, prompt);
}

// ── Generate Handler ─────────────────────────────────────────────────────────

async function handleGenerate() {
    hideStatus();

    const apiKey = (elApiKey.value || '').trim();
    const jobDesc = elJobDesc.value.trim();
    const profile = elMyProfile.value.trim();
    const maxChars = parseInt(elMaxChars.value, 10) || 300;

    // ── Validation ──────────────────────────────────────────────────────────
    if (!apiKey) {
        showStatus('⚠ Please enter your Gemini API key in Settings (⚙️).', 'error');
        elSettingsPanel.classList.add('open');
        return;
    }

    if (!jobDesc) {
        showStatus('⚠ Please paste the job description or scrape this page first.', 'error');
        return;
    }

    if (!profile) {
        showStatus('⚠ Please fill in your profile / background.', 'error');
        elMyProfile.focus();
        return;
    }

    // ── Call API ────────────────────────────────────────────────────────────
    setLoading(true);
    elOutputWrapper.classList.remove('visible');

    try {
        const prompt = buildPrompt(jobDesc, profile, maxChars);
        let answer = await callGemini(apiKey, prompt);
        console.log(prompt);


        // If answer is too long, request a shorter version (one retry)
        if (answer.length > maxChars) {
            showStatus('✦ Answer was too long — requesting shorter version…', 'info');
            answer = await shortenAnswer(apiKey, answer, maxChars);

            // Hard trim as last resort
            if (answer.length > maxChars) {
                answer = answer.slice(0, maxChars).replace(/\s+\S*$/, '');
            }
        }

        // ── Show output ─────────────────────────────────────────────────────
        elOutputText.value = answer;
        elOutputWrapper.classList.add('visible');
        updateCharCount();
        hideStatus();

        // Save profile in storage
        await storeSave('myProfile', elMyProfile.value);
        await storeSave('maxChars', elMaxChars.value);

    } catch (err) {
        showStatus(`❌ ${err.message}`, 'error');
    } finally {
        setLoading(false);
    }
}

// ── Copy Handler ─────────────────────────────────────────────────────────────

async function handleCopy() {
    const text = elOutputText.value;
    if (!text) return;

    try {
        await navigator.clipboard.writeText(text);
        elBtnCopy.textContent = '✓ Copied!';
        setTimeout(() => { elBtnCopy.textContent = '📋 Copy to Clipboard'; }, 2000);
    } catch {
        // Fallback: document.execCommand
        elOutputText.select();
        document.execCommand('copy');
        elBtnCopy.textContent = '✓ Copied!';
        setTimeout(() => { elBtnCopy.textContent = '📋 Copy to Clipboard'; }, 2000);
    }
}

// ── Settings Toggle ──────────────────────────────────────────────────────────

elBtnSettings.addEventListener('click', () => {
    elSettingsPanel.classList.toggle('open');
});

elBtnSaveKey.addEventListener('click', async () => {
    const key = elApiKey.value.trim();
    if (!key) {
        showStatus('⚠ API key cannot be empty.', 'error');
        return;
    }
    await storeSave('geminiApiKey', key);
    showStatus('✓ API key saved securely.', 'success');
    elSettingsPanel.classList.remove('open');
});

// ── Event Listeners ──────────────────────────────────────────────────────────

elBtnGenerate.addEventListener('click', handleGenerate);
elBtnCopy.addEventListener('click', handleCopy);
elBtnScrape.addEventListener('click', () => handleScrape(false));

// Live character count on output edits
elOutputText.addEventListener('input', updateCharCount);
elMaxChars.addEventListener('input', updateCharCount);

// Auto-save profile as user types (debounced)
let profileSaveTimer = null;
elMyProfile.addEventListener('input', () => {
    clearTimeout(profileSaveTimer);
    profileSaveTimer = setTimeout(() => storeSave('myProfile', elMyProfile.value), 800);
});

// ── Initialisation ───────────────────────────────────────────────────────────

async function init() {
    // Restore saved values
    const [savedKey, savedProfile, savedMaxChars] = await Promise.all([
        storeLoad('geminiApiKey'),
        storeLoad('myProfile'),
        storeLoad('maxChars'),
    ]);

    if (savedKey) elApiKey.value = savedKey;
    if (savedProfile) elMyProfile.value = savedProfile;
    if (savedMaxChars) elMaxChars.value = savedMaxChars;

    // Try to auto-fill job description from the current page (silent)
    await handleScrape(true);

    // Initialise char count display
    updateCharCount();
}

init();
