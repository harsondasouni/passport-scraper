// ============================================================
// analyzer.js - Post Analysis Utilities
// This file has all the "smart" logic:
// - Category detection by keywords
// - Sentiment detection (positive/negative/neutral)
// - Spam/gibberish filtering
// - Simple AI-like summary
// - Post clustering by similar keywords
// ============================================================

// ---- 1. CATEGORY DETECTION ----
// We look for keywords in the post text and assign a category.
// This is called "keyword matching" - very simple but effective.

const CATEGORY_KEYWORDS = {
  "Renewal":       ["renew", "renewal", "renewed", "reissue", "expir"],
  "New Application": ["first passport", "new passport", "apply", "applied", "application", "first time"],
  "Delays & Issues": ["delay", "pending", "wait", "waiting", "slow", "backlog", "stuck", "denied", "rejected", "rejected"],
  "Lost / Stolen": ["lost", "stolen", "missing", "emergency", "police complaint"],
  "Policy & News": ["policy", "law", "rule", "government", "ministry", "announce", "breaking", "new system", "ETIAS", "EES", "NFC", "e-passport"],
  "Travel Tips":   ["tip", "tips", "advice", "guide", "how to", "steps", "checklist", "reminder", "photo", "document"],
  "Visa Info":     ["visa", "visa-free", "henley", "index", "ranking", "access", "countries"],
  "Scam Alert":    ["scam", "fraud", "fake", "warning", "alert", "cheat", "illegal"],
};

/**
 * detectCategory - looks at post text and returns the best matching category
 * @param {string} text - the post content
 * @returns {string} - category name
 */
function detectCategory(text) {
  const lower = text.toLowerCase(); // convert to lowercase for easier matching

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const word of keywords) {
      if (lower.includes(word)) {
        return category; // return first matching category
      }
    }
  }

  return "General"; // default if no keywords match
}


// ---- 2. SENTIMENT DETECTION ----
// We check for positive/negative words to guess the mood of the post.
// This is very basic - real sentiment analysis uses machine learning.

const POSITIVE_WORDS = [
  "great", "excellent", "amazing", "smooth", "easy", "fast", "quick",
  "happy", "excited", "proud", "beautiful", "stunning", "love", "worth",
  "perfect", "helpful", "simple", "good", "best", "fantastic", "wonderful",
  "thrilled", "cleared", "success", "approved", "got it", "finally"
];

const NEGATIVE_WORDS = [
  "terrible", "bad", "rude", "slow", "delay", "denied", "rejected",
  "frustrated", "angry", "worst", "horrible", "wait", "pending",
  "scam", "fraud", "fake", "problem", "issue", "stuck", "failed",
  "insane", "outrage", "disappoint", "useless", "broken"
];

/**
 * detectSentiment - returns "Positive", "Negative", or "Neutral"
 * @param {string} text
 * @returns {string}
 */
function detectSentiment(text) {
  const lower = text.toLowerCase();
  let score = 0;

  // +1 for each positive word found
  for (const word of POSITIVE_WORDS) {
    if (lower.includes(word)) score++;
  }

  // -1 for each negative word found
  for (const word of NEGATIVE_WORDS) {
    if (lower.includes(word)) score--;
  }

  if (score > 0) return "Positive";
  if (score < 0) return "Negative";
  return "Neutral";
}


// ---- 3. SPAM / GIBBERISH FILTER ----
// We use simple rules to detect spam or low-quality posts.

/**
 * isSpam - returns true if the post looks like spam/gibberish
 * Rules used:
 * 1. Too many special characters or repeated letters
 * 2. Contains known spam phrases
 * 3. Very low engagement (0 likes AND 0 comments) + suspicious text
 * 4. Contains URLs in suspicious context
 * @param {object} post
 * @returns {boolean}
 */
function isSpam(post) {
  const text = post.text.toLowerCase();

  // Rule 1: Check for too many repeated characters (like "aaaaaaa" or "!!!!!!")
  if (/(.)\1{4,}/.test(text)) return true; // same char repeated 5+ times

  // Rule 2: Known spam phrases
  const spamPhrases = [
    "click here", "buy cheap", "best price", "discount", "www.",
    "limited offer", "act now", "free money", "make money fast"
  ];
  for (const phrase of spamPhrases) {
    if (text.includes(phrase)) return true;
  }

  // Rule 3: Ratio of non-alphabet characters is very high (like "asdf asdf asdf!!!")
  const letters = (text.match(/[a-z]/g) || []).length;
  const total = text.length;
  if (total > 20 && letters / total < 0.4) return true; // less than 40% letters = suspicious

  // Rule 4: Very short and meaningless (less than 10 words AND no engagement)
  const wordCount = text.trim().split(/\s+/).length;
  if (wordCount < 5 && post.likes === 0 && post.comments === 0) return true;

  return false; // not spam
}


