// --- CONFIGURATION ---
const API_BASE_URL = 'http://127.0.0.1:8000/api'; // Base URL for your backend API
const REFRESH_INTERVAL = 10000; // Time in milliseconds to refresh data (e.g., 10 seconds)

// --- GLOBAL STATE ---
let charts = {}; // Object to hold all chart instances
let allAlerts = []; // To store a local copy of all alerts for filtering

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initializeDashboard();
    setupEventListeners();
    setInterval(fetchAllData, REFRESH_INTERVAL); // Set up auto-refresh
});

/**
 * Main function to initialize the dashboard on page load.
 */
async function initializeDashboard() {
    initCharts();
    await fetchAllData();
}

/**
 * Sets up all necessary event listeners for user interaction.
 */
function setupEventListeners() {
    document.getElementById('riskFilter').addEventListener('change', handleFilterChange);
    document.querySelector('.refresh-btn').addEventListener('click', handleRefreshClick);
    document.getElementById('expandModelHealth').addEventListener('click', toggleModelHealth);
    document.getElementById('timeRange').addEventListener('change', handleTimeRangeChange);
}


// --- DATA FETCHING ---

/**
 * Fetches all data from the backend and updates the UI.
 */
async function fetchAllData() {
    try {
        const [stats, modelHealth, alerts, chartData] = await Promise.all([
            fetch(`${API_BASE_URL}/stats`).then(res => res.json()),
            fetch(`${API_BASE_URL}/model-health`).then(res => res.json()),
            fetch(`${API_BASE_URL}/alerts`).then(res => res.json()),
            fetch(`${API_BASE_URL}/charts`).then(res => res.json()),
        ]);

        updateStats(stats);
        updateModelHealth(modelHealth);
        updateAlerts(alerts);
        updateAllCharts(chartData);

    } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
        showNotification("Error: Could not connect to backend.", 'error');
    }
}

// --- UI UPDATE FUNCTIONS ---

/**
 * Updates the four main statistics cards with animation.
 * @param {object} statsData - Data from the /api/stats endpoint.
 */
function updateStats(statsData) {
    animateCounter('messages-analyzed', statsData.messagesAnalyzed);
    animateCounter('sellers-detected', statsData.sellersDetected);
    animateCounter('accounts-blocked', statsData.accountsBlocked);
    animateCounter('realtime-accuracy', statsData.realtimeAccuracy, true);
}

/**
 * Updates the Model Health card with the latest metrics.
 * @param {object} healthData - Data from the /api/model-health endpoint.
 */
function updateModelHealth(healthData) {
    document.getElementById('model-precision').textContent = healthData.precision.toFixed(2);
    document.getElementById('model-recall').textContent = healthData.recall.toFixed(2);
    document.getElementById('model-f1').textContent = healthData.f1Score.toFixed(2);

    document.getElementById('model-precision-bar').style.width = `${healthData.precision * 100}%`;
    document.getElementById('model-recall-bar').style.width = `${healthData.recall * 100}%`;
    document.getElementById('model-f1-bar').style.width = `${healthData.f1Score * 100}%`;

    document.getElementById('model-retrain').textContent = healthData.lastRetrain;
    document.getElementById('model-version').textContent = `v${healthData.version}`;

    const statusEl = document.getElementById('model-status');
    statusEl.textContent = healthData.status;
    statusEl.className = `status-badge ${healthData.status.toLowerCase()}`;
}

/**
 * Updates the alerts list based on new data from the backend.
 * @param {Array} newAlerts - Array of alert objects from /api/alerts.
 */
function updateAlerts(newAlerts) {
    allAlerts = newAlerts;
    const filterValue = document.getElementById('riskFilter').value;
    renderAlerts(filterValue);
}

/**
 * Renders alerts in the DOM based on the current filter.
 * @param {string} filter - The risk level to filter by ('all', 'high', 'medium', 'low').
 */
