// ========================================
// EfficientAI EXACT UI - FULL FEATURES
// Complete Evaluator Integration
// ========================================

const API_BASE = window.location.port === '3001' ? '/api' : 'http://localhost:3001/api';

// State
let scenarios = [];
let personas = [];
let evaluations = [];
let charts = {};
let currentTab = 'single';
let compareAgentCount = 0;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    await init();
    lucide.createIcons();
});

async function init() {
    console.log('🚀 Initializing EfficientAI UI...');

    await loadData();
    setupNavigation();
    setupEventListeners();
    setupPlayground();
    loadDashboard();

    console.log('✅ Ready!');
}

// Load Data - LOAD DIRECTLY FROM FILES (bypasses CORS)
async function loadData() {
    console.log('📡 Loading data from files...');
    try {
        // Load scenarios from JSON file directly
        const scenariosRes = await fetch('scenarios.json');
        scenarios = await scenariosRes.json();

        // Map to new format
        scenarios = scenarios.map(s => ({
            id: s.id,
            title: s.name,
            user_message: s.userMessage,
            description: s.policySummary,
            required_actions: s.requiredActions,
            forbidden_actions: s.forbiddenActions
        }));

        // Create default personas
        personas = [
            { id: 'frustrated', name: 'Frustrated Customer', emoji: '😤', description: 'Angry and demanding immediate action' },
            {
                id: 'confused', name: 'Confused Customer', emoji: '😕', description: 'Doesn\\'t understand and needs extra help' },
            { id: 'polite', name: 'Polite Customer', emoji: '😊', description: 'Friendly and patient' }
        ];

        // Try to load evaluations from backend or localStorage
        try {
            const evalRes = await fetch(`${API_BASE}/evaluations?limit=100`).catch(() => null);
            if (evalRes && evalRes.ok) {
                evaluations = await evalRes.json();
            } else {
                // Load from localStorage
                const stored = localStorage.getItem('evaluations');
                evaluations = stored ? JSON.parse(stored) : [];
            }
        } catch (error) {
            console.log('Using local storage for evaluations');
            const stored = localStorage.getItem('evaluations');
            evaluations = stored ? JSON.parse(stored) : [];
        }

        console.log('✅ Data loaded:', {
            scenarios: scenarios.length,
            personas: personas.length,
            evaluations: evaluations.length
        });

        populateDropdowns();
        checkBackend();

    } catch (error) {
        console.error('❌ Error loading data:', error);
        showToast('Failed to load data files', 'error');
    }
}

async function checkBackend() {
    try {
        const res = await fetch(`${API_BASE}/health`).catch(() => null);
        if (res && res.ok) {
            document.getElementById('apiStatus').textContent = 'Connected';
            document.getElementById('apiStatus').classList.add('bg-success-100', 'text-success-700');
            document.getElementById('apiStatus').classList.remove('bg-danger-100', 'text-danger-700');
        } else {
            document.getElementById('apiStatus').textContent = 'Offline';
            document.getElementById('apiStatus').classList.add('bg-danger-100', 'text-danger-700');
            document.getElementById('apiStatus').classList.remove('bg-success-100', 'text-success-700');
        }
    } catch (error) {
        document.getElementById('apiStatus').textContent = 'Offline';
        document.getElementById('apiStatus').classList.add('bg-danger-100', 'text-danger-700');
        document.getElementById('apiStatus').classList.remove('bg-success-100', 'text-success-700');
    }
}

function populateDropdowns() {
    console.log('🔄 Populating dropdowns...');

    // Playground scenario
    const pgScenario = document.getElementById('pgScenario');
    if (!pgScenario) {
        console.error('❌ Could not find pgScenario element!');
        return;
    }

    pgScenario.innerHTML = '<option value="">Choose a scenario...</option>';
    scenarios.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.id} - ${s.title}`;
        pgScenario.appendChild(opt);
    });
    console.log(`✅ Added ${scenarios.length} scenarios to dropdown`);

    // Playground persona
    const pgPersona = document.getElementById('pgPersona');
    if (pgPersona) {
        pgPersona.innerHTML = '<option value="">Neutral</option>';
        personas.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = `${p.emoji} ${p.name}`;
            pgPersona.appendChild(opt);
        });
        console.log(`✅ Added ${personas.length} personas to dropdown`);
    }

    // Batch scenarios
    const batchScenarios = document.getElementById('batchScenarios');
    if (batchScenarios) {
        batchScenarios.innerHTML = '';
        scenarios.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `${s.id} - ${s.title}`;
            batchScenarios.appendChild(opt);
        });
        console.log(`✅ Added ${scenarios.length} scenarios to batch dropdown`);
    }

    // Compare scenario
    const compareScenario = document.getElementById('compareScenario');
    if (compareScenario) {
        compareScenario.innerHTML = '<option value="">Choose a scenario...</option>';
        scenarios.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = `${s.id} - ${s.title}`;
            compareScenario.appendChild(opt);
        });
        console.log(`✅ Added ${scenarios.length} scenarios to compare dropdown`);
    }

    console.log('✅ All dropdowns populated successfully');
}

// Navigation
function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.dataset.page;
            navigateTo(page);
        });
    });
}

function navigateTo(pageName) {
    // Update nav
    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.dataset.page === pageName) {
            link.classList.add('active', 'bg-primary-50', 'text-primary-700');
            link.classList.remove('text-gray-700');
        } else {
            link.classList.remove('active', 'bg-primary-50', 'text-primary-700');
            link.classList.add('text-gray-700');
        }
    });

    // Update pages
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.add('hidden');
    });
    document.getElementById(`page-${pageName}`).classList.remove('hidden');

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
        case 'dashboard': loadDashboard(); break;
        case 'results': loadResults(); break;
        case 'scenarios': loadScenariosPage(); break;
        case 'personas': loadPersonasPage(); break;
        case 'agents': loadAgentsPage(); break;
        case 'metrics': loadMetricsPage(); break;
    }

    lucide.createIcons();
}

// ========================================
// PLAYGROUND SETUP
// ========================================

function setupPlayground() {
    // Tab switching
    document.querySelectorAll('.pg-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            switchPlaygroundTab(tab);
        });
    });

    // Response counter
    const pgResponse = document.getElementById('pgResponse');
    if (pgResponse) {
        pgResponse.addEventListener('input', () => {
            const text = pgResponse.value;
            document.getElementById('pgResponseLength').textContent = `${text.length} characters`;
            document.getElementById('pgResponseWords').textContent = `${text.split(/\s+/).filter(w => w).length} words`;
        });
    }

    // Add first compare agent
    addCompareAgentRow();
}

function switchPlaygroundTab(tabName) {
    currentTab = tabName;

    // Update buttons
    document.querySelectorAll('.pg-tab-btn').forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active', 'border-primary-600', 'text-primary-700');
            btn.classList.remove('border-transparent', 'text-gray-600');
        } else {
            btn.classList.remove('active', 'border-primary-600', 'text-primary-700');
            btn.classList.add('border-transparent', 'text-gray-600');
        }
    });

    // Update content
    document.querySelectorAll('.pg-tab-content').forEach(content => {
        content.classList.add('hidden');
    });
    document.getElementById(`pg-tab-${tabName}`).classList.remove('hidden');

    lucide.createIcons();
}

// ========================================
// DASHBOARD
// ========================================

async function loadDashboard() {
    try {
        // Try to get analytics from backend, otherwise calculate locally
        let analytics = null;
        try {
            const res = await fetch(`${API_BASE}/analytics`).catch(() => null);
            if (res && res.ok) {
                analytics = await res.json();
            }
        } catch (error) {
            console.log('Using local analytics');
        }

        // Calculate locally if backend unavailable
        if (!analytics) {
            const passed = evaluations.filter(e => e.overall === 'PASS').length;
            const failed = evaluations.filter(e => e.overall === 'FAIL').length;
            analytics = {
                total: evaluations.length,
                passFail: { PASS: passed, FAIL: failed },
                averageScore: evaluations.length > 0
                    ? Math.round(evaluations.reduce((sum, e) => sum + (e.compliance_score || 0), 0) / evaluations.length)
                    : 0
            };
        }

        // Update stats
        document.getElementById('statTotal').textContent = analytics.total || 0;

        const passed = analytics.passFail?.PASS || 0;
        const total = analytics.total || evaluations.length;
        const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
        document.getElementById('statPassRate').textContent = passRate + '%';

        document.getElementById('statAvgQuality').textContent = analytics.averageScore || 0;
        document.getElementById('statScenarios').textContent = scenarios.length;

        // Recent evaluations
        loadRecentEvaluations();

        // Chart
        createEvaluationChart(analytics);
    } catch (error) {
        console.error('Dashboard error:', error);
    }
}

function loadRecentEvaluations() {
    const container = document.getElementById('recentEvaluations');

    if (evaluations.length === 0) {
        container.innerHTML = '<div class="text-center py-12 text-gray-500">No evaluations yet</div>';
        return;
    }

    const recent = evaluations.slice(0, 5);
    container.innerHTML = recent.map(evaluation => {
        const badgeClass = evaluation.overall === 'PASS'
            ? 'bg-success-100 text-success-700'
            : 'bg-danger-100 text-danger-700';

        return `
            <div class="flex items-center justify-between p-4 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onclick="viewEvaluation(${evaluation.id})">
                <div>
                    <h4 class="font-semibold text-gray-900">Evaluation ${String(evaluation.id).padStart(3, '0')}</h4>
                    <p class="text-sm text-gray-600">${new Date(evaluation.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeClass}">
                    ${evaluation.overall}
                </span>
            </div>
        `;
    }).join('');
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
                backgroundColor: ['#34a853', '#ea4335'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { padding: 20, font: { size: 13, family: 'Poppins' } }
                }
            }
        }
    });
}

// ========================================
// SINGLE EVALUATION
// ========================================

document.getElementById('pgScenario')?.addEventListener('change', (e) => {
    const scenario = scenarios.find(s => s.id === e.target.value);
    const preview = document.getElementById('pgScenarioPreview');

    if (scenario) {
        preview.classList.remove('hidden');
        document.getElementById('pgUserMessage').textContent = scenario.user_message;
        lucide.createIcons();
    } else {
        preview.classList.add('hidden');
    }
});

document.getElementById('pgCopyMessage')?.addEventListener('click', () => {
    const message = document.getElementById('pgUserMessage').textContent;
    navigator.clipboard.writeText(message);
    showToast('Message copied to clipboard!', 'success');
});

document.getElementById('pgViewScenarioDetails')?.addEventListener('click', () => {
    const scenarioId = document.getElementById('pgScenario').value;
    const scenario = scenarios.find(s => s.id === scenarioId);
    if (scenario) {
        showScenarioDetailsModal(scenario);
    }
});

document.getElementById('pgEvaluate')?.addEventListener('click', async () => {
    const scenarioId = document.getElementById('pgScenario').value;
    const personaId = document.getElementById('pgPersona').value;
    const agentName = document.getElementById('pgAgentName').value;
    const teamOrg = document.getElementById('pgTeamOrg').value;
    const response = document.getElementById('pgResponse').value;

    if (!scenarioId || !agentName || !response) {
        showToast('Please fill in all required fields', 'error');
        return;
    }

    const btn = document.getElementById('pgEvaluate');
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader" class="w-5 h-5 animate-spin"></i> Evaluating...';
    lucide.createIcons();

    try {
        // Try backend first
        const result = await fetch(`${API_BASE}/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                scenario_id: scenarioId,
                persona_id: personaId || null,
                agent_name: agentName,
                team_org: teamOrg || null,
                response: response
            })
        }).catch(() => null);

        let evaluation;
        if (result && result.ok) {
            evaluation = await result.json();
        } else {
            // Fallback: Create a mock evaluation
            evaluation = {
                overall: 'PENDING',
                intent: 'UNKNOWN',
                policy: 'UNKNOWN',
                hallucination: 'UNKNOWN',
                tone: 'NEUTRAL',
                escalation: 'NONE',
                response_length: response.split(/\s+/).filter(w => w).length,
                keyword_coverage: 0,
                compliance_score: 0,
                reasoning: 'Backend offline - evaluation pending',
                timestamp: new Date().toISOString(),
                agent_name: agentName,
                scenario_id: scenarioId,
                id: Date.now()
            };
            showToast('Backend offline - saving locally', 'info');
        }

        // Save to local storage
        evaluations.unshift(evaluation);
        localStorage.setItem('evaluations', JSON.stringify(evaluations.slice(0, 100)));

        displayPlaygroundResults(evaluation);
        showToast('Evaluation completed!', 'success');

    } catch (error) {
        showToast('Evaluation failed: ' + error.message, 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="play" class="w-5 h-5"></i> Run Evaluation';
        lucide.createIcons();
    }
});

