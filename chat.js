// ──────────────────────────────────────────────
// CHAT CORE
// ──────────────────────────────────────────────
const messagesEl = document.getElementById('messages');
let chatHistory = [];
let chartCount = 0;

// Hard finance-specific terms — any match on its own is enough
const FINANCE_KEYWORDS = [
    'invest', 'investment', 'portfolio', 'stock', 'stocks', 'share', 'shares', 'equity',
    'bond', 'bonds', 'fund', 'funds', 'mutual fund', 'etf', 'index fund', 'nifty', 'sensex',
    'crypto', 'bitcoin', 'ethereum', 'litecoin', 'dogecoin', 'cryptocurrency', 'token', 'altcoin',
    'real estate', 'reit', 'property invest', 'diversif', 'asset allocation', 'rebalance',
    'dividend', 'yield', 'compound interest', 'compound return', 'bull market', 'bear market',
    'volatility', 'hedge', 'sip', 'lump sum', 'financial plan', 'wealth', 'savings plan',
    'retirement', 'pension', 'ira', 'roth', '401k', 'ppf', 'nps', 'elss',
    'capital gain', 'capital loss', 'brokerage', 'broker', 'demat', 'stock exchange',
    'large cap', 'mid cap', 'small cap', 'expense ratio', 'nav', 'aum', 'annuity',
    'nasdaq', 'dow jones', 's&p', 'sensex', 'nifty', 'market crash', 'market trend',
    'inflation hedge', 'liquidity', 'commodity', 'silver invest', 'gold invest',
    'oil price', 'trading strategy', 'risk management', 'return on investment', 'roi'
];

// Generic words that only count if a finance keyword is also present
const CONTEXT_KEYWORDS = [
    'compare', 'vs', 'versus', 'difference', 'better', 'should i', 'how to',
    'what is', 'guide', 'beginner', 'start', 'recession', 'crash', 'trend',
    'opportunity', 'risk', 'return', 'market', 'money', 'profit', 'loss',
    'savings', 'save', 'finance', 'financial', 'insurance', 'tax', 'trade',
    'trading', 'growth', 'value', 'interest', 'exchange', 'sector', 'gold',
    'silver', 'oil'
];

function isFinanceRelated(msg) {
    const lower = msg.toLowerCase();

    // Pass immediately if a hard finance keyword is found
    if (FINANCE_KEYWORDS.some(k => lower.includes(k))) return true;

    // Context keywords only pass if the chat history has finance context
    // OR if the message itself contains at least 2 context keywords together
    const contextMatches = CONTEXT_KEYWORDS.filter(k => lower.includes(k));
    if (contextMatches.length >= 2) return true;

    // Allow follow-up summarization or reference questions if chat history has finance content
    const followUpPhrases = ['summarize', 'summary', 'brief', 'short', 'explain above',
        'what did', 'above chat', 'previous', 'you said', 'tell me more',
        'expand', 'elaborate', 'above', 'that investment', 'that stock',
        'the above', 'this analysis', 'from above', 'short description'];
    const hasFollowUp = followUpPhrases.some(p => lower.includes(p));
    if (hasFollowUp && chatHistory.length >= 2) return true;

    return false;
}

function removeWelcome() {
    const ws = document.getElementById('welcomeScreen');
    if (ws) ws.remove();
}