function renderAlerts(filter = 'all') {
    const alertsContainer = document.querySelector('.alerts-container');
    alertsContainer.innerHTML = ''; // Clear existing alerts

    const filteredAlerts = filter === 'all'
        ? allAlerts
        : allAlerts.filter(alert => alert.risk.toLowerCase() === filter);

    if (filteredAlerts.length === 0) {
        alertsContainer.innerHTML = `
            <div class="no-alerts">
                <i class="fas fa-check-circle"></i>
                <p>No ${filter !== 'all' ? filter : ''} alerts found</p>
            </div>`;
        return;
    }

    filteredAlerts.forEach(alert => {
        const alertElement = createAlertElement(alert);
        alertsContainer.appendChild(alertElement);
    });
}

/**
 * Creates the HTML element for a single alert card.
 * @param {object} alert - An alert object.
 * @returns {HTMLElement} The created alert card element.
 */
function createAlertElement(alert) {
    const alertElement = document.createElement('div');
    // Added a class for high risk to match the 'critical' style
    const riskClass = alert.risk.toLowerCase() === 'high' ? 'critical' : alert.risk.toLowerCase();
    alertElement.className = `alert-card ${riskClass}`;

    alertElement.innerHTML = `
        <div class="alert-header">
            <div>
                <div class="alert-id">${alert.id}</div>
                <div class="alert-platform">
                    <i class="fab fa-${alert.platform.toLowerCase()}"></i>
                    ${alert.platform}
                </div>
            </div>
            <div class="alert-time">${new Date(alert.timestamp).toLocaleString()}</div>
        </div>
        <div class="alert-content">
            <div class="alert-username">${alert.username}</div>
            <div class="alert-details">
                ${alert.details.map(detail => `
                    <div class="detail-item">
                        <i class="fas fa-circle"></i>
                        <span>${detail}</span>
                    </div>`).join('')}
            </div>
            <div>
                <strong>Risk:</strong> 
                <span class="alert-risk risk-${alert.risk.toLowerCase()}">${alert.risk}</span>
            </div>
        </div>
        <div class="alert-actions">
            <button class="action-btn investigate"><i class="fas fa-search"></i> Investigate</button>
            <button class="action-btn dismiss"><i class="fas fa-times"></i> Dismiss</button>
        </div>`;

    return alertElement;
}

// --- EVENT HANDLERS ---

function handleFilterChange() {
    const filterValue = document.getElementById('riskFilter').value;
    renderAlerts(filterValue);
}

async function handleRefreshClick() {
    const refreshBtn = document.querySelector('.refresh-btn');
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing';
    await fetchAllData();
    setTimeout(() => {
        refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
        showNotification('Dashboard refreshed successfully');
    }, 500);
}

function toggleModelHealth() {
    const modelHealthCard = document.querySelector('.model-health-card');
    modelHealthCard.classList.toggle('expanded'); // You'll need to add a .expanded style if you want this to do more
    const expandBtn = document.getElementById('expandModelHealth');
    expandBtn.textContent = modelHealthCard.classList.contains('expanded') ? 'Click to collapse' : 'Click to expand';
}

async function handleTimeRangeChange() {
    // In a real app, you'd re-fetch chart data with the new time range
    // For this demo, we'll just re-fetch the same data
    try {
        const chartData = await fetch(`${API_BASE_URL}/charts`).then(res => res.json());
        updateAllCharts(chartData);
        const timeRange = document.getElementById('timeRange').value;
        showNotification(`Charts updated for time range: ${timeRange}`);
    } catch (error) {
        console.error("Failed to fetch chart data:", error);
        showNotification("Error: Could not update charts.", 'error');
    }
}


// --- CHARTING ---

/**
 * Initializes all charts with default options and no data.
 */
