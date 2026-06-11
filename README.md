#  Passport Social Media Monitor Dashboard

> **Internship Assignment** — Social Media Scraper Dashboard for passport-related posts from the last 24 hours.

A full-stack web application that collects, analyzes, and visualizes passport-related social media posts. Built with Node.js + Express (backend) and vanilla HTML/CSS/JavaScript (frontend).

---

##  Live Demo

**[Click here to view the live dashboard →](https://your-app.railway.app)**
*(Replace this link with your Railway deployment URL)*

---

## Features

| Feature | Description |
|---|---|
|  Dashboard | Real-time stats: total posts, spam filtered, engagement, top country |
|  Search | Full-text search across post content, usernames, countries |
|  Filters | Filter by Platform, Country, Category, Sentiment |
|  Sort | Sort by Time, Engagement score, or Sentiment |
|  AI Summary | Automatic short summary for each post |
|  Clustering | Groups similar posts by shared keyword matching |
|  Translation | Demo translation to 10 languages |
|  Export CSV | Download all posts as a spreadsheet |
|  Export PDF | Download a formatted PDF report |
|  Responsive | Works on mobile, tablet, and desktop |

---

##  Folder Structure

```
passport-scraper/
│
├── backend/                    # Node.js + Express server
│   ├── server.js               # Main server entry point
│   ├── routes/
│   │   └── posts.js            # All /api/posts endpoints
│   ├── data/
│   │   └── posts.js            # Mock social media post data
│   └── utils/
│       ├── analyzer.js         # Category, sentiment, spam, summary logic
│       └── translator.js       # Mock translation for 10 languages
│
├── frontend/                   # HTML + CSS + JS (no framework)
│   ├── index.html              # Main dashboard page
│   ├── css/
│   │   └── styles.css          # All styles, responsive layout
│   └── js/
│       └── app.js              # All frontend logic
│
├── package.json                # Node.js dependencies
├── railway.json                # One-click Railway deployment config
├── postman-collection.json     # API testing collection
├── .env                        # Environment variables (PORT=3000)
├── .gitignore                  # Ignores node_modules, .env
└── README.md                   # This file
```

---

##  Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- A terminal (Command Prompt / PowerShell / Terminal)

### Steps

```bash
# 1. Clone or download the project
git clone https://github.com/YOUR_USERNAME/passport-scraper.git
cd passport-scraper

# 2. Install dependencies
npm install

# 3. Start the server
node backend/server.js

# 4. Open in browser
# Go to: http://localhost:3000
```

That's it! You should see the dashboard at `http://localhost:3000`.

---

##  API Endpoints

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Check if server is running |
| GET | `/posts` | Get all posts (supports query filters) |
| GET | `/posts/stats` | Dashboard statistics |
| GET | `/posts/filters` | Available filter options for dropdowns |
| GET | `/posts/:id` | Get a single post by ID |
| POST | `/posts/:id/translate` | Translate a post to another language |
| GET | `/posts/export/csv` | Download all posts as CSV |
| GET | `/languages` | List supported translation languages |

### Query Parameters for `GET /api/posts`

| Parameter | Example | Description |
|-----------|---------|-------------|
| `platform` | `?platform=Twitter` | Filter by social platform |
| `country` | `?country=India` | Filter by country |
| `category` | `?category=Renewal` | Filter by category |
| `sentiment` | `?sentiment=Positive` | Filter by sentiment |
| `search` | `?search=tatkal` | Search in post text |
| `sortBy` | `?sortBy=engagement` | Sort: `time`, `engagement`, `sentiment` |
| `showSpam` | `?showSpam=true` | Include spam posts |

### Example API Calls

```bash
# Get all posts
GET http://localhost:3000/api/posts

# Get India Twitter posts sorted by engagement
GET http://localhost:3000/api/posts?country=India&platform=Twitter&sortBy=engagement

# Translate post #1 to Hindi
POST http://localhost:3000/api/posts/1/translate
Body: { "targetLang": "hi" }

# Download CSV
GET http://localhost:3000/api/posts/export/csv
```

---

##  Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                     BROWSER (User)                       │
│   index.html + styles.css + app.js                      │
│                                                          │
│   [Filters] [Search] [Sort] → Builds query params       │
│   Calls fetch() → API → Renders cards                   │
└───────────────────┬─────────────────────────────────────┘
                    │ HTTP Requests (GET/POST)
                    ▼
┌─────────────────────────────────────────────────────────┐
│               BACKEND (Node.js + Express)                │
│                                                          │
│   server.js                                             │
│   ├── Middleware: cors(), express.json(), logger        │
│   ├── Static: serves frontend/ folder                   │
│   └── Routes: /api/posts, /api/languages, /api/health   │
│                                                          │
│   routes/posts.js                                       │
│   ├── GET /  → filter + sort + return posts             │
│   ├── GET /stats → aggregate counts                     │
│   ├── GET /filters → dropdown options                   │
│   ├── GET /:id → single post                            │
│   ├── POST /:id/translate → mock translation            │
│   └── GET /export/csv → CSV string                      │
│                                                          │
│   utils/analyzer.js                                     │
│   ├── detectCategory()  → keyword matching              │
│   ├── detectSentiment() → word scoring                  │
│   ├── isSpam()          → rule-based filter             │
│   ├── generateSummary() → first 2 sentences             │
│   └── findSimilarPosts()→ shared keyword clustering     │
│                                                          │
│   utils/translator.js                                   │
│   └── translatePost()   → mock translation (10 langs)   │
│                                                          │
│   data/posts.js                                         │
│   └── MOCK_POSTS array  → 23 sample posts               │
└─────────────────────────────────────────────────────────┘

DATA FLOW:
1. Server starts → enrichPosts() adds category/sentiment/spam/summary to all posts
2. Browser opens → frontend fetches /api/posts (with default filters)
3. User changes filter → frontend rebuilds query → refetches → rerenders cards
4. User clicks Translate → POST request → returns mock translated text
5. User clicks Export CSV → GET /export/csv → browser downloads file
6. User clicks Export PDF → jsPDF library builds PDF in browser → downloads

HOW TO ADD REAL SCRAPING LATER:
Replace MOCK_POSTS in data/posts.js with:
  - Twitter API v2 (search recent tweets)
  - Reddit API (search r/travel, r/passport)
  - News API for articles
Keep all analysis/filter logic the same — only the data source changes.
```

---

##  Translation Languages Supported

English, Hindi, Spanish, French, German, Arabic, Chinese, Portuguese, Japanese, Russian

> **Note:** This project uses mock translations for the demo. To add real translation:
> 1. Get a free Google Cloud Translation API key
> 2. In `utils/translator.js`, replace `translatePost()` with an API call to:
>    `https://translation.googleapis.com/language/translate/v2`

---

##  Deploy to Railway (Free Hosting)

1. Push your code to GitHub
2. Go to [railway.app](https://railway.app) → "New Project"
3. Click "Deploy from GitHub repo"
4. Select your repository
5. Railway auto-detects Node.js and uses `railway.json` config
6. Your live URL will be: `https://your-app-name.up.railway.app`

---

##  Testing with Postman

1. Download [Postman](https://www.postman.com/downloads/)
2. Click "Import" → select `postman-collection.json`
3. Set variable `base_url` = `http://localhost:3000/api`
4. Run any request!

---

##  How to Explain This to HR

**"What does this project do?"**
> "It's a dashboard that monitors social media posts about passports. It collects posts from platforms like Twitter, Reddit, and Facebook, then automatically categorizes them — whether they're about passport renewal, delays, scam alerts, or travel tips. It also detects if a post is positive or negative in tone, filters out spam, and gives a short AI-like summary. Users can filter, search, sort, translate posts to 10 languages, and download the data as CSV or PDF."

**"What technologies did you use?"**
> "The backend is built with Node.js and Express — that's the server that handles all the data. The frontend is plain HTML, CSS, and JavaScript — no heavy frameworks, so it's fast and easy to understand. All the analysis like category detection and sentiment scoring is done using keyword-matching logic I wrote myself."

**"Why mock data instead of real scraping?"**
> "Real social media APIs like Twitter require paid access and approval. The mock data is structured exactly like real API responses, so connecting a real API later only requires changing one file — `data/posts.js`. The entire filter, analysis, and export system works the same way."

**"What was the hardest part?"**
> "Designing the analysis logic — especially the spam filter and similarity clustering. The spam filter uses four rules: repeated characters, known spam phrases, low letter-to-symbol ratio, and zero-engagement short posts. The clustering finds posts that share 2 or more keywords from a predefined list."

---

## 📄 License

MIT — free to use for educational purposes.
