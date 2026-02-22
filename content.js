/**
 * content.js — ApplySmart
 * Scrapes job description and company info from the current page.
 * Supports Wellfound/AngelList, LinkedIn, Greenhouse, Lever, Workday, and generic pages.
 */

/**
 * Attempts to extract the company name from the page.
 * Tries structured meta tags first, then falls back to common DOM patterns.
 */
function extractCompanyName() {
  // LinkedIn
  const linkedinCompany = document.querySelector('.job-details-jobs-unified-top-card__company-name a, .topcard__org-name-link');
  if (linkedinCompany) return linkedinCompany.innerText.trim();

  // Wellfound / AngelList
  const wellfoundCompany = document.querySelector('[data-test="company-name"], .startup-name a, h2.text-xl a');
  if (wellfoundCompany) return wellfoundCompany.innerText.trim();

  // Open Graph meta
  const ogSiteName = document.querySelector('meta[property="og:site_name"]');
  if (ogSiteName) return ogSiteName.content.trim();

  // Generic: try page title heuristic
  const title = document.title;
  if (title) {
    // "Senior Engineer at Acme Corp | LinkedIn" → "Acme Corp"
    const atMatch = title.match(/ at (.+?)(?:\s*[|\-–]|$)/);
    if (atMatch) return atMatch[1].trim();
  }

  return '';
}

/**
 * Attempts to extract the job description text from the page.
 * Returns a plain-text string.
 */
function extractJobDescription() {
  // ── LinkedIn ──────────────────────────────────────────────────────────────
  const linkedinDesc = document.querySelector(
    '.job-description__content, .jobs-description__content, .jobs-description-content__text'
  );
  if (linkedinDesc) return linkedinDesc.innerText.trim();

  // ── Wellfound / AngelList ─────────────────────────────────────────────────
  const wellfoundDesc = document.querySelector(
    '[data-test="job-description"], .job-description, .description'
  );
  if (wellfoundDesc) return wellfoundDesc.innerText.trim();

  // ── Greenhouse ────────────────────────────────────────────────────────────
  const greenhouseDesc = document.querySelector('#content');
  if (greenhouseDesc) return greenhouseDesc.innerText.trim();

  // ── Lever ─────────────────────────────────────────────────────────────────
  const leverDesc = document.querySelector('.content[data-qa="job-description"]');
  if (leverDesc) return leverDesc.innerText.trim();

  // ── Workday ───────────────────────────────────────────────────────────────
  const workdayDesc = document.querySelector('[data-automation-id="jobPostingDescription"]');
  if (workdayDesc) return workdayDesc.innerText.trim();

  // ── Generic fallback: biggest <article> or <section> on the page ──────────
  const candidates = [...document.querySelectorAll('article, section, [class*="description"], [class*="job-detail"], [id*="description"]')];
  if (candidates.length) {
    const biggest = candidates.reduce((a, b) => (a.innerText.length > b.innerText.length ? a : b));
    const text = biggest.innerText.trim();
    if (text.length > 100) return text;
  }

  return '';
}

/**
 * Listen for a message from popup.js requesting page data.
 */
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'scrape_job') {
    const companyName = extractCompanyName();
    const jobDescription = extractJobDescription();

    // Build a combined context string
    let combined = '';
    if (companyName) combined += `Company: ${companyName}\n\n`;
    if (jobDescription) combined += jobDescription;

    sendResponse({
      success: true,
      companyName,
      jobDescription,
      combined: combined.trim(),
    });
  }

  // Required to keep the message channel open for async sendResponse
  return true;
});