function initCharts() {
    const commonOptions = {
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: '#f1f1f1' } } },
        scales: {
            x: { ticks: { color: 'rgba(255, 255, 255, 0.7)' }, grid: { color: 'rgba(255, 255, 255, 0.1)' } },
            y: { ticks: { color: 'rgba(255, 255, 255, 0.7)' }, grid: { color: 'rgba(255, 255, 255, 0.1)' } }
        }
    };

    charts.pattern = new Chart(document.getElementById('patternChart').getContext('2d'), {
        type: 'radar',
        data: { labels: [], datasets: [] },
        options: { ...commonOptions, scales: { r: { angleLines: { color: 'rgba(255, 255, 255, 0.1)' }, grid: { color: 'rgba(255, 255, 255, 0.1)' }, pointLabels: { color: '#f1f1f1', font: { size: 11 } }, ticks: { backdropColor: 'transparent', color: 'rgba(255, 255, 255, 0.5)' } } } }
    });

    charts.timeline = new Chart(document.getElementById('timelineChart').getContext('2d'), {
        type: 'line',
        data: { labels: [], datasets: [] },
        options: commonOptions
    });

    charts.geo = new Chart(document.getElementById('geoChart').getContext('2d'), {
        type: 'bar',
        data: { labels: [], datasets: [] },
        options: {...commonOptions, plugins: { legend: { display: false } } }
    });

    charts.term = new Chart(document.getElementById('termChart').getContext('2d'), {
        type: 'doughnut',
        data: { labels: [], datasets: [] },
        options: { ...commonOptions, cutout: '60%', plugins: { legend: { position: 'right', labels: { padding: 15 } } } }
    });
}

/**
 * Updates all charts with new data from the backend.
 * @param {object} chartData - Data from the /api/charts endpoint.
 */
function updateAllCharts(chartData) {
    updateChart(charts.pattern, chartData.patterns);
    updateChart(charts.timeline, chartData.timeline);
    updateChart(charts.geo, chartData.geo);
    updateChart(charts.term, chartData.terms);
}

/**
 * Helper to update a single chart instance.
 * @param {Chart} chartInstance - The Chart.js instance.
 * @param {object} data - The new data object for the chart.
 */
function updateChart(chartInstance, data) {
    chartInstance.data.labels = data.labels;
    chartInstance.data.datasets = data.datasets;
    chartInstance.update();
}


// --- UTILITY FUNCTIONS ---

/**
 * Animates a numerical counter from its current value to a target value.
 * @param {string} id - The ID of the element to update.
 * @param {number} finalValue - The target value.
 * @param {boolean} isPercentage - Whether to append a '%' sign.
 */
function animateCounter(id, finalValue, isPercentage = false) {
    const element = document.getElementById(id);
    if (!element) return;

    const duration = 1500;
    const startTime = performance.now();
    const startValue = parseFloat(element.textContent.replace(/,/g, '')) || 0;

    function update(currentTime) {
        const elapsedTime = currentTime - startTime;
        const progress = Math.min(elapsedTime / duration, 1);
        const currentValue = startValue + (finalValue - startValue) * progress;

        if (isPercentage) {
            element.textContent = currentValue.toFixed(1) + '%';
        } else {
            element.textContent = Math.floor(currentValue).toLocaleString();
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
             if (isPercentage) {
                element.textContent = finalValue.toFixed(1) + '%';
            } else {
                element.textContent = finalValue.toLocaleString();
            }
        }
    }
    requestAnimationFrame(update);
}

/**
 * Displays a temporary notification on the screen.
 * @param {string} message - The message to display.
 * @param {string} type - 'info' or 'error'.
 */
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `<i class="fas fa-info-circle"></i> <span>${message}</span>`;

    // Add custom styles if not already present
    if (!document.getElementById('notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            .notification { position: fixed; top: 20px; right: -300px; background-color: var(--card-bg); border-left: 4px solid var(--accent-green); border-radius: 6px; padding: 12px 15px; display: flex; align-items: center; gap: 10px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3); transition: right 0.5s ease-in-out; z-index: 1000; }
            .notification.show { right: 20px; }
            .notification.error { border-left-color: var(--critical); }
            .no-alerts { text-align: center; padding: 40px 20px; color: var(--text-secondary); }
            .no-alerts i { font-size: 40px; margin-bottom: 15px; color: var(--accent-green); }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    setTimeout(() => notification.classList.add('show'), 10);
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 500);
    }, 4000);
}

