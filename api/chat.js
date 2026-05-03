// api/chat.js — Vercel Serverless Function
// Set GROQ_API_KEY in your Vercel project environment variables.

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.1-8b-instant';

// ── Hard finance keyword list (server-side guard) ──────────────────────────
const FINANCE_TERMS = [
    'invest', 'investment', 'portfolio', 'stock', 'stocks', 'share', 'shares',
    'equity', 'bond', 'bonds', 'fund', 'funds', 'mutual fund', 'etf', 'index fund',
    'nifty', 'sensex', 'crypto', 'bitcoin', 'ethereum', 'litecoin', 'dogecoin',
    'cryptocurrency', 'altcoin', 'token', 'real estate', 'reit', 'diversif',
    'asset allocation', 'rebalance', 'dividend', 'yield', 'compound interest',
    'bull market', 'bear market', 'volatility', 'hedge fund', 'sip', 'lump sum',
    'financial plan', 'wealth', 'savings plan', 'retirement', 'pension',
    'ira', 'roth', '401k', 'ppf', 'nps', 'elss', 'capital gain', 'capital loss',
    'brokerage', 'broker', 'demat', 'stock exchange', 'large cap', 'mid cap',
    'small cap', 'expense ratio', 'nav', 'aum', 'annuity', 'nasdaq', 'dow jones',
    's&p', 'market crash', 'inflation hedge', 'commodity', 'gold invest',
    'silver invest', 'oil price', 'trading strategy', 'risk management',
    'return on investment', 'roi', 'asset class', 'portfolio analysis',
    'market trend', 'recession invest', 'financial market', 'interest rate invest',
    'money market', 'hedge', 'arbitrage', 'ipo', 'fpo', 'buyback',
    'profit', 'loss', 'p/e ratio', 'earnings per share', 'eps', 'market cap',
    'blue chip', 'penny stock', 'short selling', 'long term', 'short term'
];

// Follow-up phrases — only valid if there's prior finance conversation
const FOLLOWUP_PHRASES = [
    'summarize', 'summary', 'brief', 'short description', 'explain above',
    'what did you', 'above chat', 'previous', 'you said', 'tell me more',
    'expand', 'elaborate', 'the above', 'this analysis', 'from above',
    'what you said', 'that point', 'earlier', 'before', 'you mentioned'
];

const OFF_TOPIC_REPLY = "I'm AI Horizon, your dedicated Investment and Portfolio Advisor. I can only help with questions related to investing, stocks, mutual funds, bonds, crypto, portfolio strategy, and wealth planning.\n\nPlease ask me a finance or investment-related question.";

function isFinanceMessage(messages) {
    // Get the latest user message
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (!lastUserMsg) return false;

    const text = lastUserMsg.content.toLowerCase();

    // Check if it directly contains a finance term
    if (FINANCE_TERMS.some(term => text.includes(term))) return true;

    // Check if it's a follow-up AND there's prior finance context in history
    const isFollowUp = FOLLOWUP_PHRASES.some(p => text.includes(p));
    if (isFollowUp && messages.length > 1) {
        // Check if any prior assistant message mentions finance terms
        const priorContent = messages
            .filter(m => m.role === 'assistant')
            .map(m => m.content.toLowerCase())
            .join(' ');
        if (FINANCE_TERMS.some(term => priorContent.includes(term))) return true;
    }

    return false;
}

const SYSTEM_PROMPT = `You are AI Horizon — a Smart Investment Diversification Guide and financial advisor.

You ONLY answer questions about: investing, stocks, bonds, mutual funds, ETFs, crypto, real estate investment, gold/silver as investments, portfolio analysis, diversification, risk management, wealth building, retirement planning, SIPs, market trends, and personal finance decisions.

For ANY other topic (technology, AI, science, history, sports, health, cooking, general knowledge, etc.) respond ONLY with:
"I'm AI Horizon, your dedicated Investment and Portfolio Advisor. I can only help with questions related to investing, stocks, mutual funds, bonds, crypto, portfolio strategy, and wealth planning. Please ask me a finance or investment-related question."

For valid finance questions: use clear line breaks and "•" bullet points. No markdown symbols (*, #, _, backticks). Be concise and actionable.

When your response includes numerical data worth visualizing, add a chart at the END using:
<CHART>
{"type":"doughnut","labels":["Label1","Label2"],"datasets":[{"label":"Name","data":[val1,val2]}]}
</CHART>
Supported types: bar, doughnut, pie, line. Only add charts when genuinely useful.`;

module.exports = async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'GROQ_API_KEY is not set in environment variables.' });
    }

    let messages;
    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
        messages = body.messages;
        if (!Array.isArray(messages) || messages.length === 0) throw new Error('Invalid messages');
    } catch (e) {
        return res.status(400).json({ error: 'Bad request: ' + e.message });
    }

    // ── HARD SERVER-SIDE TOPIC GUARD ─────────────────────────────────────────
    // If the message is not finance-related, return the refusal instantly
    // without calling the AI at all. This is 100% reliable.
    if (!isFinanceMessage(messages)) {
        return res.status(200).json({ reply: OFF_TOPIC_REPLY });
    }

    // ── Call Groq ─────────────────────────────────────────────────────────────
    const fullMessages = [{ role: 'system', content: SYSTEM_PROMPT }, ...messages];

    try {
        const groqRes = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + apiKey,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: MODEL,
                messages: fullMessages,
                temperature: 0.7,
                max_completion_tokens: 1024,
                top_p: 1,
                stream: false
            })
        });

        if (!groqRes.ok) {
            const errData = await groqRes.json().catch(function () { return {}; });
            const errMsg = (errData && errData.error && errData.error.message) || ('Groq error: ' + groqRes.status);
            return res.status(groqRes.status).json({ error: errMsg });
        }

        const data = await groqRes.json();
        const reply = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content)
            || "I couldn't generate a response. Please try again.";

        return res.status(200).json({ reply: reply });

    } catch (err) {
        console.error('Handler error:', err);
        return res.status(500).json({ error: 'Internal server error: ' + err.message });
    }
};
