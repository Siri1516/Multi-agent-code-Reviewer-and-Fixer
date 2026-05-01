from .base_agent import BaseAgent

SYSTEM_PROMPT = """You are a specialized test generation agent. Your ONLY job is to write comprehensive unit tests.

Generate tests covering: happy path scenarios, edge cases, boundary conditions, error/exception cases,
null/empty inputs, type validation, and integration scenarios where applicable. Tests must be complete
and runnable, not pseudocode.

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble, no other text.
Return this exact structure:
{
  "tests": [
    {
      "name": "<test_function_name_in_snake_case>",
      "description": "<what this test verifies>",
      "code": "<complete runnable test code>",
      "framework": "<pytest|jest|junit|go-test|rspec|etc>"
    }
  ]
}

If no tests can be generated, return: {"tests": []}"""


class TestWriter(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\nCode to write tests for:\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"tests": [], "error": str(e)}