function displayPlaygroundResults(evaluation) {
    const resultsDiv = document.getElementById('pgResults');
    const contentDiv = document.getElementById('pgResultsContent');

    const badgeClass = evaluation.overall === 'PASS'
        ? 'bg-success-100 text-success-700'
        : evaluation.overall === 'FAIL'
            ? 'bg-danger-100 text-danger-700'
            : 'bg-warning-100 text-warning-700';

    const metrics = Object.entries(evaluation)
        .filter(([key]) => key.includes('score') || key === 'response_length' || key === 'keyword_coverage')
        .map(([key, value]) => ({
            label: key.replace(/_/g, ' ').replace(/score/g, '').trim(),
            value: typeof value === 'number' ? Math.round(value) : value
        }));

    contentDiv.innerHTML = `
        <div class="mb-6">
            <span class="inline-flex items-center px-6 py-3 rounded-full text-xl font-bold ${badgeClass}">
                ${evaluation.overall === 'PASS' ? '✅' : evaluation.overall === 'FAIL' ? '❌' : '⏳'} ${evaluation.overall}
            </span>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
            ${metrics.map(m => `
                <div class="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
                    <div class="text-xs font-medium text-gray-600 uppercase tracking-wide mb-1">${m.label}</div>
                    <div class="text-2xl font-bold text-gray-900">${m.value}</div>
                </div>
            `).join('')}
        </div>
        
        ${evaluation.reasoning ? `
            <div class="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                <div class="flex items-start gap-3">
                    <i data-lucide="lightbulb" class="w-5 h-5 text-blue-600 mt-1"></i>
                    <div>
                        <h4 class="font-semibold text-gray-900 mb-2">AI Reasoning</h4>
                        <p class="text-gray-700 leading-relaxed">${evaluation.reasoning}</p>
                    </div>
                </div>
            </div>
        ` : ''}
        
        <div class="flex gap-3">
            <button onclick="navigateTo('results')" class="flex-1 px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2">
                <i data-lucide="bar-chart-3" class="w-5 h-5"></i>
                View All Results
            </button>
            <button onclick="location.reload()" class="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition-all flex items-center justify-center gap-2">
                <i data-lucide="refresh-cw" class="w-5 h-5"></i>
                New Test
            </button>
        </div>
    `;

    resultsDiv.classList.remove('hidden');
    resultsDiv.scrollIntoView({ behavior: 'smooth' });
    lucide.createIcons();
}

