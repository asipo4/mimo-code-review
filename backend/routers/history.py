"""History Router — Review history management"""

from fastapi import APIRouter, HTTPException
from database.db import get_db

router = APIRouter()


@router.get("/history")
async def list_reviews(limit: int = 20, offset: int = 0):
    """List all code reviews."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """SELECT id, filename, language, overall_score, quality_grade,
           total_issues, critical_issues, warnings, suggestions, review_time_ms, created_at
           FROM reviews ORDER BY created_at DESC LIMIT ? OFFSET ?""",
        (limit, offset),
    )
    reviews = [dict(row) for row in cursor.fetchall()]

    cursor.execute("SELECT COUNT(*) as count FROM reviews")
    total = cursor.fetchone()["count"]

    conn.close()
    return {"reviews": reviews, "total": total, "limit": limit, "offset": offset}


@router.delete("/history/{review_id}")
async def delete_review(review_id: int):
    """Delete a review and all related data."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reviews WHERE id = ?", (review_id,))
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    conn.commit()
    conn.close()
    return {"deleted": True, "id": review_id}


@router.delete("/history")
async def clear_history():
    """Clear all review history."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reviews")
    count = cursor.rowcount
    conn.commit()
    conn.close()
    return {"deleted": True, "count": count}
