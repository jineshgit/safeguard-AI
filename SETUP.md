# Installation and Setup Guide

## Prerequisites

- Node.js (v16 or higher)
- npm (comes with Node.js)

## Installation

1. **Install Backend Dependencies**:
```bash
cd backend
npm install
```

This will install:
- `express` - Web server framework
- `cors` - Enable cross-origin requests
- `better-sqlite3` - SQLite database
- `dotenv` - Environment configuration
- `nodemon` - Development auto-reload (dev only)

## Running the Application

### Option 1: Run Both Frontend and Backend

1. **Start the Backend Server**:
```bash
cd backend
npm start
```

The backend will start on `http://localhost:3001`

2. **Start the Frontend Server** (in a new terminal):
```bash
cd ..
python -m http.server 8080
```

The frontend will be available at `http://localhost:8080`

3. Open your browser to `http://localhost:8080`

### Option 2: Development Mode (Auto-reload)

```bash
cd backend
npm run dev
```

This uses nodemon to automatically restart the server when files change.

## Verification

1. Check backend health:
   - Open `http://localhost:3001/api/health`
   - Should see: `{"status":"ok","timestamp":"..."}`

2. Check database initialized:
   - Server logs should show:
     ```
     ✅ Evaluator API server running on http://localhost:3001
     📊 Database initialized with 5 scenarios
     👥 Personas loaded: 4
     ```

3. Test the UI:
   - Open `http://localhost:8080`
   - Select a scenario
   - Paste a test response
   - Click "Run Evaluation"
   - Results should appear and save to database

## Features Now Available

✅ **Database Persistence**: All evaluations saved to SQLite
✅ **Persona System**: 4 personas (Neutral, Angry, Confused, Technical)
✅ **Evaluation Pipeline**: Modular validation → context → LLM → metrics
✅ **Enhanced Metrics**: Length, keywords, sentiment, readability, compliance
✅ **API Endpoints**: Full REST API for evaluations
✅ **History Tracking**: View all past evaluations

## Database Location

The SQLite database is created at:
```
backend/data/evaluator.db
```

You can use any SQLite browser to inspect it directly.

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/scenarios` - List scenarios
- `GET /api/personas` - List personas
- `POST /api/evaluate` - Run evaluation
- `GET /api/evaluations` - Get evaluation history
- `GET /api/evaluations/:id` - Get specific evaluation
- `DELETE /api/evaluations/:id` - Delete evaluation
- `GET /api/analytics` - Get analytics/trends
- `POST /api/evaluate/batch` - Batch evaluations

## Troubleshooting

### Backend won't start

- Check Node.js version: `node --version` (should be v16+)
- Try: `cd backend && npm install`
- Check port 3001 is not in use

### Frontend can't connect to backend

- Verify backend is running on port 3001
- Check `api-client.js` has correct URL: `http://localhost:3001/api`
- Check browser console for CORS errors

### Database errors

- Delete `backend/data/evaluator.db` and restart server
- Database will be recreated automatically

## Next Steps

1. View `/history.html` to see evaluation history
2. Check `/analytics.html` for trends and insights (coming soon)
3. Try different personas to see how evaluation changes
4. Use batch evaluation for testing multiple scenarios at once
