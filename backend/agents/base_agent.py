import os
import json
import re
import anthropic
from abc import ABC, abstractmethod


class BaseAgent(ABC):
    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        self.model = os.getenv("CLAUDE_MODEL", "claude-opus-4-7")

    @abstractmethod
    async def analyze(self, code: str, language: str) -> dict:
        pass

    async def _call_claude(self, system_prompt: str, user_message: str) -> dict:
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=4096,
            system=system_prompt,
            messages=[{"role": "user", "content": user_message}],
        )
        text = response.content[0].text.strip()
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            match = re.search(r"```(?:json)?\s*([\s\S]*?)\s*```", text)
            if match:
                return json.loads(match.group(1).strip())
            raise ValueError(f"Could not parse JSON response: {text[:300]}")
