"""Stats Router — Review statistics and analytics"""

from fastapi import APIRouter
from database.db import get_db

router = APIRouter()


@router.get("/stats")
async def get_stats():
    """Get overall review statistics."""
    conn = get_db()
    cursor = conn.cursor()

    # Total reviews
    cursor.execute("SELECT COUNT(*) as count FROM reviews")
    total_reviews = cursor.fetchone()["count"]

    # Average score
    cursor.execute("SELECT AVG(overall_score) as avg_score FROM reviews")
    avg_score = cursor.fetchone()["avg_score"] or 0

    # Total issues found
    cursor.execute("SELECT COUNT(*) as count FROM issues")
    total_issues = cursor.fetchone()["count"]

    # Issues by severity
    cursor.execute("""
        SELECT severity, COUNT(*) as count
        FROM issues GROUP BY severity
    """)
    severity_counts = {row["severity"]: row["count"] for row in cursor.fetchall()}

    # Issues by category
    cursor.execute("""
        SELECT category, COUNT(*) as count
        FROM issues GROUP BY category
        ORDER BY count DESC
    """)
    category_counts = [{"category": row["category"], "count": row["count"]} for row in cursor.fetchall()]

    # Languages reviewed
    cursor.execute("""
        SELECT language, COUNT(*) as count, AVG(overall_score) as avg_score
        FROM reviews GROUP BY language
        ORDER BY count DESC
    """)
    languages = [dict(row) for row in cursor.fetchall()]

    # Security check summary
    cursor.execute("""
        SELECT status, COUNT(*) as count
        FROM security_checks GROUP BY status
    """)
    security_summary = {row["status"]: row["count"] for row in cursor.fetchall()}

    # Recent reviews
    cursor.execute("""
        SELECT id, filename, language, overall_score, quality_grade, created_at
        FROM reviews ORDER BY created_at DESC LIMIT 5
    """)
    recent = [dict(row) for row in cursor.fetchall()]

    conn.close()

    return {
        "total_reviews": total_reviews,
        "average_score": round(avg_score, 1),
        "total_issues": total_issues,
        "severity_breakdown": severity_counts,
        "category_breakdown": category_counts,
        "languages": languages,
        "security_summary": security_summary,
        "recent_reviews": recent,
    }


@router.get("/stats/trends")
async def get_trends():
    """Get review trends over time."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT DATE(created_at) as day,
               COUNT(*) as reviews,
               AVG(overall_score) as avg_score,
               SUM(total_issues) as total_issues
        FROM reviews
        GROUP BY DATE(created_at)
        ORDER BY day DESC
        LIMIT 30
    """)
    trends = [dict(row) for row in cursor.fetchall()]

    conn.close()
    return {"trends": trends}