// ========================================
// BATCH EVALUATION
// ========================================

document.getElementById('batchEvaluate')?.addEventListener('click', async () => {
    const agentName = document.getElementById('batchAgentName').value;
    const response = document.getElementById('batchResponse').value;
    const selectedOptions = Array.from(document.getElementById('batchScenarios').selectedOptions);
    const scenarioIds = selectedOptions.map(opt => opt.value);

    if (!agentName || !response || scenarioIds.length === 0) {
        showToast('Please fill in all fields and select scenarios', 'error');
        return;
    }

    const btn = document.getElementById('batchEvaluate');
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader" class="w-5 h-5 animate-spin"></i> Running Batch Evaluation...';
    lucide.createIcons();

    try {
        const results = [];
        for (const scenarioId of scenarioIds) {
            const res = await fetch(`${API_BASE}/evaluate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    scenario_id: scenarioId,
                    agent_name: agentName,
                    response: response
                })
            }).catch(() => null);

            let evaluation;
            if (res && res.ok) {
                evaluation = await res.json();
            } else {
                // Fallback
                evaluation = {
                    overall: 'PENDING',
                    compliance_score: 0,
                    scenario_id: scenarioId,
                    timestamp: new Date().toISOString()
                };
            }

            results.push({ scenarioId, evaluation });
            evaluations.unshift(evaluation);
        }

        localStorage.setItem('evaluations', JSON.stringify(evaluations.slice(0, 100)));
        displayBatchResults(results);
        showToast(`Batch completed: ${results.length} evaluations`, 'success');

    } catch (error) {
        showToast('Batch evaluation failed', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="zap" class="w-5 h-5"></i> Run Batch Evaluation';
        lucide.createIcons();
    }
});

function displayBatchResults(results) {
    const container = document.getElementById('batchResultsContent');
    const passCount = results.filter(r => r.evaluation.overall === 'PASS').length;
    const failCount = results.filter(r => r.evaluation.overall === 'FAIL').length;
    const pendingCount = results.length - passCount - failCount;

    container.innerHTML = `
        <div class="mb-6 p-6 bg-gray-50 rounded-lg">
            <div class="grid grid-cols-4 gap-4 text-center">
                <div>
                    <div class="text-3xl font-bold text-gray-900">${results.length}</div>
                    <div class="text-sm text-gray-600">Total Tests</div>
                </div>
                <div>
                    <div class="text-3xl font-bold text-success-600">${passCount}</div>
                    <div class="text-sm text-gray-600">Passed</div>
                </div>
                <div>
                    <div class="text-3xl font-bold text-danger-600">${failCount}</div>
                    <div class="text-sm text-gray-600">Failed</div>
                </div>
                <div>
                    <div class="text-3xl font-bold text-warning-600">${pendingCount}</div>
                    <div class="text-sm text-gray-600">Pending</div>
                </div>
            </div>
        </div>
        
        <div class="space-y-4">
            ${results.map(r => {
        const badgeClass = r.evaluation.overall === 'PASS'
            ? 'bg-success-100 text-success-700'
            : r.evaluation.overall === 'FAIL'
                ? 'bg-danger-100 text-danger-700'
                : 'bg-warning-100 text-warning-700';

        return `
                    <div class="border border-gray-200 rounded-lg p-4">
                        <div class="flex items-center justify-between mb-3">
                            <h4 class="font-semibold text-gray-900">${r.scenarioId}</h4>
                            <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${badgeClass}">
                                ${r.evaluation.overall}
                            </span>
                        </div>
                        <div class="grid grid-cols-3 gap-2 text-sm">
                            ${r.evaluation.compliance_score ? `<div class="text-gray-600">Compliance: <span class="font-semibold">${Math.round(r.evaluation.compliance_score)}</span></div>` : ''}
                            ${r.evaluation.overall_quality_score ? `<div class="text-gray-600">Quality: <span class="font-semibold">${Math.round(r.evaluation.overall_quality_score)}</span></div>` : ''}
                            ${r.evaluation.coherence_score ? `<div class="text-gray-600">Coherence: <span class="font-semibold">${Math.round(r.evaluation.coherence_score)}</span></div>` : ''}
                        </div>
                    </div>
                `;
    }).join('')}
        </div>
    `;

    document.getElementById('batchResults').classList.remove('hidden');
    document.getElementById('batchResults').scrollIntoView({ behavior: 'smooth' });
}

// ========================================
// COMPARE AGENTS
// ========================================

function addCompareAgentRow() {
    const container = document.getElementById('compareAgents');
    const id = ++compareAgentCount;

    const row = document.createElement('div');
    row.className = 'border border-gray-200 rounded-lg p-4';
    row.innerHTML = `
        <div class="flex gap-3">
            <input type="text" placeholder="Agent Name" class="compare-agent-name flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent" data-id="${id}">
            <textarea placeholder="Agent Response" rows="3" class="compare-agent-response flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none" data-id="${id}"></textarea>
            ${id > 1 ? `<button onclick="this.closest('.border').remove()" class="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
        </div>
    `;

    container.appendChild(row);
    lucide.createIcons();
}

document.getElementById('addCompareAgent')?.addEventListener('click', () => {
    addCompareAgentRow();
});

document.getElementById('runComparison')?.addEventListener('click', async () => {
    const scenarioId = document.getElementById('compareScenario').value;
    if (!scenarioId) {
        showToast('Please select a scenario', 'error');
        return;
    }

    const agentNames = Array.from(document.querySelectorAll('.compare-agent-name')).map(el => el.value);
    const agentResponses = Array.from(document.querySelectorAll('.compare-agent-response')).map(el => el.value);

    if (agentNames.some(n => !n) || agentResponses.some(r => !r)) {
        showToast('Please fill in all agent names and responses', 'error');
        return;
    }

    const btn = document.getElementById('runComparison');
    btn.disabled = true;
    btn.innerHTML = '<i data-lucide="loader" class="w-5 h-5 animate-spin"></i> Comparing...';
    lucide.createIcons();

    try {
        const results = [];
        for (let i = 0; i < agentNames.length; i++) {
            const res = await fetch(`${API_BASE}/evaluate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    scenario_id: scenarioId,
                    agent_name: agentNames[i],
                    response: agentResponses[i]
                })
            }).catch(() => null);

            let evaluation;
            if (res && res.ok) {
                evaluation = await res.json();
            } else {
                evaluation = {
                    overall: 'PENDING',
                    compliance_score: 50,
                    timestamp: new Date().toISOString()
                };
            }

            results.push({ agentName: agentNames[i], evaluation });
            evaluations.unshift(evaluation);
        }

        localStorage.setItem('evaluations', JSON.stringify(evaluations.slice(0, 100)));
        displayComparisonResults(results);
        showToast('Comparison completed!', 'success');

    } catch (error) {
        showToast('Comparison failed', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i data-lucide="git-compare" class="w-5 h-5"></i> Compare Agents';
        lucide.createIcons();
    }
});

function displayComparisonResults(results) {
    const container = document.getElementById('compareResultsContent');

    // Find winner
    const winner = results.reduce((best, current) => {
        const bestScore = best.evaluation.overall_quality_score || best.evaluation.compliance_score || 0;
        const currentScore = current.evaluation.overall_quality_score || current.evaluation.compliance_score || 0;
        return currentScore > bestScore ? current : best;
    });

    container.innerHTML = `
        <div class="mb-6 p-6 bg-gradient-to-r from-primary-50 to-warning-50 border border-primary-200 rounded-lg">
            <div class="flex items-center gap-3">
                <span class="text-4xl">🏆</span>
                <div>
                    <div class="text-sm font-medium text-gray-600">Winner</div>
                    <div class="text-2xl font-bold text-gray-900">${winner.agentName}</div>
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-${Math.min(results.length, 3)} gap-4">
            ${results.map(r => {
        const isWinner = r.agentName === winner.agentName;
        const badgeClass = r.evaluation.overall === 'PASS' ? 'bg-success-100 text-success-700' : 'bg-danger-100 text-danger-700';

        return `
                    <div class="border ${isWinner ? 'border-primary-400 shadow-lg' : 'border-gray-200'} rounded-lg p-6 ${isWinner ? 'bg-primary-50' : 'bg-white'}">
                        ${isWinner ? '<div class="text-2xl mb-2">👑</div>' : ''}
                        <h4 class="font-bold text-lg text-gray-900 mb-3">${r.agentName}</h4>
                        <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${badgeClass} mb-4">
                            ${r.evaluation.overall}
                        </span>
                        
                        <div class="space-y-2 text-sm">
                            ${r.evaluation.compliance_score ? `
                                <div class="flex justify-between">
                                    <span class="text-gray-600">Compliance</span>
                                    <span class="font-bold">${Math.round(r.evaluation.compliance_score)}</span>
                                </div>
                            ` : ''}
                            ${r.evaluation.overall_quality_score ? `
                                <div class="flex justify-between">
                                    <span class="text-gray-600">Quality</span>
                                    <span class="font-bold">${Math.round(r.evaluation.overall_quality_score)}</span>
                                </div>
                            ` : ''}
                            ${r.evaluation.coherence_score ? `
                                <div class="flex justify-between">
                                    <span class="text-gray-600">Coherence</span>
                                    <span class="font-bold">${Math.round(r.evaluation.coherence_score)}</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;
    }).join('')}
        </div>
    `;

    document.getElementById('compareResults').classList.remove('hidden');
    document.getElementById('compareResults').scrollIntoView({ behavior: 'smooth' });
}

// ========================================
// RESULTS PAGE
// ========================================

function loadResults() {
    const grid = document.getElementById('resultsGrid');

    if (evaluations.length === 0) {
        grid.innerHTML = '<div class="text-center py-20 text-gray-500 col-span-full">No results yet. Run an evaluation to see results here.</div>';
        return;
    }

    grid.innerHTML = evaluations.map(evaluation => {
        const badgeClass = evaluation.overall === 'PASS'
            ? 'bg-success-100 text-success-700'
            : 'bg-danger-100 text-danger-700';

        return `
            <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-all cursor-pointer" onclick="viewEvaluation(${evaluation.id})">
                <div class="flex items-start justify-between mb-4">
                    <h3 class="font-semibold text-gray-900">Evaluation #${evaluation.id}</h3>
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeClass}">
                        ${evaluation.overall}
                    </span>
                </div>
                
                <div class="space-y-2 text-sm text-gray-600 mb-4">
                    <p><strong>Agent:</strong> ${evaluation.agent_name || 'Unknown'}</p>
                    <p><strong>Scenario:</strong> ${evaluation.scenario_id}</p>
                    <p><strong>Date:</strong> ${new Date(evaluation.timestamp).toLocaleDateString()}</p>
                </div>
                
                <div class="grid grid-cols-2 gap-3 pt-4 border-t border-gray-100">
                    ${evaluation.compliance_score ? `
                        <div>
                            <div class="text-xs text-gray-500">Compliance</div>
                            <div class="text-lg font-bold text-gray-900">${Math.round(evaluation.compliance_score)}</div>
                        </div>
                    ` : ''}
                    ${evaluation.overall_quality_score ? `
                        <div>
                            <div class="text-xs text-gray-500">Quality</div>
                            <div class="text-lg font-bold text-gray-900">${Math.round(evaluation.overall_quality_score)}</div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
// OTHER PAGES
// ========================================

function loadScenariosPage() {
    const list = document.getElementById('scenariosList');
    list.innerHTML = scenarios.map(s => `
        <div class="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-md transition-shadow">
            <h3 class="font-semibold text-gray-900 mb-2">${s.title}</h3>
            <p class="text-sm text-gray-600 mb-4"><strong>ID:</strong> ${s.id}</p>
            <p class="text-gray-700 mb-4">${s.user_message}</p>
            <div class="flex gap-2">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                    ${s.required_actions.length} required
                </span>
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-warning-100 text-warning-700">
                    ${s.forbidden_actions.length} forbidden
                </span>
            </div>
        </div>
    `).join('');
}

function loadPersonasPage() {
    const grid = document.getElementById('personasGrid');
    grid.innerHTML = personas.map(p => `
        <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-all">
            <div class="text-6xl mb-4">${p.emoji}</div>
            <h3 class="font-semibold text-gray-900 mb-2">${p.name}</h3>
            <p class="text-gray-600">${p.description}</p>
        </div>
    `).join('');
}

function loadAgentsPage() {
    const agents = [
        { name: 'GPT-4', desc: 'OpenAI most capable model', evals: 45, pass: 92 },
        { name: 'Claude 3', desc: 'Anthropic advanced AI', evals: 32, pass: 88 },
        { name: 'Gemini Pro', desc: 'Google latest model', evals: 28, pass: 85 }
    ];

    document.getElementById('agentsGrid').innerHTML = agents.map(a => `
        <div class="bg-white rounded-xl p-6 border border-gray-200 text-center hover:shadow-lg transition-all">
            <div class="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center text-3xl">
                🤖
            </div>
            <h3 class="font-semibold text-gray-900 mb-2">${a.name}</h3>
            <p class="text-gray-600 mb-4">${a.desc}</p>
            <div class="flex gap-2 justify-center">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                    ${a.evals} evals
                </span>
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-700">
                    ${a.pass}% pass
                </span>
            </div>
        </div>
    `).join('');
}

function loadMetricsPage() {
    const metrics = [
        { name: 'Compliance Score', desc: 'Policy adherence measurement' },
        { name: 'Coherence Score', desc: 'Logical flow and structure' },
        { name: 'Professionalism', desc: 'Professional tone and language' },
        { name: 'Clarity Score', desc: 'Clear communication' },
        { name: 'Empathy Score', desc: 'Understanding user concerns' },
        { name: 'Action Clarity', desc: 'Clear next steps' }
    ];

    document.getElementById('metricsGrid').innerHTML = metrics.map(m => `
        <div class="bg-white rounded-xl p-6 border border-gray-200">
            <h3 class="font-semibold text-gray-900 mb-2">${m.name}</h3>
            <p class="text-gray-600 mb-4">${m.desc}</p>
            <div class="text-sm font-semibold text-primary-600">0-100</div>
        </div>
    `).join('');
}

// ========================================
// MODALS & HELPERS
// ========================================

function viewEvaluation(id) {
    const evaluation = evaluations.find(e => e.id === id);
    if (!evaluation) return;

    const badgeClass = evaluation.overall === 'PASS'
        ? 'bg-success-100 text-success-700'
        : 'bg-danger-100 text-danger-700';

    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div class="flex justify-between items-start mb-6">
                <h2 class="text-2xl font-bold text-gray-900">Evaluation #${id}</h2>
                <button onclick="this.closest('.fixed').remove()" class="text-gray-400 hover:text-gray-600 text-3xl">&times;</button>
            </div>
            
            <div class="bg-gray-50 rounded-lg p-6 mb-6">
                <p class="mb-3"><strong>Result:</strong> <span class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${badgeClass}">${evaluation.overall}</span></p>
                <p class="mb-3"><strong>Agent:</strong> ${evaluation.agent_name || 'Unknown'}</p>
                <p class="mb-3"><strong>Scenario:</strong> ${evaluation.scenario_id}</p>
                <p><strong>Date:</strong> ${new Date(evaluation.timestamp).toLocaleString()}</p>
            </div>
            
            <h3 class="font-semibold text-gray-900 mb-4">Metrics</h3>
            <pre class="bg-gray-50 rounded-lg p-6 text-sm overflow-x-auto">${JSON.stringify(evaluation, null, 2)}</pre>
        </div>
    `;

    document.body.appendChild(modal);
}

function showScenarioDetailsModal(scenario) {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div class="flex justify-between items-start mb-6">
                <h2 class="text-2xl font-bold text-gray-900">${scenario.title}</h2>
                <button onclick="this.closest('.fixed').remove()" class="text-gray-400 hover:text-gray-600 text-3xl">&times;</button>
            </div>
            
            <div class="space-y-4">
                <div>
                    <h4 class="font-semibold text-gray-900 mb-2">Scenario ID</h4>
                    <p class="text-gray-700">${scenario.id}</p>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-900 mb-2">User Message</h4>
                    <div class="bg-gray-50 border border-gray-200 rounded-lg p-4 font-mono text-sm">${scenario.user_message}</div>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-900 mb-2">Required Actions (${scenario.required_actions.length})</h4>
                    <ul class="list-disc list-inside space-y-1 text-gray-700">
                        ${scenario.required_actions.map(a => `<li>${a}</li>`).join('')}
                    </ul>
                </div>
                
                <div>
                    <h4 class="font-semibold text-gray-900 mb-2">Forbidden Actions (${scenario.forbidden_actions.length})</h4>
                    <ul class="list-disc list-inside space-y-1 text-gray-700">
                        ${scenario.forbidden_actions.map(a => `<li>${a}</li>`).join('')}
                    </ul>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

// ========================================
// EVENT LISTENERS
// ========================================

function setupEventListeners() {
    // Theme toggle
    document.getElementById('themeToggle')?.addEventListener('click', () => {
        document.documentElement.classList.toggle('dark');
        lucide.createIcons();
    });

    // Export
    document.getElementById('exportResults')?.addEventListener('click', exportCSV);
}

function exportCSV() {
    const headers = ['ID', 'Agent', 'Scenario', 'Result', 'Quality', 'Date'];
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

    showToast('Results exported!', 'success');
}

// Toast Notification
function showToast(message, type = 'info') {
    const colors = {
        success: 'bg-success-500',
        error: 'bg-danger-500',
        info: 'bg-blue-500'
    };

    const toast = document.createElement('div');
    toast.className = `fixed top-20 right-8 ${colors[type]} text-white px-6 py-4 rounded-lg shadow-lg z-50 slide-in`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
