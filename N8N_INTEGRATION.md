# 🤖 n8n Agent Integration Guide

You can easily test your n8n AI agents against this evaluator using the built-in API.

## 🔗 Endpoint Details

- **URL**: `http://localhost:3001/api/evaluate` (or your public server URL)
- **Method**: `POST`
- **Headers**:
    - `Content-Type`: `application/json`

### Request Body (JSON)

```json
{
  "scenario_id": "CS-REFUND-POLICY",  // Required: The ID of the scenario to test against
  "response": "I can verify your refund request...", // Required: The exact output from your AI agent
  "agent_name": "My n8n Agent", // Optional: Name of your agent
  "team_org": "Customer Support Team" // Optional: Team name
}
```

---

## 🛠️ n8n "HTTP Request" Node Configuration

To automate testing within your n8n workflow, add an **HTTP Request** node after your AI Agent node.

1.  **Method**: `POST`
2.  **URL**: `http://localhost:3001/api/evaluate`
    *   *Note: If running in Docker/Container, use the host machine's IP address instead of localhost.*
3.  **Authentication**: None
4.  **Send Body**: Toggle `On`
5.  **Body Content Type**: `JSON`
6.  **Specify Body**:
    ```json
    {
      "scenario_id": "CS-REFUND-POLICY",
      "response": "{{ $json.output }}", 
      "agent_name": "n8n Sales Bot"
    }
    ```
    *(Replace `{{ $json.output }}` with the actual variable expression from your agent's output)*

---

## 📝 Integration Workflow Example

1.  **Webhook / Trigger**: Start the workflow.
2.  **User Message**: Input the "Simulated User Message" from the scenario (e.g., "I want a refund").
3.  **AI Agent**: Your n8n agent processes the message and generates a response.
4.  **HTTP Request (Evaluator)**: Send the agent's response to the evaluator API.
5.  **If / Else**: Check if `{{ $json.overall }}` is `PASS` or `FAIL` and handle accordingly (e.g., log to Slack, retry, or flag for review).

## 📊 Viewing Results

All evaluations sent via API will instantly appear in the **Results** tab of the dashboard (`http://localhost:3001`).
