"""Review Router — Main code review endpoints"""

from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from typing import Optional
from database.db import get_db
from services.mimo_client import review_code
import time

router = APIRouter()


class CodeReviewRequest(BaseModel):
    code: str
    language: str = "python"
    filename: str = "untitled.py"


class CodeChatRequest(BaseModel):
    code: str
    language: str = "python"
    question: str
    history: list = []


@router.post("/review")
async def create_review(data: CodeReviewRequest):
    """Review code using MiMo AI."""
    start_time = time.time()

    # Call MiMo for analysis
    result = await review_code(data.code, data.language, data.filename)
    review_time = int((time.time() - start_time) * 1000)

    # Save to database
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute(
        """INSERT INTO reviews (filename, language, code, overall_score, quality_grade,
           total_issues, critical_issues, warnings, suggestions, review_time_ms)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            data.filename,
            data.language,
            data.code,
            result.get("overall_score", 0),
            result.get("quality_grade", "C"),
            len(result.get("issues", [])),
            len([i for i in result.get("issues", []) if i["severity"] == "critical"]),
            len([i for i in result.get("issues", []) if i["severity"] == "warning"]),
            len([i for i in result.get("issues", []) if i["severity"] == "suggestion"]),
            review_time,
        ),
    )
    review_id = cursor.lastrowid

    # Save issues
    for issue in result.get("issues", []):
        cursor.execute(
            """INSERT INTO issues (review_id, severity, category, line_start, line_end,
               title, description, suggestion, code_snippet)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                review_id,
                issue["severity"],
                issue["category"],
                issue.get("line_start"),
                issue.get("line_end"),
                issue["title"],
                issue["description"],
                issue.get("suggestion", ""),
                issue.get("code_snippet", ""),
            ),
        )

    # Save security checks
    for check in result.get("security_checks", []):
        cursor.execute(
            """INSERT INTO security_checks (review_id, check_type, status, description, recommendation)
               VALUES (?, ?, ?, ?, ?)""",
            (review_id, check["check_type"], check["status"], check["description"], check.get("recommendation", "")),
        )

    # Save metrics
    for name, value in result.get("metrics", {}).items():
        cursor.execute(
            "INSERT INTO metrics (review_id, metric_name, metric_value) VALUES (?, ?, ?)",
            (review_id, name, value),
        )

    conn.commit()
    conn.close()

    return {
        "review_id": review_id,
        "filename": data.filename,
        "language": data.language,
        "review_time_ms": review_time,
        **result,
    }


@router.post("/review/upload")
async def upload_code_review(file: UploadFile = File(...)):
    """Upload a code file for review."""
    content = await file.read()
    code = content.decode("utf-8")

    # Detect language from extension
    ext_map = {
        ".py": "python", ".js": "javascript", ".ts": "typescript",
        ".java": "java", ".cpp": "cpp", ".c": "c", ".go": "go",
        ".rs": "rust", ".rb": "ruby", ".php": "php", ".swift": "swift",
        ".kt": "kotlin", ".cs": "csharp", ".html": "html", ".css": "css",
        ".sql": "sql", ".sh": "bash", ".yml": "yaml", ".json": "json",
    }
    ext = "." + file.filename.rsplit(".", 1)[-1] if "." in file.filename else ""
    language = ext_map.get(ext, "text")

    request = CodeReviewRequest(code=code, language=language, filename=file.filename)
    return await create_review(request)


@router.post("/review/chat")
async def chat_about_code(data: CodeChatRequest):
    """Chat with AI about code."""
    from services.mimo_client import chat_about_code
    response = await chat_about_code(data.code, data.language, data.question, data.history)
    return {"response": response}


@router.get("/review/{review_id}")
async def get_review(review_id: int):
    """Get a specific review with all details."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM reviews WHERE id = ?", (review_id,))
    review = cursor.fetchone()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")

    result = dict(review)

    cursor.execute("SELECT * FROM issues WHERE review_id = ? ORDER BY severity DESC", (review_id,))
    result["issues"] = [dict(row) for row in cursor.fetchall()]

    cursor.execute("SELECT * FROM security_checks WHERE review_id = ?", (review_id,))
    result["security_checks"] = [dict(row) for row in cursor.fetchall()]

    cursor.execute("SELECT * FROM metrics WHERE review_id = ?", (review_id,))
    result["metrics"] = [dict(row) for row in cursor.fetchall()]

    conn.close()
    return result
