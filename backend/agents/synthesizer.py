import os
import json
import re
import anthropic

SYSTEM_PROMPT = """You are a senior engineering lead synthesizing a multi-agent code review.
You receive findings from 5 specialized agents and must produce a single unified report.

Your tasks:
1. Merge all findings, removing exact duplicates (same line, same root issue)
2. Sort all findings by severity: critical first, then high, medium, low
3. Write a concise executive summary paragraph covering the key themes
4. Calculate an overall code health score 0-100 (100 = perfect, penalize heavily for critical/high issues)
5. Count critical-severity findings across all categories
6. Pass through all generated tests unchanged in generated_tests array

Score guidance: start at 100, subtract ~30 per critical, ~15 per high, ~7 per medium, ~2 per low issue.
Cap minimum at 5. Cap maximum at 95 (no code is perfect).

You MUST return ONLY valid JSON with no markdown fences, no explanation, no preamble whatsoever.
Return this exact structure:
{
  "summary": "<executive summary paragraph, 2-4 sentences>",
  "overall_score": <integer 0-100>,
  "critical_count": <integer>,
  "findings": [
    {
      "category": "<bug|security|performance|refactor>",
      "line": <integer_or_null>,
      "severity": "<critical|high|medium|low>",
      "type": "<specific type string>",
      "description": "<clear description>",
      "fix": "<fix or improvement code/explanation>"
    }
  ],
  "generated_tests": [
    {
      "name": "<test name>",
      "description": "<what it tests>",
      "code": "<complete test code>",
      "framework": "<framework name>"
    }
  ],
  "metrics": {
    "bugs": <integer>,
    "security_issues": <integer>,
    "performance_issues": <integer>,
    "refactor_suggestions": <integer>
  }
}"""


class Synthesizer:
    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        self.model = os.getenv("CLAUDE_MODEL", "claude-opus-4-7")

    async def synthesize(
        self,
        bugs: dict,
        refactor: dict,
        tests: dict,
        security: dict,
        performance: dict,
        code: str,
        language: str,
    ) -> dict:
        combined_input = f"""Code Language: {language}

Original Code:
```{language}
{code}
```

=== BUG DETECTOR FINDINGS ===
{json.dumps(bugs, indent=2)}

=== SECURITY AUDITOR FINDINGS ===
{json.dumps(security, indent=2)}

=== PERFORMANCE ANALYZER FINDINGS ===
{json.dumps(performance, indent=2)}

=== REFACTORING SUGGESTIONS ===
{json.dumps(refactor, indent=2)}

=== GENERATED TESTS ===
{json.dumps(tests, indent=2)}

Synthesize all findings into the required JSON report format. Return ONLY the JSON object."""

        try:
            response = await self.client.messages.create(
                model=self.model,
                max_tokens=8192,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": combined_input}],
            )
            text = response.content[0].text.strip()
            try:
                return json.loads(text)
            except json.JSONDecodeError:
                match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
                if match:
                    return json.loads(match.group(1).strip())
                raise ValueError(f"Synthesizer JSON parse failed: {text[:300]}")
        except Exception as e:
            return {
                "summary": f"Code analysis complete. Individual agent results are available but synthesis encountered an error: {str(e)}",
                "overall_score": 50,
                "critical_count": len([b for b in bugs.get("bugs", []) if b.get("severity") == "critical"])
                + len([v for v in security.get("vulnerabilities", []) if v.get("severity") == "critical"]),
                "findings": [],
                "generated_tests": tests.get("tests", []),
                "metrics": {
                    "bugs": len(bugs.get("bugs", [])),
                    "security_issues": len(security.get("vulnerabilities", [])),
                    "performance_issues": len(performance.get("issues", [])),
                    "refactor_suggestions": len(refactor.get("suggestions", [])),
                },
            }
