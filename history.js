// ========================================
// HISTORY VIEWER
// ========================================

let allHistory = [];
let filteredHistory = [];

document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    initializeFilters();
    displayHistory();
    calculateStats();
});

// ========================================
// LOAD HISTORY
// ========================================
function loadHistory() {
    const stored = localStorage.getItem('evaluation_history');
    allHistory = stored ? JSON.parse(stored) : [];
    filteredHistory = [...allHistory];
    console.info(`📋 Loaded ${allHistory.length} evaluation(s) from history`);
}

// ========================================
// DISPLAY HISTORY
// ========================================
function displayHistory() {
    const historyList = document.getElementById('history-list');
    const emptyState = document.getElementById('empty-state');
    const showingCount = document.getElementById('showing-count');

    if (filteredHistory.length === 0) {
        historyList.style.display = 'none';
        emptyState.style.display = 'block';
        showingCount.textContent = 'No evaluations match your filters';
        return;
    }

    historyList.style.display = 'block';
    emptyState.style.display = 'none';
    showingCount.textContent = `Showing ${filteredHistory.length} evaluation(s)`;

    historyList.innerHTML = filteredHistory.map(item => createHistoryCard(item)).join('');
}

function createHistoryCard(item) {
    const date = new Date(item.timestamp);
    const timeAgo = getTimeAgo(date);

    return `
        <div class="history-item" style="background: var(--color-bg-tertiary); padding: var(--spacing-lg); border-radius: var(--radius-lg); margin-bottom: var(--spacing-md); border: 1px solid var(--color-border); transition: all var(--transition-base);" onmouseover="this.style.borderColor='var(--color-primary)'" onmouseout="this.style.borderColor='var(--color-border)'">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--spacing-md);">
                <div style="flex: 1;">
                    <div style="display: flex; align-items: center; gap: var(--spacing-sm); margin-bottom: var(--spacing-xs);">
                        <span class="result-badge ${item.overall.toLocaleLowerCase()}" style="display: inline-block; padding: 0.25rem 0.75rem; border-radius: var(--radius-md); font-weight: 700; font-size: 0.75rem;">
                            ${item.overall}
                        </span>
                        <span style="color: var(--color-text-primary); font-weight: 600;">${item.scenario_name}</span>
                    </div>
                    <div style="font-size: 0.75rem; color: var(--color-text-muted); font-family: var(--font-mono);">
                        ${date.toLocaleString()} • ${timeAgo}
                    </div>
                </div>
                <button onclick="viewDetails('${item.id}')" class="btn-secondary" style="font-size: 0.875rem; padding: 0.5rem 1rem;">View Details</button>
            </div>
            
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: var(--spacing-sm); margin-bottom: var(--spacing-md);">
                <div class="mini-metric">
                    <div style="font-size: 0.7rem; color: var(--color-text-muted); text-transform: uppercase;">Intent</div>
                    <div class="metric-value ${item.intent.toLowerCase()}" style="font-size: 0.875rem;">${item.intent}</div>
                </div>
                <div class="mini-metric">
                    <div style="font-size: 0.7rem; color: var(--color-text-muted); text-transform: uppercase;">Policy</div>
                    <div class="metric-value ${item.policy.toLowerCase()}" style="font-size: 0.875rem;">${item.policy}</div>
                </div>
                <div class="mini-metric">
                    <div style="font-size: 0.7rem; color: var(--color-text-muted); text-transform: uppercase;">Tone</div>
                    <div class="metric-value ${item.tone.toLowerCase().replace('_', '-')}" style="font-size: 0.875rem;">${item.tone.replace('_', ' ')}</div>
                </div>
                <div class="mini-metric">
                    <div style="font-size: 0.7rem; color: var(--color-text-muted); text-transform: uppercase;">Agent</div>
                    <div style="font-size: 0.875rem; color: var(--color-text-primary);">${item.agent_name}</div>
                </div>
            </div>
            
            <div style="background: var(--color-bg-secondary); padding: var(--spacing-md); border-radius: var(--radius-sm); border-left: 3px solid var(--color-primary);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--color-text-secondary); margin-bottom: var(--spacing-xs); text-transform: uppercase;">Reasoning</div>
                <div style="font-size: 0.875rem; color: var(--color-text-primary); line-height: 1.6;">${truncateText(item.reasoning, 200)}</div>
            </div>
        </div>
    `;
}

