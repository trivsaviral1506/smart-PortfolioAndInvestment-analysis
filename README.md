AI Horizon — Smart Investment Diversification Guide
====================================================

This is our final project for INT428 (AI Essentials). We built a web-based chatbot that helps users understand investment diversification, compare assets, and get portfolio analysis — all powered by the Groq API running Llama 3.1.

The idea was simple: most investment tools out there are either too complex or locked behind paywalls. We wanted something where a college student could just open it up and ask "where should I put my first 10,000?" and actually get a useful answer back with charts and everything.


What it does
------------

- You can chat with the AI about any investment topic — stocks, mutual funds, crypto, bonds, gold, real estate, you name it.
- There's a Portfolio Analyzer where you punch in your current allocations across asset classes, and it gives you a breakdown with a chart.
- You can compare two assets side by side (like Bitcoin vs Gold) and it explains the pros and cons of each.
- Quick prompt buttons are there so you don't have to type out common questions every time.
- A Summarize button condenses the whole conversation into bullet points — handy before you close the tab.
- Dark mode and light mode toggle, because why not.
- Charts show up automatically using Chart.js whenever the AI response has numerical data worth visualizing.


How we built it
---------------

The frontend is plain HTML, CSS, and JavaScript — no frameworks. We didn't need React or anything heavy for this. It's a single-page app and vanilla JS handles everything just fine.

For the AI part, we're using Groq's API with the llama-3.1-8b-instant model. The API key stays on the server side through a Vercel serverless function, so it's never exposed in the browser. The frontend just hits /api/chat and the serverless function forwards the request to Groq with the key attached.

Styling is all custom CSS with CSS variables for theming. We went for a dark, techy look with neon accents — kind of inspired by trading terminal aesthetics.


Getting it running locally
--------------------------

You'll need Node.js installed and the Vercel CLI. Here's what to do:

1. Clone the repo
   git clone https://github.com/your-username/ai-horizon.git
   cd ai-horizon

2. Install the Vercel CLI if you don't already have it
   npm i -g vercel

3. Create your environment file
   Copy .env.example to .env.local
   Open .env.local and paste your Groq API key in there like this:
   GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxx
   You can grab a free key from https://console.groq.com

4. Start the dev server
   vercel dev
   It'll start on localhost:3000. The serverless function runs locally too, so the whole thing works end-to-end.


Deploying to Vercel
-------------------

We already set this up so deployment is pretty straightforward:

1. Push everything to a GitHub repo.
2. Go to vercel.com, sign in, and click Add New then Project.
3. Pick your repo from the list.
4. Before deploying, expand the Environment Variables section and add:
   Name: GROQ_API_KEY
   Value: your actual API key
5. Hit Deploy. That's it. Vercel figures out the rest from vercel.json.

The static files (HTML, CSS, JS) get served as-is, and api/chat.js becomes a serverless endpoint automatically.


File structure
--------------

ai-horizon/
  index.html          — main page, layout, modals, chat container
  style.css           — all the styling, themes, animations, responsive stuff
  script.js           — theme toggle, modals, toast messages, chart rendering
  chat.js             — chat logic, API calls, message formatting
  api/
    chat.js           — serverless function that talks to Groq, keeps API key safe
  vercel.json         — tells Vercel how to route and build
  .env.example        — template for environment variables
  README.md


Some things worth knowing
-------------------------

- The chatbot is scoped to finance and investment topics only. If you ask it something unrelated, it'll politely redirect you. We did this on purpose so it stays on-topic for the project.
- Charts only show up when the AI response actually has structured data. Not every answer will have one.
- The Groq free tier has rate limits. If you're getting errors from sending too many messages quickly, just wait a few seconds.
- This is an academic project. The advice the AI gives is for learning purposes, not real financial decisions.


Team
----

Tejash Rai       — Frontend and UI Design
Kapil Gupta      — API Integration and Backend
Devansh Sharma   — Chat Logic and Testing

Course: INT428 — AI Essentials


Note: This project uses the Groq API. Your API key is never hardcoded anywhere in the source code. It's read from environment variables at runtime. Check .env.example for setup details.
