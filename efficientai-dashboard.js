// ========================================
// EfficientAI-Style Dashboard JavaScript
// Full Integration with Backend API
// ========================================

const API_BASE = window.location.port === '3001' ? '/api' : 'http://localhost:3001/api';

// State
let scenarios = [];
let personas = [];
let evaluations = [];
let charts = {};

// ========================================
// Initialization
// ========================================

document.addEventListener('DOMContentLoaded', async () => {
    await init();
});

async function init() {
    console.log('🚀 Initializing EfficientAI-style Dashboard...');

    // Check backend connection
    await checkBackendStatus();

    // Load data
    await loadAllData();

    // Setup navigation
    setupNavigation();

    // Setup event listeners
    setupEventListeners();

    // Load dashboard
    loadDashboard();

    // Apply saved theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    console.log('✅ Dashboard initialized!');
}

// ========================================
// Backend Connection
// ========================================

async function checkBackendStatus() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        if (response.ok) {
            document.getElementById('apiStatus').textContent = 'Connected';
            document.querySelector('.status-dot').style.background = 'var(--success)';
            return true;
        }
    } catch (error) {
        document.getElementById('apiStatus').textContent = 'Disconnected';
        document.querySelector('.status-dot').style.background = 'var(--danger)';
        showNotification('Backend disconnected', 'error');
        return false;
    }
}

// ========================================
// Data Loading
// ========================================

async function loadAllData() {
    try {
        // Load scenarios
        const scenariosRes = await fetch(`${API_BASE}/scenarios`);
        scenarios = await scenariosRes.json();

        // Load personas
        const personasRes = await fetch(`${API_BASE}/personas`);
        personas = await personasRes.json();

        // Load evaluations
        const evaluationsRes = await fetch(`${API_BASE}/evaluations?limit=100`);
        evaluations = await evaluationsRes.json();

        // Populate dropdowns
        populateDropdowns();

        console.log('📊 Data loaded:', {
            scenarios: scenarios.length,
            personas: personas.length,
            evaluations: evaluations.length
        });

    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Error loading data', 'error');
    }
}

function populateDropdowns() {
    // Playground scenario dropdown
    const pgScenario = document.getElementById('pgScenario');
    pgScenario.innerHTML = '<option value="">Choose a scenario...</option>';
    scenarios.forEach(scenario => {
        const option = document.createElement('option');
        option.value = scenario.id;
        option.textContent = `${scenario.id} - ${scenario.title}`;
        pgScenario.appendChild(option);
    });

    // Playground persona dropdown
    const pgPersona = document.getElementById('pgPersona');
    pgPersona.innerHTML = '<option value="">Neutral</option>';
    personas.forEach(persona => {
        const option = document.createElement('option');
        option.value = persona.id;
        option.textContent = `${persona.emoji} ${persona.name}`;
        pgPersona.appendChild(option);
    });
}

// ========================================
// Navigation
// ========================================

function setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
        });
    });
}

function navigateTo(pageName) {
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.dataset.page === pageName);
    });

    // Update pages
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(`page-${pageName}`).classList.add('active');

    // Update title
    const titles = {
        'dashboard': 'Dashboard',
        'playground': 'Playground',
        'results': 'Results',
        'agents': 'Agents',
        'scenarios': 'Scenarios',
        'personas': 'Personas',
        'metrics': 'Metrics',
        'settings': 'Settings'
    };
    document.getElementById('pageTitle').textContent = titles[pageName];

    // Load page data
    switch (pageName) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'results':
            loadResults();
            break;
        case 'scenarios':
            loadScenariosPage();
            break;
        case 'personas':
            loadPersonasPage();
            break;
    }
}

// ========================================
// Dashboard Page
// ========================================

