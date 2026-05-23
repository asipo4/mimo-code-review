"""Analyze Router — Code analysis utilities"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.mimo_client import explain_issue, suggest_fix

router = APIRouter()


class ExplainRequest(BaseModel):
    issue: dict
    code: str


class SuggestRequest(BaseModel):
    issue: dict
    code: str
    language: str = "python"


@router.post("/analyze/explain")
async def explain_code_issue(data: ExplainRequest):
    """Get detailed explanation of a code issue."""
    explanation = await explain_issue(data.issue, data.code)
    return {"explanation": explanation}


@router.post("/analyze/suggest")
async def suggest_code_fix(data: SuggestRequest):
    """Get a suggested fix for a code issue."""
    suggestion = await suggest_fix(data.issue, data.code, data.language)
    return {"suggestion": suggestion}


@router.get("/analyze/languages")
async def supported_languages():
    """Get list of supported programming languages."""
    return {
        "languages": [
            {"name": "Python", "ext": ".py", "icon": "🐍"},
            {"name": "JavaScript", "ext": ".js", "icon": "📜"},
            {"name": "TypeScript", "ext": ".ts", "icon": "🔷"},
            {"name": "Java", "ext": ".java", "icon": "☕"},
            {"name": "C++", "ext": ".cpp", "icon": "⚡"},
            {"name": "C", "ext": ".c", "icon": "🔧"},
            {"name": "Go", "ext": ".go", "icon": "🐹"},
            {"name": "Rust", "ext": ".rs", "icon": "🦀"},
            {"name": "Ruby", "ext": ".rb", "icon": "💎"},
            {"name": "PHP", "ext": ".php", "icon": "🐘"},
            {"name": "Swift", "ext": ".swift", "icon": "🍎"},
            {"name": "Kotlin", "ext": ".kt", "icon": "🟣"},
            {"name": "C#", "ext": ".cs", "icon": "🟢"},
            {"name": "HTML", "ext": ".html", "icon": "🌐"},
            {"name": "CSS", "ext": ".css", "icon": "🎨"},
            {"name": "SQL", "ext": ".sql", "icon": "🗃️"},
            {"name": "Bash", "ext": ".sh", "icon": "💻"},
            {"name": "YAML", "ext": ".yml", "icon": "📋"},
            {"name": "JSON", "ext": ".json", "icon": "📦"},
        ]
    }
