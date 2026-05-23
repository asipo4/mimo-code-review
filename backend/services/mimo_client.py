"""MiMo V2.5 API Client for Code Review Agent"""

import httpx
import json
import re
import os
from typing import Optional

MIMO_API_KEY = os.getenv("MIMO_API_KEY", "tp-seapt2fasaj2qlkii4tjqryuigtuj6tj59d721nkjvl5zdus")
MIMO_BASE_URL = os.getenv("MIMO_BASE_URL", "https://token-plan-sgp.xiaomimimo.com/v1")
MIMO_MODEL = os.getenv("MIMO_MODEL", "mimo-v2.5-pro")

SYSTEM_PROMPT = """You are MiMo Code Review Agent, an expert AI code reviewer.
Your role is to analyze code and provide detailed, actionable feedback.

When reviewing code, always return a JSON object with this EXACT structure:
{
  "overall_score": 85,
  "quality_grade": "B+",
  "summary": "Brief summary of the code quality",
  "metrics": {
    "readability": 80,
    "maintainability": 75,
    "performance": 85,
    "security": 70,
    "test_coverage": 60
  },
  "issues": [
    {
      "severity": "critical|warning|info|suggestion",
      "category": "bug|security|performance|style|maintainability|documentation",
      "line_start": 10,
      "line_end": 15,
      "title": "Short title",
      "description": "Detailed description of the issue",
      "suggestion": "How to fix it",
      "code_snippet": "problematic code"
    }
  ],
  "security_checks": [
    {
      "check_type": "sql_injection|xss|auth|input_validation|data_exposure|dependency",
      "status": "pass|fail|warning",
      "description": "What was checked",
      "recommendation": "How to improve"
    }
  ],
  "strengths": ["What's good about the code"],
  "improvements": ["Top improvements to make"]
}

Be thorough but fair. Focus on real issues, not nitpicking.
Always provide specific line numbers and code snippets when possible."""


async def mimo_chat(
    prompt: str,
    system: str = SYSTEM_PROMPT,
    temperature: float = 0.3,
    max_tokens: int = 4000,
) -> str:
    """Send a chat completion request to MiMo API."""
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{MIMO_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {MIMO_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": MIMO_MODEL,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
                "temperature": temperature,
                "max_tokens": max_tokens,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


async def review_code(code: str, language: str, filename: str = "untitled") -> dict:
    """Review code and return structured analysis."""
    prompt = f"""Review this {language} code from file "{filename}" and provide a comprehensive analysis.

```{language}
{code}
```

Analyze:
1. Overall code quality (score 0-100)
2. Bugs and potential issues
3. Security vulnerabilities
4. Performance problems
5. Code style and best practices
6. Documentation quality
7. Maintainability concerns

Return ONLY the JSON object, no other text."""

    response = await mimo_chat(prompt, temperature=0.3, max_tokens=4000)
    return _extract_json(response)


async def explain_issue(issue: dict, code: str) -> str:
    """Get a detailed explanation of a code issue."""
    prompt = f"""Explain this code issue in detail:

Issue: {issue['title']}
Severity: {issue['severity']}
Category: {issue['category']}
Description: {issue['description']}

Related code:
```
{code}
```

Explain:
1. Why this is a problem
2. What could go wrong
3. How to fix it properly
4. Best practices to follow

Use clear, educational language."""

    return await mimo_chat(prompt, temperature=0.5, max_tokens=2000)


async def suggest_fix(issue: dict, code: str, language: str) -> str:
    """Suggest a fix for a code issue."""
    prompt = f"""Provide a concrete fix for this {language} code issue:

Issue: {issue['title']}
Description: {issue['description']}
Suggestion: {issue.get('suggestion', 'N/A')}

Original code:
```{language}
{code}
```

Provide:
1. The fixed code (with ```{language} code block)
2. Explanation of what was changed
3. Why the fix works"""

    return await mimo_chat(prompt, temperature=0.3, max_tokens=2000)


async def chat_about_code(code: str, language: str, question: str, history: list = None) -> str:
    """Answer questions about code."""
    context = ""
    if history:
        for entry in history[-5:]:
            context += f"\nUser: {entry['user']}\nAssistant: {entry['assistant']}\n"

    prompt = f"""Answer this question about the following {language} code:

Code:
```{language}
{code}
```

Previous conversation:{context}

Question: {question}

Provide a clear, helpful answer."""

    return await mimo_chat(prompt, temperature=0.5, max_tokens=2000)


def _extract_json(text: str) -> dict:
    """Extract JSON from AI response text."""
    json_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if json_match:
        text = json_match.group(1).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            return json.loads(text[start : end + 1])
        except json.JSONDecodeError:
            pass

    raise ValueError(f"Could not extract JSON from response: {text[:200]}...")