async function loadDashboard() {
    try {
        // Load analytics
        const response = await fetch(`${API_BASE}/analytics`);
        const analytics = await response.json();

        // Update stats
        updateDashboardStats(analytics);

        // Load recent evaluations
        loadRecentEvaluations();

        // Create chart
        createEvaluationChart(analytics);

    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function updateDashboardStats(analytics) {
    document.getElementById('statTotal').textContent = analytics.total || evaluations.length;

    const passed = analytics.passFail?.PASS || 0;
    const total = analytics.total || evaluations.length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    document.getElementById('statPassRate').textContent = passRate + '%';

    document.getElementById('statAvgQuality').textContent = analytics.averageScore || 85;
    document.getElementById('statScenarios').textContent = scenarios.length;
}

function loadRecentEvaluations() {
    const container = document.getElementById('recentEvaluations');

    if (evaluations.length === 0) {
        container.innerHTML = '<div class="empty-state">No evaluations yet</div>';
        return;
    }

    const recent = evaluations.slice(0, 5);
    container.innerHTML = recent.map(eval => `
        <div class="evaluation-item" onclick="viewEvaluation(${eval.id})">
            <div class="evaluation-info">
                <h4>Evaluation ${eval.id.toString().padStart(3, '0')}</h4>
                <p>${new Date(eval.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            <span class="badge ${eval.overall === 'PASS' ? 'success' : 'danger'}">${eval.overall}</span>
        </div>
    `).join('');
}

function createEvaluationChart(analytics) {
    const ctx = document.getElementById('evaluationChart');
    if (!ctx) return;

    if (charts.evaluation) charts.evaluation.destroy();

    const passCount = analytics.passFail?.PASS || 0;
    const failCount = analytics.passFail?.FAIL || 0;

    charts.evaluation = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Pass', 'Fail'],
            datasets: [{
                data: [passCount, failCount],
                backgroundColor: [
                    'rgb(16, 185, 129)',
                    'rgb(239, 68, 68)'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        font: { size: 13 }
                    }
                }
            }
        }
    });
}

// ========================================
// Playground Page
// ========================================

// Scenario selection
document.getElementById('pgScenario')?.addEventListener('change', (e) => {
    const scenario = scenarios.find(s => s.id === e.target.value);
    if (scenario) {
        document.getElementById('pgScenarioPreview').style.display = 'block';
        document.getElementById('pgUserMessage').textContent = scenario.user_message;
    } else {
        document.getElementById('pgScenarioPreview').style.display = 'none';
    }
});

// Copy message
document.getElementById('pgCopyMessage')?.addEventListener('click', () => {
    const message = document.getElementById('pgUserMessage').textContent;
    navigator.clipboard.writeText(message);
    showNotification('Message copied to clipboard!', 'success');
});

