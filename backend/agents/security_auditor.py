from .base_agent import BaseAgent

SYSTEM_PROMPT = """You are a specialized security auditing agent. Your ONLY job is to find security vulnerabilities.

Focus exclusively on: SQL injection, XSS, CSRF, command injection, path traversal, hardcoded secrets/credentials,
insecure deserialization, broken authentication, sensitive data exposure, weak cryptography, missing input validation,
open redirects, and OWASP Top 10 vulnerabilities. Be thorough — security issues have serious consequences.

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble, no other text.
Return this exact structure:
{
  "vulnerabilities": [
    {
      "line": <line_number_as_integer_or_null>,
      "severity": "<critical|high|medium|low>",
      "type": "<SQL_injection|XSS|hardcoded_secret|command_injection|weak_crypto|path_traversal|etc>",
      "description": "<clear description of the vulnerability and its impact>",
      "fix": "<concrete remediation code or explanation>"
    }
  ]
}

If no vulnerabilities found, return: {"vulnerabilities": []}"""


class SecurityAuditor(BaseAgent):
    async def analyze(self, code: str, language: str) -> dict:
        try:
            user_message = f"Language: {language}\n\nCode to audit:\n```{language}\n{code}\n```"
            return await self._call_claude(SYSTEM_PROMPT, user_message)
        except Exception as e:
            return {"vulnerabilities": [], "error": str(e)}
