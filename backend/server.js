// ============================================================
// server.js - Main Express Server
// This is the entry point for the backend.
// It sets up Express, middleware, and routes.
// Run this file with: node server.js
// ============================================================

// Load environment variables from .env file (if it exists)
// dotenv lets you store config like PORT in a file instead of hardcoding
require("dotenv").config();

// Import Express framework
const express = require("express");

// Import CORS - allows our frontend (different port) to talk to backend
// Without CORS, browser would block the requests for security reasons
const cors = require("cors");

// Import path module (built-in Node.js) for file paths
const path = require("path");0

// Import our translator utility for the /languages endpoint
const { getSupportedLanguages } = require("./utils/translator");

// Create the Express application
const app = express();

// Set PORT - use environment variable or default to 3000
const PORT = process.env.PORT || 3000;


// ============================================================
// MIDDLEWARE SETUP
// Middleware = functions that run on EVERY request before your route handler
// ============================================================

// Enable CORS for all routes (allows any origin)
// In production, you'd restrict this to your frontend's domain
app.use(cors());

// Parse JSON request bodies (needed for POST requests)
// Without this, req.body would be undefined
app.use(express.json());

// Serve static files from "frontend" folder
// This means http://localhost:3000 will serve frontend/index.html
app.use(express.static(path.join(__dirname, "../frontend")));

// Simple request logger - logs every request to console
// Format: [TIME] METHOD /path
app.use((req, res, next) => {
  const time = new Date().toLocaleTimeString();
  console.log(`[${time}] ${req.method} ${req.url}`);
  next(); // IMPORTANT: call next() to continue to the actual route handler
});


// ============================================================
// ROUTES
// ============================================================

// Mount the posts router at /api/posts
// All routes in routes/posts.js will be prefixed with /api/posts
const postsRouter = require("./routes/posts");
app.use("/api/posts", postsRouter);

// GET /api/languages - list all supported translation languages
app.get("/api/languages", (req, res) => {
  res.json({
    success: true,
    languages: getSupportedLanguages(),
  });
});

// GET /api/health - simple health check endpoint
// Used to verify the server is running
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "Server is running!",
    time: new Date().toISOString(),
    version: "1.0.0",
  });
});

// Catch-all route: serve frontend for any unknown path
// This makes the app work as a Single Page Application
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

// Error handler - catches any unhandled errors
// Must have 4 parameters: (err, req, res, next)
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: err.message,
  });
});


// ============================================================
// START THE SERVER
// ============================================================
app.listen(PORT, () => {
  console.log("\n🚀 ====================================");
  console.log(`   Passport Scraper Dashboard`);
  console.log(`   Server running at: http://localhost:${PORT}`);
  console.log(`   API base URL:      http://localhost:${PORT}/api`);
  console.log("=====================================\n");
  console.log("📡 Available API Endpoints:");
  console.log(`   GET  /api/health`);
  console.log(`   GET  /api/posts`);
  console.log(`   GET  /api/posts/stats`);
  console.log(`   GET  /api/posts/filters`);
  console.log(`   GET  /api/posts/:id`);
  console.log(`   POST /api/posts/:id/translate`);
  console.log(`   GET  /api/posts/export/csv`);
  console.log(`   GET  /api/languages`);
  console.log("\n✅ Open http://localhost:3000 in your browser!\n");
});

module.exports = app; // export for testing
