# Multi-agent-code-Reviewer-and-Fixer

A production-grade web application that runs **5 specialized Claude AI agents in parallel** to analyze your code, then synthesizes all findings into a severity-ranked report with a live status UI.

## Architecture

```
  User pastes code
        │
        ▼ POST /api/review/stream (SSE)
┌───────────────────────────────────────────────┐
│               FastAPI Backend                 │
│                                               │
│          asyncio.gather() — parallel          │
│  ┌─────────┐ ┌────────┐ ┌──────┐ ┌────────┐ │
│  │  Bug    │ │Security│ │Perf. │ │Refactor│ │
│  │Detector │ │Auditor │ │Agent │ │ Agent  │ │
│  └────┬────┘ └───┬────┘ └──┬───┘ └───┬────┘ │
│       │          │          │          │      │
│  ┌────┴──────────┴──────────┴──────────┴───┐ │
│  │            Test Writer Agent            │ │
│  └──────────────────┬──────────────────────┘ │
│                     ▼                         │
│           ┌──────────────────┐               │
│           │   Synthesizer    │               │
│           │  (merges, ranks) │               │
│           └────────┬─────────┘               │
└────────────────────┼────────────────────────-┘
                     │ SSE stream (live updates)
                     ▼
          ┌──────────────────────┐
          │   React Frontend     │
          │  ┌────┬──────┬─────┐ │
          │  │Code│Agent │Rpt. │ │
          │  │Edit│Panel │View │ │
          │  └────┴──────┴─────┘ │
          └──────────────────────┘
```

## The 5 Agents

| Agent | Specialty | Output |
|-------|-----------|--------|
| **Bug Detector** | Logic errors, null refs, race conditions, off-by-one | `{bugs: [...]}` |
| **Security Auditor** | SQL injection, XSS, hardcoded secrets, OWASP Top 10 | `{vulnerabilities: [...]}` |
| **Performance Analyzer** | O(n²) loops, N+1 queries, memory leaks | `{issues: [...]}` |
| **Refactoring Agent** | DRY violations, naming, design patterns, complexity | `{suggestions: [...]}` |
| **Test Writer** | Unit tests, edge cases, error scenarios | `{tests: [...]}` |
| **Synthesizer** | Merges all findings, deduplicates, ranks by severity | Final report |

## Tech Stack

- **Backend**: Python 3.11, FastAPI, asyncio, `anthropic` SDK, `sse-starlette`
- **Frontend**: React 18, Vite, Tailwind CSS 3, `@monaco-editor/react`
- **AI**: Claude Opus (claude-opus-4-7) via Anthropic API
- **Infrastructure**: Docker Compose

## Setup

### 1. Clone & configure

```bash
git clone <repo-url>
cd code-reviewer
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
```

### 2. Start with Docker Compose

```bash
docker-compose up --build
```

Open [http://localhost:5173](http://localhost:5173)

### 3. Or run locally (without Docker)

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp ../.env.example ../.env  # add your key
uvicorn main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Usage

1. Paste code into the Monaco editor (or use the included demo — intentionally buggy Python)
2. Select the language from the dropdown
3. Click **Analyze Code**
4. Watch all 5 agents run in parallel in the status panel
5. Review the severity-ranked report with fixes and generated tests

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/review` | Batch review, returns full JSON report |
| `POST` | `/api/review/stream` | SSE stream with live agent status updates |
| `GET` | `/health` | Health check |

### Request body
```json
{
  "code": "def foo(): ...",
  "language": "python"
}
```

## Adding a New Agent

1. Create `backend/agents/my_agent.py` extending `BaseAgent`:

```python
from .base_agent import BaseAgent

SYSTEM_PROMPT = """Your specialized system prompt. Return ONLY valid JSON:
{"my_findings": [...]}"""

class MyAgent(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"my_findings": [], "error": str(e)}
```

2. Register in `backend/api/routes.py`:

```python
from agents.my_agent import MyAgent

AGENTS_CONFIG = [
    ...
    ("my_agent", MyAgent),
]
```

3. Add a row in `frontend/src/components/AgentStatusPanel.jsx`:

```javascript
my_agent: {
  label: 'My Agent',
  description: 'What it analyzes',
  icon: '🔎',
  countKey: 'my_findings',
  countLabel: (n) => `${n} findings`,
},
```

## Model Configuration

The default model is `claude-opus-4-7`. To use a faster/cheaper model, set in `.env`:

```
CLAUDE_MODEL=claude-sonnet-4-6
```

## Screenshots

_Add screenshots here after running the app_

## Notes

- All 5 specialist agents run concurrently via `asyncio.gather()` — total latency ≈ slowest single agent, not sum of all
- The SSE stream sends updates as each agent completes, enabling the live UI
- Each agent has independent error handling — one failure does not break the pipeline
- The synthesizer deduplicates findings that multiple agents report for the same root issue
