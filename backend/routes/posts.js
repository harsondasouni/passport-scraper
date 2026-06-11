// ============================================================
// posts.js (routes) - API Endpoints for Posts
// This file defines all the URL routes for our API.
// Express "router" lets us separate routes into different files.
// ============================================================

const express = require("express");
const router = express.Router(); // creates a mini-app for routes

// Import our data and utilities
const { MOCK_POSTS } = require("../data/posts");
const { enrichPosts } = require("../utils/analyzer");
const { translatePost } = require("../utils/translator");

// Pre-process all posts once when server starts (performance optimization)
// enrichPosts adds: category, sentiment, isSpam, engagement, summary, similarPosts
let ALL_POSTS = enrichPosts(MOCK_POSTS);


// ============================================================
// GET /api/posts
// Returns all posts (filtered, sorted, searched)
//
// Query parameters (all optional):
//   ?platform=Twitter        - filter by platform
//   ?country=India           - filter by country
//   ?category=Renewal        - filter by category
//   ?sentiment=Positive      - filter by sentiment
//   ?search=tatkal           - search in post text
//   ?sortBy=time             - sort: time | engagement | sentiment
//   ?showSpam=false          - include spam posts (default: false)
// ============================================================
router.get("/", (req, res) => {
  // Start with all posts
  let posts = [...ALL_POSTS];

  // Step 1: Remove spam unless explicitly requested
  const showSpam = req.query.showSpam === "true";
  if (!showSpam) {
    posts = posts.filter(p => !p.isSpam);
  }

  // Step 2: Filter by platform (case-insensitive comparison)
  if (req.query.platform && req.query.platform !== "All") {
    posts = posts.filter(p =>
      p.platform.toLowerCase() === req.query.platform.toLowerCase()
    );
  }

  // Step 3: Filter by country
  if (req.query.country && req.query.country !== "All") {
    posts = posts.filter(p =>
      p.country.toLowerCase() === req.query.country.toLowerCase()
    );
  }

  // Step 4: Filter by category
  if (req.query.category && req.query.category !== "All") {
    posts = posts.filter(p =>
      p.category.toLowerCase() === req.query.category.toLowerCase()
    );
  }

  // Step 5: Filter by sentiment
  if (req.query.sentiment && req.query.sentiment !== "All") {
    posts = posts.filter(p =>
      p.sentiment.toLowerCase() === req.query.sentiment.toLowerCase()
    );
  }

  // Step 6: Search in text (case-insensitive)
  if (req.query.search) {
    const searchTerm = req.query.search.toLowerCase();
    posts = posts.filter(p =>
      p.text.toLowerCase().includes(searchTerm) ||
      p.username.toLowerCase().includes(searchTerm) ||
      p.country.toLowerCase().includes(searchTerm)
    );
  }

  // Step 7: Sort
  const sortBy = req.query.sortBy || "time"; // default: newest first

  if (sortBy === "time") {
    // Sort by timestamp - newest first
    posts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  } else if (sortBy === "engagement") {
    // Sort by engagement score - highest first
    posts.sort((a, b) => b.engagement - a.engagement);
  } else if (sortBy === "sentiment") {
    // Sort alphabetically by sentiment: Positive > Neutral > Negative
    const order = { "Positive": 0, "Neutral": 1, "Negative": 2 };
    posts.sort((a, b) => (order[a.sentiment] || 1) - (order[b.sentiment] || 1));
  }

  // Step 8: Return response with metadata
  res.json({
    success: true,
    total: posts.length,
    filters: {
      platform: req.query.platform || "All",
      country: req.query.country || "All",
      category: req.query.category || "All",
      sentiment: req.query.sentiment || "All",
      search: req.query.search || "",
      sortBy,
    },
    posts,
  });
});