function escHtml(t) {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function addUserMsg(text) {
    removeWelcome();
    const row = document.createElement('div');
    row.className = 'msg-row user';
    row.innerHTML = `
    <div class="msg-avatar user"><i class="fas fa-user"></i></div>
    <div class="msg-bubble user">${escHtml(text)}</div>
  `;
    messagesEl.appendChild(row);
    scrollBottom();
}

let typingRow = null;
function showTyping() {
    removeWelcome();
    typingRow = document.createElement('div');
    typingRow.className = 'msg-row';
    typingRow.innerHTML = `
    <div class="msg-avatar bot"><i class="fas fa-robot"></i></div>
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
    messagesEl.appendChild(typingRow);
    scrollBottom();
}

function removeTyping() {
    if (typingRow) { typingRow.remove(); typingRow = null; }
}

function addBotMsg(html, chartData) {
    removeTyping();
    removeWelcome();
    const row = document.createElement('div');
    row.className = 'msg-row';

    let chartHtml = '';
    if (chartData) {
        chartCount++;
        const cid = 'chart_' + chartCount;
        chartHtml = `
      <div class="chart-block">
        <div class="chart-label"><i class="fas fa-chart-line"></i> AI-Generated Visualization</div>
        <canvas id="${cid}"></canvas>
      </div>
    `;
        setTimeout(() => renderChart(cid, chartData), 100);
    }

    row.innerHTML = `
    <div class="msg-avatar bot"><i class="fas fa-robot"></i></div>
    <div class="msg-bubble bot">${html}${chartHtml}</div>
  `;
    messagesEl.appendChild(row);
    scrollBottom();
}

function scrollBottom() {
    setTimeout(() => messagesEl.scrollTop = messagesEl.scrollHeight, 50);
}

// ──────────────────────────────────────────────
// API CALL → /api/chat (Groq backend)
// ──────────────────────────────────────────────
async function callAI(userMsg) {
    chatHistory.push({ role: 'user', content: userMsg });

    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatHistory.slice(-12) })
    });

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || `Server error ${response.status}`);
    }

    const data = await response.json();
    const fullText = data.reply || "Sorry, I couldn't process that.";

    // Extract optional chart data
    let chartData = null;
    let displayText = fullText;
    const chartMatch = fullText.match(/<CHART>([\s\S]*?)<\/CHART>/);
    if (chartMatch) {
        try {
            chartData = JSON.parse(chartMatch[1].trim());
            displayText = fullText.replace(/<CHART>[\s\S]*?<\/CHART>/, '').trim();
        } catch (e) { /* ignore parse errors */ }
    }

    // Clean and format text
    displayText = displayText
        .replace(/[*_`#~]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/\n\n/g, '<br><br>')
        .replace(/\n/g, '<br>');

    chatHistory.push({ role: 'assistant', content: fullText });
    return { text: displayText, chartData };
}

// ──────────────────────────────────────────────
// SEND MESSAGE
// ──────────────────────────────────────────────
const msgInput = document.getElementById('msgInput');

msgInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

async function sendMessage(overrideMsg) {
    const msg = overrideMsg || msgInput.value.trim();
    if (!msg) return;

    if (!isFinanceRelated(msg)) {
        addUserMsg(msg);
        msgInput.value = '';
        setTimeout(() => {
            addBotMsg(
                "I'm AI Horizon, your dedicated Investment & Portfolio Advisor. I specialize in stocks, mutual funds, bonds, crypto, portfolio strategy, and wealth planning.<br><br>" +
                "Try asking:<br>• How should I diversify my portfolio?<br>• What is the difference between ETFs and mutual funds?<br>• How much should I invest in crypto?",
                null
            );
        }, 400);
        return;
    }

    addUserMsg(msg);
    msgInput.value = '';
    showTyping();

    try {
        const { text, chartData } = await callAI(msg);
        addBotMsg(text, chartData);
    } catch (err) {
        console.error(err);
        addBotMsg("Sorry, I'm having trouble connecting to the AI. Please check your connection and try again.", null);
    }
}

function quickAsk(q) {
    msgInput.value = q;
    sendMessage();
}

// ──────────────────────────────────────────────
// ACTION BUTTONS
// ──────────────────────────────────────────────
function clearChat() {
    messagesEl.innerHTML = `
    <div class="welcome-screen" id="welcomeScreen">
      <div class="welcome-orb">🤖</div>
      <div class="welcome-title">AI HORIZON</div>
      <p class="welcome-sub">Your intelligent investment advisor. Ask anything about stocks, mutual funds, crypto, portfolio strategy, risk management — and get live AI analysis with auto-generated charts.</p>
    </div>
  `;
    chatHistory = [];
    showToast('Chat cleared');
}

async function summarizeChat() {
    if (chatHistory.length < 2) {
        showToast('Start a conversation first!');
        return;
    }
    const summaryPrompt = 'Please give me a concise bullet-point summary of the key investment advice discussed in our conversation so far, including any specific recommendations and action items.';
    showTyping();
    try {
        const { text, chartData } = await callAI(summaryPrompt);
        addBotMsg('<strong>📋 Conversation Summary</strong><br><br>' + text, chartData);
    } catch (e) {
        removeTyping();
        showToast('Could not summarize. Try again.');
    }
}

// ── Portfolio ──
function submitPortfolio() {
    const stocks = parseFloat(document.getElementById('pStocks').value) || 0;
    const bonds = parseFloat(document.getElementById('pBonds').value) || 0;
    const crypto = parseFloat(document.getElementById('pCrypto').value) || 0;
    const realEstate = parseFloat(document.getElementById('pRealEstate').value) || 0;
    const gold = parseFloat(document.getElementById('pGold').value) || 0;
    const cash = parseFloat(document.getElementById('pCash').value) || 0;
    const total = stocks + bonds + crypto + realEstate + gold + cash;

    if (total === 0) { showToast('Please enter at least one value'); return; }

    closeModal('portfolioModal');

    const prompt = `Analyze my portfolio: Stocks $${stocks.toLocaleString()}, Bonds $${bonds.toLocaleString()}, Crypto $${crypto.toLocaleString()}, Real Estate $${realEstate.toLocaleString()}, Gold $${gold.toLocaleString()}, Cash $${cash.toLocaleString()}. Total: $${total.toLocaleString()}. Give detailed analysis, risk assessment, and specific diversification recommendations.`;

    msgInput.value = '';
    addUserMsg(`📊 Portfolio Analysis Request — Total: $${total.toLocaleString()}`);
    showTyping();

    callAI(prompt).then(({ text, chartData }) => {
        const portfolioChart = {
            type: 'doughnut',
            labels: ['Stocks', 'Bonds', 'Crypto', 'Real Estate', 'Gold', 'Cash'].filter((_, i) => [stocks, bonds, crypto, realEstate, gold, cash][i] > 0),
            datasets: [{
                label: 'Portfolio ($)',
                data: [stocks, bonds, crypto, realEstate, gold, cash].filter(v => v > 0)
            }]
        };
        addBotMsg(text, chartData || portfolioChart);
    }).catch(() => {
        removeTyping();
        showToast('AI connection error. Try again.');
    });
}

// ── Compare Assets ──
function compareAssets() {
    const a1 = document.getElementById('c1name').value.trim() || 'Asset 1';
    const a2 = document.getElementById('c2name').value.trim() || 'Asset 2';
    closeModal('compareModal');
    quickAsk(`Compare ${a1} vs ${a2} as investment options. Include historical performance data, risk levels, returns, and which is better for different investor profiles.`);
}