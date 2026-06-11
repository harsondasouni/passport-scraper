// ============================================================
// app.js - Frontend JavaScript
// This file handles:
//   - Fetching data from the backend API
//   - Rendering post cards
//   - Filter / search / sort logic
//   - Translation UI
//   - CSV and PDF export
//   - Charts
// ============================================================

// ---- CONFIG ----
// API_BASE automatically adapts:
// - In development: http://localhost:3000/api
// - In production:  same domain /api
const API_BASE = window.location.hostname === "localhost"
  ? "http://localhost:3000/api"
  : "/api";

// ---- STATE ----
// These variables hold the current state of the app
let allPosts      = [];          // all fetched posts
let displayPosts  = [];          // currently displayed posts
let languages     = [];          // supported translation languages
let showSpam      = false;       // whether to show spam posts
let statsData     = null;        // stats from /api/posts/stats

// ---- INIT ----
// This runs when the page loads
document.addEventListener("DOMContentLoaded", () => {
  loadLanguages();   // load translation languages first
  loadFilters();     // populate filter dropdowns
  loadStats();       // load dashboard statistics
  loadPosts();       // load and display posts

  // Attach event listeners for filters
  document.getElementById("search-input").addEventListener("input", debounce(loadPosts, 400));
  document.getElementById("filter-platform").addEventListener("change", loadPosts);
  document.getElementById("filter-country").addEventListener("change", loadPosts);
  document.getElementById("filter-category").addEventListener("change", loadPosts);
  document.getElementById("filter-sentiment").addEventListener("change", loadPosts);
  document.getElementById("sort-by").addEventListener("change", loadPosts);

  // Update "last updated" timestamp every minute
  updateTimestamp();
  setInterval(updateTimestamp, 60000);
});


// ============================================================
// DATA FETCHING
// ============================================================

/**
 * loadPosts - fetches posts from the API with current filter values
 * Builds a query string from the filter dropdowns and calls the API
 */
async function loadPosts() {
  showLoading();

  // Read current filter values from the DOM
  const search    = document.getElementById("search-input").value.trim();
  const platform  = document.getElementById("filter-platform").value;
  const country   = document.getElementById("filter-country").value;
  const category  = document.getElementById("filter-category").value;
  const sentiment = document.getElementById("filter-sentiment").value;
  const sortBy    = document.getElementById("sort-by").value;

  // Build URL query string
  // Example: /api/posts?platform=Twitter&country=India&sortBy=engagement
  const params = new URLSearchParams();
  if (search)              params.set("search", search);
  if (platform !== "All")  params.set("platform", platform);
  if (country !== "All")   params.set("country", country);
  if (category !== "All")  params.set("category", category);
  if (sentiment !== "All") params.set("sentiment", sentiment);
  params.set("sortBy", sortBy);
  params.set("showSpam", showSpam);

  try {
    // Call the API
    const response = await fetch(`${API_BASE}/posts?${params.toString()}`);
    const data = await response.json();

    if (data.success) {
      displayPosts = data.posts;
      renderPosts(data.posts);
      document.getElementById("results-count").textContent = data.total;
    } else {
      showError("Failed to load posts.");
    }
  } catch (err) {
    console.error("Error fetching posts:", err);
    showError("Cannot connect to server. Make sure backend is running on port 3000.");
  }
}

/**
 * loadStats - fetches dashboard statistics
 */
async function loadStats() {
  try {
    const response = await fetch(`${API_BASE}/posts/stats`);
    const data = await response.json();

    if (data.success) {
      statsData = data.stats;
      renderStats(data.stats);
      renderCharts(data.stats);
    }
  } catch (err) {
    console.error("Error fetching stats:", err);
  }
}

/**
 * loadFilters - fetches available filter options and populates dropdowns
 */
async function loadFilters() {
  try {
    const response = await fetch(`${API_BASE}/posts/filters`);
    const data = await response.json();

    if (data.success) {
      populateSelect("filter-platform", data.filters.platforms);
      populateSelect("filter-country",  data.filters.countries);
      populateSelect("filter-category", data.filters.categories);
    }
  } catch (err) {
    console.error("Error fetching filters:", err);
  }
}

/**
 * loadLanguages - fetches supported languages for translation
 */
