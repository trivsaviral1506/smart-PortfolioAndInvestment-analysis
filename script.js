// ──────────────────────────────────────────────
// THEME TOGGLE
// ──────────────────────────────────────────────
const themeBtn = document.getElementById('themeBtn');
const htmlEl = document.documentElement;

function getTheme() {
    return htmlEl.getAttribute('data-theme') || 'dark';
}

function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeBtn.innerHTML = theme === 'dark'
        ? '<i class="fas fa-moon"></i>'
        : '<i class="fas fa-sun"></i>';
    localStorage.setItem('ai-horizon-theme', theme);
}

themeBtn.addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
});

// Restore saved theme on load
(function () {
    const saved = localStorage.getItem('ai-horizon-theme');
    if (saved) applyTheme(saved);
})();

// ──────────────────────────────────────────────
// MODAL HELPERS
// ──────────────────────────────────────────────
function openModal(id) {
    const el = document.getElementById(id);
    if (el) {
        el.classList.add('open');
        // Focus first input inside modal
        const firstInput = el.querySelector('input');
        if (firstInput) setTimeout(() => firstInput.focus(), 150);
    }
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
}

// Close modal when clicking backdrop
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
        if (e.target === this) {
            this.classList.remove('open');
        }
    });
});

// Close modal with Escape key
document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    }
});

// ──────────────────────────────────────────────
// TOAST NOTIFICATIONS
// ──────────────────────────────────────────────
let toastTimer = null;

function showToast(msg, duration = 3000) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

// ──────────────────────────────────────────────
// CHART RENDERING (Chart.js)
// ──────────────────────────────────────────────
const chartInstances = {};

const CHART_COLORS = [
    '#00d4ff', '#00ff87', '#bf5fff', '#ffd700',
    '#ff2d78', '#ff8c00', '#4fc3f7', '#81c784'
];

function renderChart(canvasId, chartData) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    // Destroy previous instance if any
    if (chartInstances[canvasId]) {
        chartInstances[canvasId].destroy();
        delete chartInstances[canvasId];
    }

    const isDark = getTheme() === 'dark';
    const textColor = isDark ? '#7a9bbf' : '#3a5a7a';
    const gridColor = isDark ? 'rgba(0,212,255,0.08)' : 'rgba(0,100,200,0.08)';

    const type = (chartData.type || 'bar').toLowerCase();

    // Assign colors to datasets
    const datasets = (chartData.datasets || []).map((ds, i) => {
        const baseColors = (chartData.labels || []).map((_, j) =>
            CHART_COLORS[(i + j) % CHART_COLORS.length]
        );
        if (type === 'doughnut' || type === 'pie') {
            return {
                ...ds,
                backgroundColor: baseColors.map(c => c + 'cc'),
                borderColor: baseColors,
                borderWidth: 2,
                hoverOffset: 8
            };
        }
        return {
            ...ds,
            backgroundColor: baseColors.map(c => c + '55'),
            borderColor: baseColors,
            borderWidth: 2,
            borderRadius: 6,
            pointBackgroundColor: baseColors,
            tension: 0.4
        };
    });

    const config = {
        type: type,
        data: {
            labels: chartData.labels || [],
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            animation: { duration: 800, easing: 'easeOutQuart' },
            plugins: {
                legend: {
                    labels: {
                        color: textColor,
                        font: { family: "'Space Grotesk', sans-serif", size: 11 },
                        padding: 14,
                        boxWidth: 12,
                        boxHeight: 12
                    }
                },
                tooltip: {
                    backgroundColor: isDark ? '#0d1421' : '#ffffff',
                    titleColor: isDark ? '#e8f4ff' : '#0a1a2e',
                    bodyColor: textColor,
                    borderColor: '#00d4ff',
                    borderWidth: 1,
                    padding: 10,
                    callbacks: {
                        label: function (ctx) {
                            const val = ctx.parsed.y ?? ctx.parsed ?? ctx.raw;
                            if (typeof val === 'number') {
                                return ` ${ctx.dataset.label || ctx.label}: ${val.toLocaleString()}`;
                            }
                            return ` ${ctx.label}: ${val}`;
                        }
                    }
                }
            },
            scales: (type === 'doughnut' || type === 'pie') ? {} : {
                x: {
                    ticks: { color: textColor, font: { size: 11 } },
                    grid: { color: gridColor }
                },
                y: {
                    ticks: { color: textColor, font: { size: 11 } },
                    grid: { color: gridColor },
                    beginAtZero: true
                }
            }
        }
    };

    try {
        chartInstances[canvasId] = new Chart(canvas, config);
    } catch (err) {
        console.warn('Chart render failed:', err);
    }
}
