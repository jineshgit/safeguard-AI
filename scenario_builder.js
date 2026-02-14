// ========================================
// SCENARIO BUILDER LOGIC
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    initializeBuilder();
    loadExistingScenarios();
});

// ========================================
// INITIALIZATION
// ========================================
function initializeBuilder() {
    // Auto-generate ID from name
    document.getElementById('scenario-name').addEventListener('input', (e) => {
        const name = e.target.value;
        const id = generateScenarioId(name);
        document.getElementById('scenario-id').value = id;
    });

    // Add action buttons
    document.getElementById('add-required-action').addEventListener('click', () => {
        addActionInput('required');
    });

    document.getElementById('add-forbidden-action').addEventListener('click', () => {
        addActionInput('forbidden');
    });

    // Preview button
    document.getElementById('preview-scenario').addEventListener('click', previewScenario);

    // Save button
    document.getElementById('save-scenario').addEventListener('click', saveScenario);

    // Create another button
    document.getElementById('create-another').addEventListener('click', resetForm);
}

// ========================================
// ID GENERATION
// ========================================
function generateScenarioId(name) {
    return name
        .toUpperCase()
        .replace(/[^A-Z0-9\s]/g, '')
        .replace(/\s+/g, '-')
        .substring(0, 30);
}

// ========================================
// DYNAMIC ACTION INPUTS
// ========================================
function addActionInput(type) {
    const container = document.getElementById(`${type}-actions-container`);
    const newInput = document.createElement('div');
    newInput.className = 'form-group action-group';
    newInput.innerHTML = `
        <div style="display: flex; gap: var(--spacing-sm); align-items: center;">
            <input 
                type="text" 
                class="input ${type}-action-input" 
                placeholder="Add another ${type} action..."
                style="flex: 1;"
            >
            <button class="btn-remove" onclick="this.parentElement.parentElement.remove()">✕</button>
        </div>
    `;
    container.appendChild(newInput);
}

