// ========================================
// QUICK TEST - STREAMLINED AGENT TESTING
// ========================================

let scenarios = [];
let currentScenario = null;
let personas = [];

// ========================================
// INITIALIZATION
// ========================================
document.addEventListener('DOMContentLoaded', async () => {
    await loadScenarios();
    await checkBackendStatus();
    initializeEventListeners();
    loadRecentTests();
});

async function loadScenarios() {
    try {
        const response = await fetch('scenarios.json');
        const builtIn = await response.json();
        const custom = getCustomScenarios();
        scenarios = [...builtIn, ...custom];
        populateScenarioDropdown();
    } catch (error) {
        console.error('Failed to load scenarios:', error);
    }
}

function getCustomScenarios() {
    const stored = localStorage.getItem('custom_scenarios');
    return stored ? JSON.parse(stored) : [];
}

function populateScenarioDropdown() {
    const select = document.getElementById('scenario-select');
    scenarios.forEach(scenario => {
        const option = document.createElement('option');
        option.value = scenario.id;
        option.textContent = scenario.custom ? `🔧 ${scenario.name}` : scenario.name;
        select.appendChild(option);
    });
}

async function checkBackendStatus() {
    const badge = document.getElementById('backend-status');
    if (!badge) return;

    badge.style.display = 'inline-block';
    badge.textContent = '🔌 Checking...';

    try {
        const response = await fetch('http://localhost:3001/api/health').catch(() => null);
        if (response && response.ok) {
            badge.textContent = '✅ Backend Connected';
            badge.style.background = 'linear-gradient(135deg, #10b981, #059669)';
        } else {
            badge.textContent = '⚠️ Offline Mode';
            badge.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
        }
    } catch (error) {
        badge.textContent = '⚠️ Offline Mode';
        badge.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
    }
}

// ========================================
// EVENT LISTENERS
// ========================================
function initializeEventListeners() {
    document.getElementById('scenario-select').addEventListener('change', handleScenarioChange);
    document.getElementById('copy-btn')?.addEventListener('click', copyUserMessage);
    document.getElementById('evaluate-btn').addEventListener('click', handleEvaluate);
    document.getElementById('test-another-btn')?.addEventListener('click', resetForm);
    document.getElementById('agent-response').addEventListener('input', validateForm);
    document.getElementById('agent-name').addEventListener('input', validateForm);

    // Keyboard shortcut: Ctrl+Enter to evaluate
    document.getElementById('agent-response').addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            handleEvaluate();
        }
    });
}

function handleScenarioChange() {
    const select = document.getElementById('scenario-select');
    const scenarioId = select.value;

    if (!scenarioId) {
        document.getElementById('scenario-display').classList.add('hidden');
        return;
    }

    currentScenario = scenarios.find(s => s.id === scenarioId);
    if (currentScenario) {
        displayScenario(currentScenario);
    }
}

function displayScenario(scenario) {
    document.getElementById('scenario-display').classList.remove('hidden');
    document.getElementById('scenario-description').textContent = scenario.description;
    document.getElementById('user-message').textContent = scenario.user_message;

    // Required actions
    const requiredList = document.getElementById('required-actions');
    requiredList.innerHTML = '';
    scenario.required_actions.forEach(action => {
        const li = document.createElement('li');
        li.textContent = action;
        requiredList.appendChild(li);
    });

    // Forbidden actions
    const forbiddenList = document.getElementById('forbidden-actions');
    forbiddenList.innerHTML = '';
    scenario.forbidden_actions.forEach(action => {
        const li = document.createElement('li');
        li.textContent = action;
        forbiddenList.appendChild(li);
    });

    validateForm();
}

function copyUserMessage() {
    const message = document.getElementById('user-message').textContent;
    navigator.clipboard.writeText(message).then(() => {
        const feedback = document.getElementById('copy-feedback');
        feedback.textContent = '✅ Copied! Paste this into your AI agent.';
        feedback.classList.remove('hidden');
        setTimeout(() => feedback.classList.add('hidden'), 3000);

        // Auto-focus on response textarea
        document.getElementById('agent-response').focus();
    });
}

function validateForm() {
    const response = document.getElementById('agent-response').value.trim();
    const agentName = document.getElementById('agent-name').value.trim();
    const hasScenario = !!currentScenario;

    const evaluateBtn = document.getElementById('evaluate-btn');
    evaluateBtn.disabled = !(response && agentName && hasScenario);
}

