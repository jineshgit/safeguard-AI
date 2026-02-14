// API configuration
const API_BASE_URL = window.location.port === '3001' ? '/api' : 'http://localhost:3001/api';

// API helper functions
const api = {
    async evaluate(scenarioId, response, agentName = 'Test Agent', teamOrg = 'Test Team', personaId = null) {
        const res = await fetch(`${API_BASE_URL}/evaluate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                scenario_id: scenarioId,
                response,
                agent_name: agentName,
                team_org: teamOrg,
                persona_id: personaId
            })
        });

        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Evaluation failed');
        }

        return res.json();
    },

    async getEvaluations(filters = {}) {
        const params = new URLSearchParams(filters);
        const res = await fetch(`${API_BASE_URL}/evaluations?${params}`);
        return res.json();
    },

    async getEvaluation(id) {
        const res = await fetch(`${API_BASE_URL}/evaluations/${id}`);
        return res.json();
    },

    async deleteEvaluation(id) {
        const res = await fetch(`${API_BASE_URL}/evaluations/${id}`, {
            method: 'DELETE'
        });
        return res.json();
    },

    async getPersonas() {
        const res = await fetch(`${API_BASE_URL}/personas`);
        return res.json();
    },

    async getAnalytics() {
        const res = await fetch(`${API_BASE_URL}/analytics`);
        return res.json();
    },

    async batchEvaluate(evaluations) {
        const res = await fetch(`${API_BASE_URL}/evaluate/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ evaluations })
        });
        return res.json();
    }
};