// Run evaluation
document.getElementById('pgEvaluate')?.addEventListener('click', async () => {
    const scenarioId = document.getElementById('pgScenario').value;
    const personaId = document.getElementById('pgPersona').value;
    const agentName = document.getElementById('pgAgentName').value;
    const response = document.getElementById('pgResponse').value;

    if (!scenarioId || !agentName || !response) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }

    const btn = document.getElementById('pgEvaluate');
    btn.disabled = true;
    btn.innerHTML = '<span>⏳ Evaluating...</span>';

    try {
        const result = await fetch(`${API_BASE}/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                scenario_id: scenarioId,
                persona_id: personaId || null,
                agent_name: agentName,
                response: response
            })
        });

        const evaluation = await result.json();
        displayPlaygroundResults(evaluation);

        // Reload data
        await loadAllData();

        showNotification('Evaluation completed!', 'success');

    } catch (error) {
        showNotification('Evaluation failed: ' + error.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<span>🚀 Run Evaluation</span>';
    }
});

function displayPlaygroundResults(evaluation) {
    const resultsDiv = document.getElementById('pgResults');
    const contentDiv = document.getElementById('pgResultsContent');

    const overallClass = evaluation.overall === 'PASS' ? 'success' : 'danger';

    // Get all metric scores
    const metrics = Object.entries(evaluation)
        .filter(([key, _]) => key.includes('score') || key === 'response_length' || key === 'keyword_coverage')
        .map(([key, value]) => ({
            label: key.replace(/_/g, ' ').replace(/score/g, '').trim(),
            value: typeof value === 'number' ? Math.round(value) : value
        }));

    contentDiv.innerHTML = `
        <div class="result-header">
            <h2 style="font-size: 24px;">Result: <span class="badge ${overallClass}">${evaluation.overall}</span></h2>
        </div>
        
        <div class="result-metrics" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; margin-top: 24px;">
            ${metrics.map(metric => `
                <div class="metric-item">
                    <div class="metric-label">${metric.label}</div>
                    <div class="metric-value">${metric.value}</div>
                </div>
            `).join('')}
        </div>
        
        ${evaluation.reasoning ? `
            <div style="margin-top: 24px; padding: 20px; background: var(--bg-hover); border-radius: 12px;">
                <h4 style="margin-bottom: 12px; font-size: 16px;">💡 Reasoning</h4>
                <p style="color: var(--text-secondary); line-height: 1.6;">${evaluation.reasoning}</p>
            </div>
        ` : ''}
        
        <div style="margin-top: 24px;">
            <button class="btn btn-primary" onclick="navigateTo('results')">
                View All Results →
            </button>
        </div>
    `;

    resultsDiv.style.display = 'block';
    resultsDiv.scrollIntoView({ behavior: 'smooth' });
}

// ========================================
// Results Page
// ========================================

function loadResults() {
    const grid = document.getElementById('resultsGrid');

    if (evaluations.length === 0) {
        grid.innerHTML = '<div class="empty-state">No results yet. Run an evaluator to see results here.</div>';
        return;
    }

    grid.innerHTML = evaluations.map(eval => {
        const overallClass = eval.overall === 'PASS' ? 'success' : 'danger';

        return `
            <div class="result-card" onclick="viewEvaluation(${eval.id})">
                <div class="result-header">
                    <h3>Evaluation #${eval.id}</h3>
                    <span class="badge ${overallClass}">${eval.overall}</span>
                </div>
                
                <div style="margin: 16px 0;">
                    <p style="color: var(--text-secondary); font-size: 13px;">
                        <strong>Agent:</strong> ${eval.agent_name || 'Unknown'}
                    </p>
                    <p style="color: var(--text-secondary); font-size: 13px;">
                        <strong>Scenario:</strong> ${eval.scenario_id}
                    </p>
                    <p style="color: var(--text-secondary); font-size: 13px;">
                        <strong>Date:</strong> ${new Date(eval.timestamp).toLocaleDateString()}
                    </p>
                </div>
                
                <div class="result-metrics">
                    ${eval.compliance_score ? `
                        <div class="metric-item">
                            <div class="metric-label">Compliance</div>
                            <div class="metric-value">${Math.round(eval.compliance_score)}</div>
                        </div>
                    ` : ''}
                    ${eval.overall_quality_score ? `
                        <div class="metric-item">
                            <div class="metric-label">Quality</div>
                            <div class="metric-value">${Math.round(eval.overall_quality_score)}</div>
                        </div>
                    ` : ''}
                    ${eval.coherence_score ? `
                        <div class="metric-item">
                            <div class="metric-label">Coherence</div>
                            <div class="metric-value">${Math.round(eval.coherence_score)}</div>
                        </div>
                    ` : ''}
                    ${eval.professionalism_score ? `
                        <div class="metric-item">
                            <div class="metric-label">Professional</div>
                            <div class="metric-value">${Math.round(eval.professionalism_score)}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
// Scenarios & Personas Pages
// ========================================

function loadScenariosPage() {
    const list = document.getElementById('scenariosList');
    list.innerHTML = scenarios.map(scenario => `
        <div class="scenario-card">
            <h3>${scenario.title}</h3>
            <p><strong>ID:</strong> ${scenario.id}</p>
            <p style="margin-top: 12px; color: var(--text-secondary);">${scenario.user_message}</p>
            <div style="margin-top: 16px;">
                <span class="badge info">${scenario.required_actions.length} required actions</span>
                <span class="badge warning">${scenario.forbidden_actions.length} forbidden actions</span>
            </div>
        </div>
    `).join('');
}

function loadPersonasPage() {
    const grid = document.getElementById('personasGrid');
    grid.innerHTML = personas.map(persona => `
        <div class="persona-card">
            <div style="font-size: 64px; margin-bottom: 16px;">${persona.emoji}</div>
            <h3>${persona.name}</h3>
            <p>${persona.description}</p>
            <div style="margin-top: 16px;">
                <span class="badge info">Persona</span>
            </div>
        </div>
    `).join('');
}

// ========================================
// View Evaluation Detail
// ========================================

function viewEvaluation(id) {
    const evaluation = evaluations.find(e => e.id === id);
    if (!evaluation) return;

    // Create modal or detail view
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.onclick = (e) => {
        if (e.target === modal) modal.remove();
    };

    modal.innerHTML = `
        <div class="modal-content" style="max-width: 800px; background: var(--bg-card); border-radius: var(--border-radius); padding: 32px; max-height: 90vh; overflow-y: auto;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
                <h2>Evaluation #${id}</h2>
                <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 28px; cursor: pointer;">×</button>
            </div>
            
            <div style="background: var(--bg-hover); padding: 20px; border-radius: 12px; margin-bottom: 24px;">
                <p style="margin-bottom: 8px;"><strong>Result:</strong> <span class="badge ${evaluation.overall === 'PASS' ? 'success' : 'danger'}">${evaluation.overall}</span></p>
                <p style="margin-bottom: 8px;"><strong>Agent:</strong> ${evaluation.agent_name || 'Unknown'}</p>
                <p style="margin-bottom: 8px;"><strong>Scenario:</strong> ${evaluation.scenario_id}</p>
                <p style="margin-bottom: 8px;"><strong>Date:</strong> ${new Date(evaluation.timestamp).toLocaleString()}</p>
            </div>
            
            <h3 style="margin-bottom: 16px;">Metrics</h3>
            <pre style="background: var(--bg-hover); padding: 20px; border-radius: 12px; overflow-x: auto; font-size: 13px;">${JSON.stringify(evaluation, null, 2)}</pre>
        </div>
    `;

    // Add modal styles
    const style = document.createElement('style');
    style.textContent = `
        .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0, 0, 0, 0.6);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
        }
    `;
    document.head.appendChild(style);

    document.body.appendChild(modal);
}

// ========================================
// Event Listeners
// ========================================

function setupEventListeners() {
    // Theme toggle
    document.getElementById('themeToggle')?.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);

        const btn = document.getElementById('themeToggle');
        btn.querySelector('span').textContent = next === 'light' ? '🌙' : '☀️';
    });

    // Export results
    document.getElementById('exportResults')?.addEventListener('click', exportResultsCSV);
}

// ========================================
// Helper Functions
// ========================================

function exportResultsCSV() {
    const headers = ['ID', 'Agent', 'Scenario', 'Result', 'Quality Score', 'Date'];
    const rows = evaluations.map(e => [
        e.id,
        e.agent_name || 'Unknown',
        e.scenario_id,
        e.overall,
        e.overall_quality_score || e.compliance_score || '',
        new Date(e.timestamp).toISOString()
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evaluations-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    showNotification('Results exported!', 'success');
}

function showNotification(message, type = 'info') {
    const colors = {
        success: '#10b981',
        error: '#ef4444',
        info: '#3b82f6'
    };

    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 32px;
        background: ${colors[type]};
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 9999;
        animation: slideIn 0.3s;
        max-width: 400px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);
