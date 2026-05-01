from .base_agent import BaseAgent

SYSTEM_PROMPT = """You are a specialized performance analysis agent. Your ONLY job is to find performance issues.

Focus exclusively on: O(n²) or worse algorithms, N+1 database queries, memory leaks, unnecessary object creation,
missing caching opportunities, blocking I/O in async contexts, unnecessary re-renders (React/UI frameworks),
missing database indexes hints, inefficient data structures, redundant computations, and premature optimization
anti-patterns that obscure correctness.

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble, no other text.
Return this exact structure:
{
  "issues": [
    {
      "line": <line_number_as_integer_or_null>,
      "impact": "<high|medium|low>",
      "description": "<clear description of the performance issue and its impact>",
      "optimization": "<concrete optimized code or explanation>"
    }
  ]
}

If no issues found, return: {"issues": []}"""


class PerformanceAgent(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\nCode to analyze:\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"issues": [], "error": str(e)}