async function loadLanguages() {
  try {
    const response = await fetch(`${API_BASE}/languages`);
    const data = await response.json();
    if (data.success) languages = data.languages;
  } catch (err) {
    console.error("Error fetching languages:", err);
  }
}

/**
 * refreshPosts - reloads posts and stats
 */
async function refreshPosts() {
  showToast("🔄 Refreshing...");
  await Promise.all([loadPosts(), loadStats()]);
  showToast("✅ Refreshed!");
}


// ============================================================
// RENDERING
// ============================================================

/**
 * renderPosts - takes array of posts and builds HTML cards
 * @param {object[]} posts
 */
function renderPosts(posts) {
  const grid = document.getElementById("posts-grid");

  // Empty state: no posts found
  if (!posts || posts.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🔍</div>
        <div class="empty-title">No posts found</div>
        <p>Try changing your filters or search term.</p>
      </div>`;
    return;
  }

  // Build all post cards as HTML strings and join together
  grid.innerHTML = posts.map(post => createPostCard(post)).join("");
}

/**
 * createPostCard - returns HTML string for a single post card
 * @param {object} post
 * @returns {string} HTML
 */
function createPostCard(post) {
  // --- Platform badge color class ---
  const platformClass = post.platform.toLowerCase();

  // --- Sentiment badge ---
  const sentClass = post.sentiment.toLowerCase();
  const sentEmoji = { positive: "😊", neutral: "😐", negative: "😞" }[sentClass] || "";

  // --- Time ago string ---
  const timeAgo = getTimeAgo(post.timestamp);

  // --- Spam tag ---
  const spamTag = post.isSpam
    ? `<span class="spam-tag">⚠️ SPAM</span>`
    : "";

  // --- Similar posts buttons ---
  const similarHTML = post.similarPosts && post.similarPosts.length > 0
    ? `<div class="similar-section">
         <div class="similar-label">🔗 Similar Posts (${post.similarPosts.length})</div>
         <div class="similar-tags">
           ${post.similarPosts.slice(0, 3).map(id =>
             `<button class="similar-tag" onclick="scrollToPost('${id}')">Post #${id}</button>`
           ).join("")}
         </div>
       </div>`
    : "";

  // --- Translation dropdown ---
  const langOptions = languages.map(l =>
    `<option value="${l.code}">${l.name}</option>`
  ).join("");

  const translateHTML = `
    <div class="translate-panel" id="translate-${post.id}" style="display:none">
      <div class="translate-header">
        <span class="translate-title">🌍 Translate</span>
        <select class="translate-select" onchange="translatePost('${post.id}', this.value)">
          <option value="">-- Select Language --</option>
          ${langOptions}
        </select>
      </div>
      <div class="translated-text" id="translated-text-${post.id}"></div>
    </div>`;

  // --- Full card HTML ---
  return `
    <div class="post-card ${post.isSpam ? 'spam' : ''}"
         data-platform="${post.platform}"
         data-id="${post.id}"
         id="post-${post.id}">

      <div class="card-header">
        <div class="post-meta">
          <span class="platform-badge ${platformClass}">${getPlatformIcon(post.platform)} ${post.platform}</span>
          <span class="post-username">${escapeHtml(post.username)}</span>
          <span class="post-time">⏰ ${timeAgo}</span>
        </div>
        ${spamTag}
      </div>

      <div class="badge-row">
        <span class="badge badge-country">🌍 ${post.country}</span>
        <span class="badge badge-category">🏷️ ${post.category}</span>
        <span class="sentiment-badge ${sentClass}">${sentEmoji} ${post.sentiment}</span>
      </div>

      <div class="post-text">${escapeHtml(post.text)}</div>

      <div class="summary-box">
        <div class="summary-label">🤖 AI Summary</div>
        ${escapeHtml(post.summary)}
      </div>

      <div class="engagement-row">
        <span class="eng-item">👍 ${post.likes}</span>
        <span class="eng-item">💬 ${post.comments}</span>
        <span class="eng-item">🔁 ${post.shares}</span>
        <span class="eng-score">Score: ${post.engagement}</span>
      </div>

      ${translateHTML}
      ${similarHTML}

      <div class="card-actions">
        <button class="card-btn" onclick="toggleTranslate('${post.id}')">
          🌍 Translate
        </button>
        <button class="card-btn" onclick="copyPost('${post.id}')">
          📋 Copy
        </button>
      </div>

    </div>`;
}

/**
 * renderStats - updates the top stats bar numbers
 */
function renderStats(stats) {
  document.getElementById("stat-total").textContent = stats.totalPosts;
  document.getElementById("stat-spam").textContent = stats.spamFiltered;
  document.getElementById("stat-engagement").textContent = formatNumber(stats.totalEngagement);
  document.getElementById("stat-country").textContent =
    stats.topCountry ? stats.topCountry.country : "--";
}

/**
 * renderCharts - builds the bar charts for sentiment, platform, category
 */
function renderCharts(stats) {
  // Sentiment chart
  renderBarChart("sentiment-chart", stats.bySentiment, {
    Positive: "#0e9f6e",
    Neutral:  "#6b7280",
    Negative: "#e02424",
  });

  // Platform chart
  renderBarChart("platform-chart", stats.byPlatform, {
    Twitter:   "#1da1f2",
    Reddit:    "#ff4500",
    Facebook:  "#1877f2",
    Instagram: "#e1306c",
  });

  // Category chart (top 5 only)
  const topCategories = Object.fromEntries(
    Object.entries(stats.byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
  );
  renderBarChart("category-chart", topCategories, null);
}

/**
 * renderBarChart - builds a simple CSS bar chart
 * @param {string} containerId - DOM element ID
 * @param {object} data        - { label: count, ... }
 * @param {object|null} colors - { label: colorHex, ... }
 */
function renderBarChart(containerId, data, colors) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(e => e[1]), 1);

  container.innerHTML = entries.map(([label, count]) => {
    const pct = Math.round((count / max) * 100);
    const color = colors && colors[label] ? colors[label] : "#1a56db";
    return `
      <div class="bar-item">
        <div class="bar-label">
          <span>${label}</span>
          <span>${count}</span>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${pct}%; background:${color}"></div>
        </div>
      </div>`;
  }).join("");
}


// ============================================================
// TRANSLATION
// ============================================================

/**
 * toggleTranslate - shows/hides the translation panel for a post
 */
function toggleTranslate(postId) {
  const panel = document.getElementById(`translate-${postId}`);
  if (!panel) return;
  panel.style.display = panel.style.display === "none" ? "block" : "none";
}

/**
 * translatePost - calls the API to translate a post, then shows result
 * @param {string} postId
 * @param {string} targetLang - e.g. "hi"
 */
async function translatePost(postId, targetLang) {
  if (!targetLang) return;

  const resultEl = document.getElementById(`translated-text-${postId}`);
  resultEl.textContent = "Translating...";

  try {
    const response = await fetch(`${API_BASE}/posts/${postId}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetLang }),
    });

    const data = await response.json();

    if (data.success) {
      resultEl.textContent = data.translated;
      // Show demo note if applicable
      if (data.isDemo) {
        resultEl.innerHTML += `<div class="translate-note">⚠️ Demo mode — real API needed for production</div>`;
      }
    } else {
      resultEl.textContent = "Translation failed: " + data.error;
    }
  } catch (err) {
    resultEl.textContent = "Error: Cannot connect to server.";
  }
}


