import asyncio
import json
from fastapi import APIRouter
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from agents.bug_detector import BugDetector
from agents.refactor_agent import RefactorAgent
from agents.test_writer import TestWriter
from agents.security_auditor import SecurityAuditor
from agents.performance_agent import PerformanceAgent
from agents.synthesizer import Synthesizer

router = APIRouter()

AGENTS_CONFIG = [
    ("bug_detector", BugDetector),
    ("security", SecurityAuditor),
    ("performance", PerformanceAgent),
    ("refactor", RefactorAgent),
    ("test_writer", TestWriter),
]


class CodeReviewRequest(BaseModel):
    code: str
    language: str = "python"


@router.post("/api/review")
async def review_code(request: CodeReviewRequest):
    agents = [(name, cls()) for name, cls in AGENTS_CONFIG]
    results_list = await asyncio.gather(
        *[agent.analyze(request.code, request.language) for _, agent in agents]
    )
    results = {name: result for (name, _), result in zip(agents, results_list)}

    synthesizer = Synthesizer()
    report = await synthesizer.synthesize(
        bugs=results.get("bug_detector", {"bugs": []}),
        refactor=results.get("refactor", {"suggestions": []}),
        tests=results.get("test_writer", {"tests": []}),
        security=results.get("security", {"vulnerabilities": []}),
        performance=results.get("performance", {"issues": []}),
        code=request.code,
        language=request.language,
    )
    return report


@router.post("/api/review/stream")
async def review_stream(request: CodeReviewRequest):
    async def event_generator():
        synthesizer = Synthesizer()
        queue: asyncio.Queue = asyncio.Queue()

        async def run_and_queue(name: str, agent_cls):
            agent = agent_cls()
            try:
                result = await agent.analyze(request.code, request.language)
                await queue.put((name, "complete", result))
            except Exception as e:
                await queue.put((name, "error", {"error": str(e)}))

        # Signal all agents as starting
        for name, _ in AGENTS_CONFIG:
            yield {"data": json.dumps({"agent": name, "status": "running"})}

        # Launch all agent tasks concurrently
        tasks = [
            asyncio.create_task(run_and_queue(name, cls))
            for name, cls in AGENTS_CONFIG
        ]

        # Stream results as each agent completes
        agent_results: dict = {}
        for _ in range(len(AGENTS_CONFIG)):
            name, status, result = await queue.get()
            agent_results[name] = result
            yield {
                "data": json.dumps(
                    {"agent": name, "status": status, "result": result}
                )
            }

        # Ensure all tasks are done before synthesis
        await asyncio.gather(*tasks, return_exceptions=True)

        # Run the synthesizer
        yield {"data": json.dumps({"agent": "synthesizer", "status": "running"})}

        report = await synthesizer.synthesize(
            bugs=agent_results.get("bug_detector", {"bugs": []}),
            refactor=agent_results.get("refactor", {"suggestions": []}),
            tests=agent_results.get("test_writer", {"tests": []}),
            security=agent_results.get("security", {"vulnerabilities": []}),
            performance=agent_results.get("performance", {"issues": []}),
            code=request.code,
            language=request.language,
        )

        yield {
            "data": json.dumps(
                {"agent": "synthesizer", "status": "complete", "result": report}
            )
        }
        yield {"data": json.dumps({"type": "done", "report": report})}

    return EventSourceResponse(event_generator())
