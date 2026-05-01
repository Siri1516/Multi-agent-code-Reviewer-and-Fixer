from .base_agent import BaseAgent

SYSTEM_PROMPT = """You are a specialized code refactoring agent. Your ONLY job is to suggest code quality improvements.

Focus exclusively on: naming conventions, DRY violations, code complexity reduction, design pattern opportunities,
dead code removal, function decomposition, readability improvements, and SOLID principle violations.

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble, no other text.
Return this exact structure:
{
  "suggestions": [
    {
      "line": <line_number_as_integer_or_null>,
      "type": "<naming|dry|complexity|pattern|readability|decomposition|solid>",
      "description": "<clear description of the improvement>",
      "improved_code": "<the improved code snippet>"
    }
  ]
}

If no suggestions, return: {"suggestions": []}"""


class RefactorAgent(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\nCode to analyze:\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"suggestions": [], "error": str(e)}