// ---- 4. ENGAGEMENT SCORE ----
// A single number that combines likes + comments + shares.
// Used for sorting by popularity.

/**
 * calcEngagement - returns total engagement count
 * @param {object} post
 * @returns {number}
 */
function calcEngagement(post) {
  return (post.likes || 0) + (post.comments || 0) * 2 + (post.shares || 0) * 3;
  // Comments worth 2x, shares worth 3x because they spread content more
}


// ---- 5. SIMPLE SUMMARY GENERATOR ----
// We don't use real AI here - just pick the first 2 sentences of the post.
// In production, you'd call OpenAI or similar.

/**
 * generateSummary - creates a short summary of the post
 * @param {string} text
 * @returns {string}
 */
function generateSummary(text) {
  // Remove hashtags and @mentions for cleaner summary
  let clean = text.replace(/#\w+/g, "").replace(/@\w+/g, "").trim();

  // Split into sentences by period, exclamation, or question mark
  const sentences = clean.split(/[.!?]+/).filter(s => s.trim().length > 10);

  if (sentences.length === 0) return text.substring(0, 100) + "...";

  // Take first 1-2 sentences, max 120 characters
  let summary = sentences.slice(0, 2).join(". ").trim();
  if (summary.length > 120) summary = summary.substring(0, 120) + "...";

  return summary || text.substring(0, 100);
}


// ---- 6. CLUSTER / SIMILAR POSTS ----
// Find which posts are "similar" by counting shared keywords.
// Returns IDs of similar posts for each post.

// Keywords we use for clustering (ignore common words)
const CLUSTER_KEYWORDS = [
  "renew", "renewal", "delay", "denied", "lost", "stolen", "visa",
  "tip", "tips", "photo", "scam", "fraud", "india", "usa", "uk",
  "canada", "australia", "germany", "japan", "china", "henley", "policy",
  "tatkal", "biometric", "e-passport", "nfc", "eu"
];

/**
 * getKeywordsInPost - returns list of matching cluster keywords in a post
 * @param {string} text
 * @returns {string[]}
 */
function getKeywordsInPost(text) {
  const lower = text.toLowerCase();
  return CLUSTER_KEYWORDS.filter(kw => lower.includes(kw));
}

/**
 * findSimilarPosts - for each post, find IDs of posts with 2+ shared keywords
 * @param {object[]} posts
 * @returns {object} - map of postId -> [similarPostId, ...]
 */
function findSimilarPosts(posts) {
  const clusterMap = {};

  // For each post, check overlap with every other post
  for (const post of posts) {
    const myKeywords = getKeywordsInPost(post.text);
    const similar = [];

    for (const other of posts) {
      if (other.id === post.id) continue; // skip self

      const otherKeywords = getKeywordsInPost(other.text);

      // Count shared keywords
      const shared = myKeywords.filter(kw => otherKeywords.includes(kw));
      if (shared.length >= 2) {
        similar.push(other.id);
      }
    }

    clusterMap[post.id] = similar;
  }

  return clusterMap;
}


// ---- 7. ENRICH POSTS ----
// Takes raw posts and adds computed fields: category, sentiment, spam flag, summary

/**
 * enrichPosts - adds analysis fields to each post
 * @param {object[]} posts - raw posts array
 * @returns {object[]} - enriched posts
 */
function enrichPosts(posts) {
  // First mark all spam posts
  const enriched = posts.map(post => ({
    ...post, // copy all existing fields
    category:   detectCategory(post.text),
    sentiment:  detectSentiment(post.text),
    isSpam:     isSpam(post),
    engagement: calcEngagement(post),
    summary:    generateSummary(post.text),
  }));

  // Then compute clusters (needs all posts)
  const clusterMap = findSimilarPosts(enriched.filter(p => !p.isSpam));

  return enriched.map(post => ({
    ...post,
    similarPosts: clusterMap[post.id] || [],
  }));
}


// Export all functions so routes can use them
module.exports = {
  detectCategory,
  detectSentiment,
  isSpam,
  calcEngagement,
  generateSummary,
  findSimilarPosts,
  enrichPosts,
};
