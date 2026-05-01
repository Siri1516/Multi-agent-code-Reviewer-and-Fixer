from .base_agent import BaseAgent

SYSTEM_PROMPT = """You are a specialized bug detection agent. Your ONLY job is to find bugs in code.

Focus exclusively on: logic errors, null/undefined references, unhandled exceptions, off-by-one errors,
race conditions, incorrect variable usage, infinite loops, type mismatches, resource leaks, and similar defects.

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble, no other text.
Return this exact structure:
{
  "bugs": [
    {
      "line": <line_number_as_integer_or_null>,
      "severity": "<critical|high|medium|low>",
      "description": "<clear description of the bug>",
      "fix": "<concrete code fix or explanation>"
    }
  ]
}

If no bugs found, return: {"bugs": []}"""


class BugDetector(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\nCode to analyze:\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"bugs": [], "error": str(e)}
