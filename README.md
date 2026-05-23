# 🛡️ MiMo Code Review Agent

**AI-Powered Code Analysis** powered by **MiMo V2.5** from Xiaomi.

An intelligent code review tool that uses AI to analyze code for bugs, security vulnerabilities, performance issues, and style improvements — with detailed explanations and fix suggestions.

![MiMo Code Review](https://img.shields.io/badge/MiMo-V2.5-6366f1?style=flat-square&logo=xiaomi&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0109.0-009688?style=flat-square&logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js&logoColor=white)

## ✨ Features

### 🤖 AI-Powered Analysis
- **Bug Detection** — Find potential bugs and logic errors
- **Security Scanning** — Detect SQL injection, XSS, auth issues
- **Performance Review** — Identify bottlenecks and inefficiencies
- **Code Quality Score** — 0-100 score with letter grade (A-F)
- **Fix Suggestions** — AI-generated code fixes with explanations

### 📊 Detailed Metrics
- **Readability** — Code clarity and naming conventions
- **Maintainability** — Structure and modularity
- **Performance** — Efficiency and resource usage
- **Security** — Vulnerability assessment
- **Test Coverage** — Testing completeness estimation

### 🔒 Security Checks
- SQL Injection detection
- XSS vulnerability scanning
- Authentication/Authorization review
- Input validation checks
- Data exposure detection
- Dependency vulnerability analysis

### 💬 Code Chat
- **Ask questions** about your code
- **Get explanations** for any issue
- **Request fixes** with AI-generated solutions
- **Context-aware** — AI understands your full codebase

### 📈 Review History
- **Persistent storage** — All reviews saved
- **Score tracking** — Monitor improvement over time
- **Search past reviews** — Find and reload any review
- **Trend analysis** — See code quality trends

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐ │
│  │  Code    │  │  Review  │  │  Issue   │  │   Code     │ │
│  │  Editor  │  │  Results │  │  Browser │  │   Chat     │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └─────┬──────┘ │
└───────┼──────────────┼────────────┼───────────────┼────────┘
        │              │            │               │
┌───────▼──────────────▼────────────▼───────────────▼────────┐
│              FastAPI Backend (Python)                       │
│  ┌─────────────┐  ┌───────────────┐  ┌──────────────────┐ │
│  │   Review     │  │   Analyze     │  │    History       │ │
│  │   Engine     │  │   Engine      │  │    Manager       │ │
│  └──────┬──────┘  └───────┬───────┘  └──────────────────┘ │
│         │                 │                                │
│  ┌──────▼─────────────────▼──────────────────────────────┐ │
│  │              MiMo V2.5 AI Client                      │ │
│  │  • review_code()    — Full code analysis              │ │
│  │  • explain_issue()  — Detailed issue explanation      │ │
│  │  • suggest_fix()    — AI-generated fix suggestions    │ │
│  │  • chat_about_code() — Interactive code Q&A           │ │
│  └───────────────────────────┬───────────────────────────┘ │
│                              │                             │
│  ┌───────────────────────────▼───────────────────────────┐ │
│  │                    SQLite Database                     │ │
│  │  • reviews — Code review records                      │ │
│  │  • issues — Found issues with severity & category     │ │
│  │  • security_checks — Security audit results           │ │
│  │  • metrics — Code quality metrics                     │ │
│  └───────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- MiMo API Key

### Backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Backend runs on `http://localhost:8000`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`

### Docker (Recommended)

```bash
export MIMO_API_KEY=your_api_key_here
docker-compose up --build
```

Access at `http://localhost:3000`

## 📡 API Endpoints

### Code Review
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/review` | Review code (JSON body) |
| POST | `/api/review/upload` | Upload file for review |
| POST | `/api/review/chat` | Chat about code |
| GET | `/api/review/{id}` | Get review details |

### Analysis
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze/explain` | Explain an issue |
| POST | `/api/analyze/suggest` | Suggest a fix |
| GET | `/api/analyze/languages` | Supported languages |

### History
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/history` | List all reviews |
| DELETE | `/api/history/{id}` | Delete a review |
| DELETE | `/api/history` | Clear all history |

### Statistics
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stats` | Overall statistics |
| GET | `/api/stats/trends` | Review trends |

## 🤖 MiMo V2.5 Integration

The app leverages MiMo V2.5 for 4 specialized functions:

### 1. Code Analysis (`review_code`)
- Receives full source code
- Returns structured JSON with:
  - Overall score (0-100) and grade (A-F)
  - Metrics: readability, maintainability, performance, security
  - Issues with severity, category, line numbers
  - Security checks with pass/fail status
  - Strengths and improvement suggestions

### 2. Issue Explanation (`explain_issue`)
- Takes an issue and related code
- Returns educational explanation:
  - Why it's a problem
  - What could go wrong
  - How to fix it
  - Best practices

### 3. Fix Suggestion (`suggest_fix`)
- Takes an issue and original code
- Returns:
  - Fixed code with syntax highlighting
  - Explanation of changes
  - Why the fix works

### 4. Code Chat (`chat_about_code`)
- Interactive Q&A about code
- Maintains conversation context
- Answers with code examples

## 📊 Response Format

```json
{
  "review_id": 1,
  "filename": "api.py",
  "language": "python",
  "overall_score": 45,
  "quality_grade": "D",
  "summary": "Critical security vulnerabilities found",
  "metrics": {
    "readability": 70,
    "maintainability": 60,
    "performance": 55,
    "security": 15,
    "test_coverage": 20
  },
  "issues": [
    {
      "severity": "critical",
      "category": "security",
      "line_start": 12,
      "line_end": 15,
      "title": "SQL Injection Vulnerability",
      "description": "Direct string interpolation in SQL query",
      "suggestion": "Use parameterized queries",
      "code_snippet": "query = f\"SELECT * FROM users WHERE username='{username}'\""
    }
  ],
  "security_checks": [
    {
      "check_type": "sql_injection",
      "status": "fail",
      "description": "Direct string interpolation in SQL query",
      "recommendation": "Use parameterized queries or ORM"
    }
  ]
}
```

## 🛡️ Supported Languages

Python, JavaScript, TypeScript, Java, C++, C, Go, Rust, Ruby, PHP, Swift, Kotlin, C#, HTML, CSS, SQL, Bash, YAML, JSON

## 📁 Project Structure

```
mimo-code-review/
├── backend/
│   ├── main.py                 # FastAPI app entry
│   ├── requirements.txt        # Python dependencies
│   ├── Dockerfile
│   ├── database/
│   │   └── db.py               # SQLite setup & schema
│   ├── routers/
│   │   ├── review.py           # Code review endpoints
│   │   ├── analyze.py          # Analysis utilities
│   │   ├── history.py          # Review history
│   │   └── stats.py            # Statistics & analytics
│   └── services/
│       └── mimo_client.py      # MiMo V2.5 API client
├── frontend/
│   ├── pages/
│   │   ├── _app.tsx
│   │   └── index.tsx           # Main application
│   ├── styles/
│   │   └── globals.css         # Dark theme + custom styles
│   ├── package.json
│   ├── tailwind.config.js
│   ├── Dockerfile
│   └── next.config.js
├── docker-compose.yml
└── README.md
```

## 🎯 Use Cases

- **Security Audits** — Scan code for vulnerabilities before deployment
- **Code Review Automation** — AI-assisted PR reviews
- **Learning Tool** — Understand code issues and best practices
- **Quality Gates** — CI/CD integration for code quality checks
- **Team Standards** — Enforce coding standards across projects

## 🛡️ Tech Stack

| Component | Technology |
|-----------|------------|
| **AI Model** | MiMo V2.5 (Xiaomi) |
| **Backend** | Python FastAPI |
| **Frontend** | Next.js + TypeScript |
| **Styling** | Tailwind CSS (Dark Theme) |
| **Database** | SQLite |
| **Deployment** | Docker Compose |

## 📄 License

MIT License — Free to use and modify.

---

**Built with ❤️ for MiMo Orbit 100T**