// ============================================================
// GET /api/posts/stats
// Returns summary statistics for the dashboard
// ============================================================
router.get("/stats", (req, res) => {
  // Only count non-spam posts for stats
  const validPosts = ALL_POSTS.filter(p => !p.isSpam);

  // Count posts per platform
  const byPlatform = {};
  validPosts.forEach(p => {
    byPlatform[p.platform] = (byPlatform[p.platform] || 0) + 1;
  });

  // Count posts per sentiment
  const bySentiment = { Positive: 0, Neutral: 0, Negative: 0 };
  validPosts.forEach(p => {
    bySentiment[p.sentiment] = (bySentiment[p.sentiment] || 0) + 1;
  });

  // Count posts per category
  const byCategory = {};
  validPosts.forEach(p => {
    byCategory[p.category] = (byCategory[p.category] || 0) + 1;
  });

  // Total engagement
  const totalEngagement = validPosts.reduce((sum, p) => sum + p.engagement, 0);

  // Most active country
  const byCountry = {};
  validPosts.forEach(p => {
    byCountry[p.country] = (byCountry[p.country] || 0) + 1;
  });
  const topCountry = Object.entries(byCountry).sort((a, b) => b[1] - a[1])[0];

  res.json({
    success: true,
    stats: {
      totalPosts: validPosts.length,
      spamFiltered: ALL_POSTS.filter(p => p.isSpam).length,
      totalEngagement,
      byPlatform,
      bySentiment,
      byCategory,
      topCountry: topCountry ? { country: topCountry[0], count: topCountry[1] } : null,
      byCountry,
    },
  });
});


// ============================================================
// GET /api/posts/filters
// Returns all available filter options for dropdowns
// ============================================================
router.get("/filters", (req, res) => {
  const validPosts = ALL_POSTS.filter(p => !p.isSpam);

  // Get unique values using Set
  const platforms  = [...new Set(validPosts.map(p => p.platform))].sort();
  const countries  = [...new Set(validPosts.map(p => p.country))].sort();
  const categories = [...new Set(validPosts.map(p => p.category))].sort();

  res.json({
    success: true,
    filters: {
      platforms: ["All", ...platforms],
      countries: ["All", ...countries],
      categories: ["All", ...categories],
      sentiments: ["All", "Positive", "Neutral", "Negative"],
      sortOptions: ["time", "engagement", "sentiment"],
    },
  });
});


// ============================================================
// GET /api/posts/:id
// Returns a single post by ID
// ============================================================
router.get("/:id", (req, res) => {
  const post = ALL_POSTS.find(p => p.id === req.params.id);

  if (!post) {
    // 404 means "not found"
    return res.status(404).json({
      success: false,
      error: `Post with ID '${req.params.id}' not found`,
    });
  }

  // Find full details of similar posts
  const similarPostDetails = ALL_POSTS.filter(p =>
    post.similarPosts.includes(p.id) && !p.isSpam
  );

  res.json({
    success: true,
    post: {
      ...post,
      similarPostDetails, // include full similar post objects
    },
  });
});


// ============================================================
// POST /api/posts/:id/translate
// Translates a post to a target language
// Body: { targetLang: "hi" }
// ============================================================
router.post("/:id/translate", (req, res) => {
  const post = ALL_POSTS.find(p => p.id === req.params.id);

  if (!post) {
    return res.status(404).json({
      success: false,
      error: `Post with ID '${req.params.id}' not found`,
    });
  }

  // Get target language from request body
  const { targetLang } = req.body;

  if (!targetLang) {
    return res.status(400).json({
      success: false,
      error: "Please provide 'targetLang' in request body. Example: { \"targetLang\": \"hi\" }",
    });
  }

  // Call our translator utility
  const result = translatePost(post.text, targetLang);

  if (result.error) {
    return res.status(400).json({ success: false, error: result.error });
  }

  res.json({
    success: true,
    postId: post.id,
    originalText: post.text,
    originalLang: post.language,
    ...result,
  });
});


// ============================================================
// GET /api/posts/export/csv
// Returns all valid posts as CSV format string
// The frontend will trigger a file download from this
// ============================================================
router.get("/export/csv", (req, res) => {
  const validPosts = ALL_POSTS.filter(p => !p.isSpam);

  // CSV header row
  const headers = ["id", "platform", "username", "country", "category",
                   "sentiment", "likes", "comments", "shares", "engagement",
                   "timestamp", "text"];

  // Convert each post to a CSV row
  const rows = validPosts.map(post => {
    return headers.map(h => {
      let val = post[h] !== undefined ? post[h] : "";
      // Wrap in quotes if value contains comma or newline
      if (typeof val === "string" && (val.includes(",") || val.includes("\n"))) {
        val = `"${val.replace(/"/g, '""')}"`; // escape internal quotes
      }
      return val;
    }).join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");

  // Set headers to trigger file download in browser
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=passport_posts.csv");
  res.send(csvContent);
});


module.exports = router;