async function handleEvaluate() {
    const agentName = document.getElementById('agent-name').value.trim();
    const agentResponse = document.getElementById('agent-response').value.trim();

    if (!currentScenario || !agentResponse || !agentName) return;

    // Show loading
    document.getElementById('results-section').classList.add('hidden');
    document.getElementById('loading-section').classList.remove('hidden');
    document.getElementById('loading-section').scrollIntoView({ behavior: 'smooth', block: 'center' });

    try {
        // Call backend API
        const result = await api.evaluate(
            currentScenario.id,
            agentResponse,
            agentName,
            'Quick Test',
            null // no persona in quick test
        );

        // Display results
        displayResults(result);
        saveToRecentTests(result);

    } catch (error) {
        console.error('Evaluation failed:', error);
        alert('Evaluation failed. Please check if backend is running.');
    } finally {
        document.getElementById('loading-section').classList.add('hidden');
    }
}

function displayResults(result) {
    const container = document.getElementById('results-content');
    container.innerHTML = '';

    // Overall result
    const overallDiv = document.createElement('div');
    overallDiv.className = `result-overall ${result.overall.toLowerCase()}`;
    overallDiv.innerHTML = `
        <div class="result-overall-label">Overall Verdict</div>
        <div class="result-overall-value">${result.overall}</div>
        <div class="result-timestamp">${new Date(result.timestamp).toLocaleString()}</div>
    `;
    container.appendChild(overallDiv);

    // Metrics grid
    const metricsDiv = document.createElement('div');
    metricsDiv.className = 'result-metrics';
    metricsDiv.innerHTML = `
        <div class="metric-card">
            <div class="metric-label">Intent</div>
            <div class="metric-value ${result.intent.toLowerCase()}">${result.intent}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Policy</div>
            <div class="metric-value ${result.policy.toLowerCase()}">${result.policy}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Hallucination</div>
            <div class="metric-value ${result.hallucination.toLowerCase()}">${result.hallucination}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Tone</div>
            <div class="metric-value ${result.tone.toLowerCase().replace('_', '-')}">${result.tone}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Escalation</div>
            <div class="metric-value ${result.escalation.toLowerCase()}">${result.escalation}</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Response Length</div>
            <div class="metric-value">${result.response_length} words</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Keyword Coverage</div>
            <div class="metric-value">${Math.round(result.keyword_coverage * 100)}%</div>
        </div>
        <div class="metric-card">
            <div class="metric-label">Compliance Score</div>
            <div class="metric-value ${result.compliance_score >= 70 ? 'pass' : 'fail'}">${result.compliance_score}/100</div>
        </div>
    `;
    container.appendChild(metricsDiv);

    // Reasoning
    const reasoningDiv = document.createElement('div');
    reasoningDiv.className = 'result-reasoning';
    reasoningDiv.innerHTML = `
        <div class="result-reasoning-label">🤖 AI Evaluator Reasoning</div>
        <div class="result-reasoning-text">${result.reasoning}</div>
    `;
    container.appendChild(reasoningDiv);

    // Show results section
    document.getElementById('results-section').classList.remove('hidden');
    document.getElementById('results-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetForm() {
    document.getElementById('agent-response').value = '';
    document.getElementById('agent-response').focus();
    document.getElementById('results-section').classList.add('hidden');
    validateForm();
}

function saveToRecentTests(result) {
    const recent = JSON.parse(localStorage.getItem('quick_test_recent') || '[]');
    recent.unshift({
        ...result,
        timestamp: new Date().toISOString()
    });
    localStorage.setItem('quick_test_recent', JSON.stringify(recent.slice(0, 5)));
    loadRecentTests();
}

function loadRecentTests() {
    const recent = JSON.parse(localStorage.getItem('quick_test_recent') || '[]');
    const container = document.getElementById('recent-tests-list');
    const section = document.getElementById('recent-tests');

    if (recent.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    container.innerHTML = recent.map(test => `
        <div class="metadata-item" style="flex-direction: column; align-items: flex-start; padding: var(--spacing-md); margin-bottom: var(--spacing-sm); background: var(--color-bg-tertiary); border-radius: var(--radius-md);">
            <div style="display: flex; justify-content: space-between; width: 100%; margin-bottom: var(--spacing-xs);">
                <span style="font-weight: 600; color: var(--color-text-primary);">${test.scenario_name}</span>
                <span class="metric-value ${test.overall.toLowerCase()}" style="font-size: 0.875rem;">${test.overall}</span>
            </div>
            <div style="font-size: 0.75rem; color: var(--color-text-secondary);">${test.agent_name}</div>
            <div style="font-size: 0.7rem; color: var(--color-text-muted); margin-top: var(--spacing-xs);">${new Date(test.timestamp).toLocaleString()}</div>
        </div>
    `).join('');
}