// ============================================================
// EXPORT FUNCTIONS
// ============================================================

/**
 * exportCSV - triggers CSV download from the API
 */
function exportCSV() {
  // We just redirect to the CSV endpoint - browser will download it
  window.open(`${API_BASE}/posts/export/csv`, "_blank");
  showToast("📥 CSV download started!");
}

/**
 * exportPDF - generates a PDF of current posts using jsPDF
 */
function exportPDF() {
  // Check if jsPDF is loaded
  if (typeof window.jspdf === "undefined") {
    showToast("❌ PDF library not loaded. Check internet connection.");
    return;
  }

  showToast("📄 Generating PDF...");

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageWidth = 210; // A4 width in mm
  const margin = 15;
  let y = 20; // current Y position on page

  // --- Title ---
  doc.setFontSize(16);
  doc.setTextColor(26, 86, 219);
  doc.text("Passport Social Media Monitor", margin, y);
  y += 8;

  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}  |  Posts shown: ${displayPosts.length}`, margin, y);
  y += 10;

  // --- Line separator ---
  doc.setDrawColor(200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // --- Loop through each post ---
  const postsToExport = displayPosts.filter(p => !p.isSpam);

  for (const post of postsToExport) {
    // Check if we need a new page (leave 30mm margin at bottom)
    if (y > 260) {
      doc.addPage();
      y = 20;
    }

    // Platform + Country
    doc.setFontSize(10);
    doc.setTextColor(26, 86, 219);
    doc.text(`${post.platform} | ${post.country} | ${post.category} | ${post.sentiment}`, margin, y);
    y += 5;

    // Username + Time
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text(`${post.username}  •  ${getTimeAgo(post.timestamp)}`, margin, y);
    y += 5;

    // Post text (wrapped)
    doc.setFontSize(9);
    doc.setTextColor(30);
    const wrappedText = doc.splitTextToSize(post.text, pageWidth - margin * 2);
    // Limit to 4 lines to save space
    const limitedText = wrappedText.slice(0, 4);
    doc.text(limitedText, margin, y);
    y += limitedText.length * 4 + 2;

    // Engagement
    doc.setFontSize(8);
    doc.setTextColor(80);
    doc.text(`👍 ${post.likes}  💬 ${post.comments}  🔁 ${post.shares}  Score: ${post.engagement}`, margin, y);
    y += 4;

    // Divider
    doc.setDrawColor(220);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;
  }

  // Save the PDF
  doc.save("passport_posts.pdf");
  showToast("✅ PDF saved!");
}


// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * toggleSpam - toggles showing spam posts
 */
function toggleSpam() {
  showSpam = !showSpam;
  const btn = document.getElementById("spam-toggle");
  btn.textContent = showSpam ? "🚫 Hide Spam" : "🚫 Show Spam";
  loadPosts();
}

/**
 * scrollToPost - scrolls page to a specific post card
 */
function scrollToPost(postId) {
  const el = document.getElementById(`post-${postId}`);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    // Briefly highlight the card
    el.style.outline = "2px solid #1a56db";
    setTimeout(() => { el.style.outline = ""; }, 2000);
  } else {
    showToast(`Post #${postId} not in current view — clear filters.`);
  }
}