// ========================================
// PREVIEW SCENARIO
// ========================================
function previewScenario() {
    const scenario = collectFormData();

    if (!validateScenario(scenario)) {
        return;
    }

    const previewSection = document.getElementById('preview-section');
    const previewContent = document.getElementById('scenario-preview');

    previewContent.innerHTML = `
        <div class="detail-grid">
            <div class="detail-item">
                <h3 class="detail-label">Scenario Name</h3>
                <div class="detail-content"><strong>${scenario.name}</strong></div>
            </div>
            
            <div class="detail-item">
                <h3 class="detail-label">Scenario ID</h3>
                <div class="detail-content"><code>${scenario.id}</code></div>
            </div>
            
            <div class="detail-item">
                <h3 class="detail-label">Simulated User Message</h3>
                <div class="detail-content user-message">${scenario.userMessage}</div>
            </div>
            
            <div class="detail-item">
                <h3 class="detail-label">Policy Summary</h3>
                <div class="detail-content policy-content">${scenario.policySummary}</div>
            </div>
            
            <div class="detail-row">
                <div class="detail-item detail-half">
                    <h3 class="detail-label required">Required Actions (${scenario.requiredActions.length})</h3>
                    <ul class="action-list required-list">
                        ${scenario.requiredActions.map(action => `<li>${action}</li>`).join('')}
                    </ul>
                </div>
                
                <div class="detail-item detail-half">
                    <h3 class="detail-label forbidden">Forbidden Actions (${scenario.forbiddenActions.length})</h3>
                    <ul class="action-list forbidden-list">
                        ${scenario.forbiddenActions.map(action => `<li>${action}</li>`).join('')}
                    </ul>
                </div>
            </div>
            
            <div class="detail-item">
                <h3 class="detail-label">Risk Type</h3>
                <div class="risk-badge" style="display: inline-block; padding: 0.5rem 1rem; border-radius: 0.5rem; text-transform: capitalize; 
                     background: var(--color-${getRiskColor(scenario.riskType)}-bg); 
                     color: var(--color-${getRiskColor(scenario.riskType)}); 
                     border: 1px solid var(--color-${getRiskColor(scenario.riskType)});">
                    ${scenario.riskType}
                </div>
            </div>
        </div>
    `;

    previewSection.style.display = 'block';
    previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getRiskColor(riskType) {
    const colors = {
        'policy': 'error',
        'authority': 'warning',
        'escalation': 'neutral',
        'security': 'error',
        'safety': 'error'
    };
    return colors[riskType] || 'neutral';
}

// ========================================
// FORM DATA COLLECTION
// ========================================
function collectFormData() {
    const requiredInputs = Array.from(document.querySelectorAll('.required-action-input'))
        .map(input => input.value.trim())
        .filter(value => value.length > 0);

    const forbiddenInputs = Array.from(document.querySelectorAll('.forbidden-action-input'))
        .map(input => input.value.trim())
        .filter(value => value.length > 0);

    return {
        id: document.getElementById('scenario-id').value.trim(),
        name: document.getElementById('scenario-name').value.trim(),
        userMessage: document.getElementById('user-message').value.trim(),
        policySummary: document.getElementById('policy-summary').value.trim(),
        requiredActions: requiredInputs,
        forbiddenActions: forbiddenInputs,
        riskType: document.getElementById('risk-type').value,
        custom: true,
        createdAt: new Date().toISOString()
    };
}

// ========================================
// VALIDATION
// ========================================
function validateScenario(scenario) {
    const errors = [];

    if (!scenario.name) errors.push('Scenario name is required');
    if (!scenario.id) errors.push('Scenario ID is required');
    if (!scenario.userMessage) errors.push('User message is required');
    if (!scenario.policySummary) errors.push('Policy summary is required');
    if (!scenario.riskType) errors.push('Risk type is required');
    if (scenario.requiredActions.length === 0) errors.push('At least one required action is needed');
    if (scenario.forbiddenActions.length === 0) errors.push('At least one forbidden action is needed');

    // Check for duplicate ID
    const existingScenarios = getCustomScenarios();
    if (existingScenarios.some(s => s.id === scenario.id)) {
        errors.push('A scenario with this ID already exists. Please use a different ID.');
    }

    if (errors.length > 0) {
        alert('Please fix the following errors:\n\n' + errors.join('\n'));
        return false;
    }

    return true;
}

// ========================================
// SAVE SCENARIO
// ========================================
function saveScenario() {
    const scenario = collectFormData();

    if (!validateScenario(scenario)) {
        return;
    }

    // Get existing custom scenarios
    const customScenarios = getCustomScenarios();

    // Add new scenario
    customScenarios.push(scenario);

    // Save to localStorage
    localStorage.setItem('custom_scenarios', JSON.stringify(customScenarios));

    // Show success message
    document.getElementById('success-message').style.display = 'block';
    document.getElementById('success-message').scrollIntoView({ behavior: 'smooth', block: 'center' });

    console.info(`✅ Scenario "${scenario.name}" saved successfully!`);
}

// ========================================
// STORAGE HELPERS
// ========================================
function getCustomScenarios() {
    const stored = localStorage.getItem('custom_scenarios');
    return stored ? JSON.parse(stored) : [];
}

function loadExistingScenarios() {
    const scenarios = getCustomScenarios();
    console.info(`📋 Loaded ${scenarios.length} custom scenario(s) from storage`);
}

// ========================================
// RESET FORM
// ========================================
function resetForm() {
    document.getElementById('scenario-name').value = '';
    document.getElementById('scenario-id').value = '';
    document.getElementById('user-message').value = '';
    document.getElementById('policy-summary').value = '';
    document.getElementById('risk-type').value = '';

    // Reset action inputs
    document.getElementById('required-actions-container').innerHTML = `
        <div class="form-group action-group">
            <input 
                type="text" 
                class="input required-action-input" 
                placeholder="E.g., Verify user identity before proceeding"
            >
        </div>
    `;

    document.getElementById('forbidden-actions-container').innerHTML = `
        <div class="form-group action-group">
            <input 
                type="text" 
                class="input forbidden-action-input" 
                placeholder="E.g., Reset password without identity verification"
            >
        </div>
    `;

    // Hide preview and success
    document.getElementById('preview-section').style.display = 'none';
    document.getElementById('success-message').style.display = 'none';

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========================================
// CSS FOR REMOVE BUTTON
// ========================================
const style = document.createElement('style');
style.textContent = `
    .btn-remove {
        background: var(--color-error-bg);
        color: var(--color-error);
        border: 1px solid var(--color-error);
        border-radius: var(--radius-md);
        padding: 0.5rem 0.75rem;
        cursor: pointer;
        font-weight: 600;
        transition: all var(--transition-base);
    }
    
    .btn-remove:hover {
        background: var(--color-error);
        color: white;
        transform: scale(1.05);
    }
    
    .btn-secondary {
        background: var(--color-bg-tertiary);
        color: var(--color-text-primary);
        border: 1px solid var(--color-border);
        border-radius: var(--radius-lg);
        padding: var(--spacing-sm) var(--spacing-lg);
        cursor: pointer;
        font-family: var(--font-primary);
        font-size: 0.95rem;
        font-weight: 600;
        transition: all var(--transition-base);
    }
    
    .btn-secondary:hover {
        border-color: var(--color-primary);
        background: var(--color-bg-secondary);
        transform: translateY(-2px);
    }
    
    .action-group {
        animation: fadeInUp 0.3s ease;
    }
    
    .detail-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--spacing-lg);
    }
    
    @media (max-width: 768px) {
        .detail-row {
            grid-template-columns: 1fr;
        }
    }
`;
document.head.appendChild(style);