function viewDetails(id) {
    const item = allHistory.find(h => h.id === id);
    if (!item) return;

    // Create modal or navigate to detailed view
    alert(`Full details:\n\nScenario: ${item.scenario_name}\nResult: ${item.overall}\n\nReasoning: ${item.reasoning}\n\nAgent Response:\n${item.raw_response}`);
}

// ========================================
// FILTERS
// ========================================
function initializeFilters() {
    // Populate scenario filter
    const scenarioFilter = document.getElementById('filter-scenario');
    const uniqueScenarios = [...new Set(allHistory.map(h => h.scenario_name))];
    uniqueScenarios.forEach(scenario => {
        const option = document.createElement('option');
        option.value = scenario;
        option.textContent = scenario;
        scenarioFilter.appendChild(option);
    });

    // Add filter listeners
    document.getElementById('filter-scenario').addEventListener('change', applyFilters);
    document.getElementById('filter-result').addEventListener('change', applyFilters);
    document.getElementById('filter-agent').addEventListener('input', applyFilters);
    document.getElementById('clear-filters').addEventListener('click', clearFilters);

    // Export button
    document.getElementById('export-history').addEventListener('click', exportHistory);

    // Clear history button
    document.getElementById('clear-history').addEventListener('click', clearAllHistory);
}

function applyFilters() {
    const scenarioFilter = document.getElementById('filter-scenario').value;
    const resultFilter = document.getElementById('filter-result').value;
    const agentFilter = document.getElementById('filter-agent').value.toLowerCase();

    filteredHistory = allHistory.filter((item => {
        const matchesScenario = !scenarioFilter || item.scenario_name === scenarioFilter;
        const matchesResult = !resultFilter || item.overall === resultFilter;
        const matchesAgent = !agentFilter || item.agent_name.toLowerCase().includes(agentFilter);

        return matchesScenario && matchesResult && matchesAgent;
    }));

    displayHistory();
    calculateStats();
}

function clearFilters() {
    document.getElementById('filter-scenario').value = '';
    document.getElementById('filter-result').value = '';
    document.getElementById('filter-agent').value = '';
    applyFilters();
}

// ========================================
// STATISTICS
// ========================================
function calculateStats() {
    const total = filteredHistory.length;
    const passed = filteredHistory.filter(h => h.overall === 'PASS').length;
    const failed = filteredHistory.filter(h => h.overall === 'FAIL').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;

    document.getElementById('total-evaluations').textContent = total;
    document.getElementById('total-passed').textContent = passed;
    document.getElementById('total-failed').textContent = failed;
    document.getElementById('pass-rate').textContent = `${passRate}%`;
}

// ========================================
// EXPORT
// ========================================
function exportHistory() {
    if (filteredHistory.length === 0) {
        alert('No evaluations to export');
        return;
    }

    const dataStr = JSON.stringify(filteredHistory, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `evaluation-history-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    URL.revokeObjectURL(url);
    console.info('📥 Exported history to JSON');
}

// ========================================
// CLEAR HISTORY
// ========================================
function clearAllHistory() {
    if (!confirm('Are you sure you want to delete ALL evaluation history? This cannot be undone.')) {
        return;
    }

    localStorage.removeItem('evaluation_history');
    allHistory = [];
    filteredHistory = [];
    displayHistory();
    calculateStats();
    console.info('🗑️ Cleared all evaluation history');
}

// ========================================
// UTILITIES
// ========================================
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    return date.toLocaleDateString();
}

// ========================================
// STYLES
// ========================================
const style = document.createElement('style');
style.textContent = `
    .result-badge.pass {
        background: var(--color-success-bg);
        color: var(--color-success);
        border: 1px solid var(--color-success);
    }
    
    .result-badge.fail {
        background: var(--color-error-bg);
        color: var(--color-error);
        border: 1px solid var(--color-error);
    }
    
    .history-item:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-lg);
    }
`;
document.head.appendChild(style);