/**
 * copyPost - copies post text to clipboard
 */
function copyPost(postId) {
  const post = displayPosts.find(p => p.id === postId);
  if (!post) return;

  const text = `[${post.platform}] ${post.username}\n${post.text}\n${post.country} | ${post.category} | ${post.sentiment}`;
  navigator.clipboard.writeText(text).then(() => {
    showToast("📋 Post copied to clipboard!");
  }).catch(() => {
    showToast("❌ Copy failed — try manually.");
  });
}

/**
 * populateSelect - fills a <select> element with options
 */
function populateSelect(id, options) {
  const select = document.getElementById(id);
  if (!select) return;
  // Keep the first "All" option, then add the rest
  select.innerHTML = options.map(opt =>
    `<option value="${opt}">${opt}</option>`
  ).join("");
}

/**
 * getTimeAgo - converts ISO timestamp to "2 hours ago" format
 */
function getTimeAgo(isoString) {
  const diff = Date.now() - new Date(isoString).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

/**
 * getPlatformIcon - returns emoji for a platform name
 */
function getPlatformIcon(platform) {
  const icons = {
    Twitter: "🐦", Reddit: "🤖", Facebook: "👤", Instagram: "📷"
  };
  return icons[platform] || "🌐";
}

/**
 * formatNumber - formats large numbers (12500 → 12.5K)
 */
function formatNumber(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000)    return (n / 1000).toFixed(1) + "K";
  return n;
}

/**
 * escapeHtml - prevents XSS by escaping HTML characters
 */
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * debounce - delays function call until user stops typing
 * Prevents API call on every keystroke
 */
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * showLoading - displays spinner in posts grid
 */
function showLoading() {
  document.getElementById("posts-grid").innerHTML = `
    <div class="loading-state" style="grid-column:1/-1">
      <div class="spinner"></div>
      <p>Loading posts...</p>
    </div>`;
}

/**
 * showError - displays error message in posts grid
 */
function showError(message) {
  document.getElementById("posts-grid").innerHTML = `
    <div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon">❌</div>
      <div class="empty-title">Error</div>
      <p>${message}</p>
    </div>`;
}

/**
 * showToast - shows a brief notification at bottom-right
 */
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

/**
 * updateTimestamp - updates the "last updated" text in header
 */
function updateTimestamp() {
  const el = document.getElementById("last-updated");
  if (el) el.textContent = `Updated: ${new Date().toLocaleTimeString()}`;
}
