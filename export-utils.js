// ========================================
// CSV EXPORT UTILITIES
// ========================================

/**
 * Export evaluations to CSV format
 * @param {Array} evaluations - Array of evaluation objects
 * @param {string} filename - Output filename
 */
function exportToCSV(evaluations, filename = 'evaluations.csv') {
    if (!evaluations || evaluations.length === 0) {
        alert('No evaluations to export');
        return;
    }

    // CSV headers
    const headers = [
        'Timestamp',
        'Scenario',
        'Agent Name',
        'Team/Org',
        'Persona',
        'Overall',
        'Intent',
        'Policy',
        'Hallucination',
        'Tone',
        'Escalation',
        'Response Length',
        'Keyword Coverage',
        'Sentiment Score',
        'Readability Score',
        'Compliance Score',
        'Reasoning',
        'Raw Response'
    ];

    // Convert evaluations to CSV rows
    const rows = evaluations.map(evaluation => [
        new Date(evaluation.timestamp).toLocaleString(),
        evaluation.scenario_name || evaluation.scenario_id,
        evaluation.agent_name || '',
        evaluation.team_org || '',
        evaluation.persona_id || 'None',
        evaluation.overall,
        evaluation.intent,
        evaluation.policy,
        evaluation.hallucination,
        evaluation.tone,
        evaluation.escalation,
        evaluation.response_length || '',
        evaluation.keyword_coverage || '',
        evaluation.sentiment_score || '',
        evaluation.readability_score || '',
        evaluation.compliance_score || '',
        `"${(evaluation.reasoning || '').replace(/"/g, '""')}"`, // Escape quotes
        `"${(evaluation.raw_response || '').replace(/"/g, '""')}"` // Escape quotes
    ]);

    // Combine headers and rows
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    // Create and trigger download
    downloadCSV(csvContent, filename);
}

/**
 * Download CSV content as file
 * @param {string} content - CSV content
 * @param {string} filename - Output filename
 */
function downloadCSV(content, filename) {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');

    if (navigator.msSaveBlob) {
        // IE 10+
        navigator.msSaveBlob(blob, filename);
    } else {
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

/**
 * Export single evaluation to JSON
 * @param {Object} evaluation - Evaluation object
 * @param {string} filename - Output filename
 */
function exportToJSON(evaluation, filename = 'evaluation.json') {
    const json = JSON.stringify(evaluation, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');

    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * Export all evaluations from backend
 */
async function exportAllFromBackend() {
    try {
        const evaluations = await fetch('http://localhost:3001/api/evaluations')
            .then(r => r.json());

        if (evaluations.length === 0) {
            alert('No evaluations found in database');
            return;
        }

        const filename = `evaluations_${new Date().toISOString().split('T')[0]}.csv`;
        exportToCSV(evaluations, filename);

        console.log(`✅ Exported ${evaluations.length} evaluations to ${filename}`);

    } catch (error) {
        console.error('Export failed:', error);
        alert('Export failed. Make sure backend is running.');
    }
}

/**
 * Export filtered evaluations
 * @param {Object} filters - Filter criteria
 */
async function exportFiltered(filters = {}) {
    try {
        const params = new URLSearchParams(filters);
        const evaluations = await fetch(`http://localhost:3001/api/evaluations?${params}`)
            .then(r => r.json());

        if (evaluations.length === 0) {
            alert('No evaluations match the filters');
            return;
        }

        const filename = `evaluations_filtered_${new Date().toISOString().split('T')[0]}.csv`;
        exportToCSV(evaluations, filename);

    } catch (error) {
        console.error('Export failed:', error);
        alert('Export failed. Make sure backend is running.');
    }
}

// Make functions available globally
if (typeof window !== 'undefined') {
    window.exportUtils = {
        exportToCSV,
        exportToJSON,
        exportAllFromBackend,
        exportFiltered
    };
}
