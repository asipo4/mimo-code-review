import { useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import {
  Shield, Bug, Zap, Code2, FileCode, Upload, Send, ChevronRight,
  AlertTriangle, CheckCircle, XCircle, Info, Sparkles, BarChart3,
  History, Trash2, Download, Copy, RefreshCw, GitBranch, Lock,
  Eye, Gauge, BookOpen, ArrowRight, Clock, TrendingUp, Search,
} from "lucide-react";

const API = "/api";

/* ── Types ────────────────────────────────────────────────────────── */
interface Issue {
  id?: number;
  severity: string;
  category: string;
  line_start: number | null;
  line_end: number | null;
  title: string;
  description: string;
  suggestion: string;
  code_snippet: string;
}
interface SecurityCheck {
  check_type: string;
  status: string;
  description: string;
  recommendation: string;
}
interface ReviewResult {
  review_id: number;
  filename: string;
  language: string;
  overall_score: number;
  quality_grade: string;
  summary: string;
  metrics: Record<string, number>;
  issues: Issue[];
  security_checks: SecurityCheck[];
  strengths: string[];
  improvements: string[];
  review_time_ms: number;
}
interface ReviewSummary {
  id: number;
  filename: string;
  language: string;
  overall_score: number;
  quality_grade: string;
  total_issues: number;
  critical_issues: number;
  warnings: number;
  suggestions: number;
  review_time_ms: number;
  created_at: string;
}

type View = "editor" | "results" | "history";

/* ── Score Ring Component ─────────────────────────────────────────── */
function ScoreRing({ score, size = 96 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#1f2937" strokeWidth="6" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth="6" fill="none"
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          className="score-animate transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold" style={{ color }}>{score}</span>
        <span className="text-[10px] text-gray-500 uppercase">Score</span>
      </div>
    </div>
  );
}

/* ── Severity Icon ────────────────────────────────────────────────── */
function SeverityIcon({ severity }: { severity: string }) {
  switch (severity) {
    case "critical": return <XCircle className="w-4 h-4 text-red-400" />;
    case "warning": return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    case "info": return <Info className="w-4 h-4 text-blue-400" />;
    case "suggestion": return <Sparkles className="w-4 h-4 text-purple-400" />;
    default: return <Info className="w-4 h-4 text-gray-400" />;
  }
}

/* ── Metric Bar ───────────────────────────────────────────────────── */
function MetricBar({ name, value, icon }: { name: string; value: number; icon: React.ReactNode }) {
  const color = value >= 80 ? "bg-emerald-500" : value >= 60 ? "bg-amber-500" : "bg-red-500";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-gray-400">{icon}<span className="capitalize">{name}</span></div>
        <span className="font-mono font-semibold text-gray-200">{value}</span>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-1000`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────────────────────── */
export default function Home() {
  const [view, setView] = useState<View>("editor");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [filename, setFilename] = useState("untitled.py");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [history, setHistory] = useState<ReviewSummary[]>([]);
  const [chatHistory, setChatHistory] = useState<any[]>([]);
  const [chatQuestion, setChatQuestion] = useState("");
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const LANGUAGES = [
    { value: "python", label: "Python", icon: "🐍" },
    { value: "javascript", label: "JavaScript", icon: "📜" },
    { value: "typescript", label: "TypeScript", icon: "🔷" },
    { value: "java", label: "Java", icon: "☕" },
    { value: "go", label: "Go", icon: "🐹" },
    { value: "rust", label: "Rust", icon: "🦀" },
    { value: "cpp", label: "C++", icon: "⚡" },
    { value: "c", label: "C", icon: "🔧" },
    { value: "sql", label: "SQL", icon: "🗃️" },
    { value: "html", label: "HTML", icon: "🌐" },
  ];

  /* ── Review Code ───────────────────────────────────────────────── */
  const reviewCode = async () => {
    if (!code.trim()) return toast.error("Paste some code first!");
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch(`${API}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, filename }),
      });
      if (!res.ok) throw new Error("Review failed");
      const data = await res.json();
      setResult(data);
      setView("results");
      toast.success(`Review complete! Score: ${data.overall_score}/100`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ── Upload File ───────────────────────────────────────────────── */
  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCode(text);
    setFilename(file.name);
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    const langMap: Record<string, string> = {
      py: "python", js: "javascript", ts: "typescript", java: "java",
      cpp: "cpp", c: "c", go: "go", rs: "rust", rb: "ruby", sql: "sql",
      html: "html", css: "css", sh: "bash", yml: "yaml", json: "json",
    };
    if (langMap[ext]) setLanguage(langMap[ext]);
    toast.success(`Loaded: ${file.name}`);
  };

  /* ── Load History ──────────────────────────────────────────────── */
  const loadHistory = async () => {
    try {
      const res = await fetch(`${API}/history`);
      const data = await res.json();
      setHistory(data.reviews);
      setView("history");
    } catch (err: any) { toast.error(err.message); }
  };

  /* ── Load Past Review ──────────────────────────────────────────── */
  const loadReview = async (id: number) => {
    try {
      const res = await fetch(`${API}/review/${id}`);
      const data = await res.json();
      setResult(data);
      setCode(data.code);
      setLanguage(data.language);
      setFilename(data.filename);
      setView("results");
    } catch (err: any) { toast.error(err.message); }
  };

  /* ── Chat About Code ───────────────────────────────────────────── */
  const askAboutCode = async () => {
    if (!chatQuestion.trim() || !code.trim()) return;
    const q = chatQuestion.trim();
    setChatQuestion("");
    setChatHistory((prev) => [...prev, { role: "user", content: q }]);
    try {
      const res = await fetch(`${API}/review/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language, question: q, history: chatHistory }),
      });
      const data = await res.json();
      setChatHistory((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch (err: any) { toast.error(err.message); }
  };

  /* ── Copy Code ─────────────────────────────────────────────────── */
  const copyCode = () => { navigator.clipboard.writeText(code); toast.success("Copied!"); };

  const getGradeColor = (grade: string) => {
    if (grade.startsWith("A")) return "text-emerald-400";
    if (grade.startsWith("B")) return "text-blue-400";
    if (grade.startsWith("C")) return "text-amber-400";
    return "text-red-400";
  };

  /* ── RENDER ────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-gray-950">
      {/* Grid background */}
      <div className="fixed inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzFmMjkzNyIgc3Ryb2tlLXdpZHRoPSIwLjUiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-30 pointer-events-none" />

      {/* Header */}
      <header className="relative bg-gray-900/80 backdrop-blur-md border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => { setView("editor"); setResult(null); }} className="flex items-center gap-3 hover:opacity-80 transition">
            <div className="w-10 h-10 bg-gradient-to-br from-mimo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-mimo-500/20">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">MiMo Code Review</h1>
              <p className="text-xs text-gray-500">AI-Powered Code Analysis</p>
            </div>
          </button>
          <div className="flex items-center gap-3">
            <button onClick={loadHistory} className="btn-secondary flex items-center gap-2 text-sm">
              <History className="w-4 h-4" /> History
            </button>
            {result && (
              <button onClick={() => setView("results")} className="btn-primary flex items-center gap-2 text-sm">
                <BarChart3 className="w-4 h-4" /> Results
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative max-w-7xl mx-auto px-4 py-6">
        {/* ── EDITOR VIEW ──────────────────────────────────────────── */}
        {view === "editor" && (
          <div className="space-y-6">
            {/* Hero */}
            {!code && (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gradient-to-br from-mimo-500/20 to-purple-500/20 rounded-3xl flex items-center justify-center mx-auto mb-6 glow-mimo">
                  <Shield className="w-10 h-10 text-mimo-400" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-2">Review your code with AI</h2>
                <p className="text-gray-400 max-w-md mx-auto">Paste your code or upload a file. MiMo V2.5 will analyze it for bugs, security issues, performance problems, and style improvements.</p>
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap gap-3 items-center">
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-400">Language:</label>
                <select className="input-field w-auto py-2" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.icon} {l.label}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-400">File:</label>
                <input className="input-field w-48 py-2" value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="filename.py" />
              </div>
              <div className="flex-1" />
              <button onClick={() => fileInputRef.current?.click()} className="btn-secondary flex items-center gap-2 text-sm">
                <Upload className="w-4 h-4" /> Upload File
              </button>
              <input ref={fileInputRef} type="file" className="hidden" onChange={uploadFile}
                accept=".py,.js,.ts,.java,.cpp,.c,.go,.rs,.rb,.php,.sql,.html,.css,.sh,.yml,.json" />
              {code && (
                <button onClick={copyCode} className="btn-secondary p-2.5" title="Copy code">
                  <Copy className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Code Editor */}
            <div className="card p-0 overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 border-b border-gray-700">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                </div>
                <span className="text-xs text-gray-500 font-mono ml-2">{filename}</span>
                {code && <span className="text-xs text-gray-600 ml-auto">{code.split("\n").length} lines</span>}
              </div>
              <textarea
                ref={textareaRef}
                className="code-editor w-full min-h-[400px] max-h-[600px] p-4 bg-transparent text-gray-200 text-sm resize-y focus:outline-none"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Paste your code here..."
                spellCheck={false}
                onKeyDown={(e) => {
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const start = e.currentTarget.selectionStart;
                    const end = e.currentTarget.selectionEnd;
                    setCode(code.substring(0, start) + "  " + code.substring(end));
                    setTimeout(() => {
                      if (textareaRef.current) textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
                    }, 0);
                  }
                }}
              />
            </div>

            {/* Submit */}
            <div className="flex justify-center">
              <button onClick={reviewCode} disabled={loading || !code.trim()}
                className="btn-primary text-lg px-8 py-3 flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed">
                {loading ? (
                  <><div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" /> Analyzing...</>
                ) : (
                  <><Sparkles className="w-5 h-5" /> Review Code</>
                )}
              </button>
            </div>

            {/* Quick Examples */}
            {!code && (
              <div className="card">
                <h3 className="text-sm font-semibold text-gray-400 mb-3">💡 Quick Examples</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { label: "Python — Vulnerable API", lang: "python", file: "api.py", code: `from flask import Flask, request\nimport sqlite3\nimport os\n\napp = Flask(__name__)\n\n@app.route("/login", methods=["POST"])\ndef login():\n    username = request.form["username"]\n    password = request.form["password"]\n    conn = sqlite3.connect("users.db")\n    cursor = conn.cursor()\n    query = f"SELECT * FROM users WHERE username='{username}' AND password='{password}'"\n    cursor.execute(query)\n    user = cursor.fetchone()\n    if user:\n        return {"token": os.urandom(32).hex()}\n    return {"error": "Invalid credentials"}, 401\n\n@app.route("/upload", methods=["POST"])\ndef upload():\n    file = request.files["file"]\n    file.save(f"uploads/{file.filename}")\n    return {"status": "ok"}` },
                    { label: "JavaScript — Memory Leak", lang: "javascript", file: "app.js", code: `const express = require('express');\nconst app = express();\n\nconst cache = {};\nconst listeners = [];\n\napp.get('/data/:id', (req, res) => {\n  const id = req.params.id;\n  if (!cache[id]) {\n    cache[id] = fetchFromDB(id);\n    // Event listener leak\n    process.on('update', () => {\n      cache[id] = fetchFromDB(id);\n    });\n    listeners.push(id);\n  }\n  res.json(cache[id]);\n});\n\nfunction fetchFromDB(id) {\n  // No error handling\n  const data = db.query(id);\n  return data;\n}\n\napp.listen(3000);` },
                  ].map((ex) => (
                    <button key={ex.label} onClick={() => { setCode(ex.code); setLanguage(ex.lang); setFilename(ex.file); }}
                      className="text-left p-3 bg-gray-800/30 rounded-xl hover:bg-gray-800/50 transition border border-gray-800 hover:border-gray-700">
                      <span className="text-sm font-medium text-gray-300">{ex.label}</span>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2 font-mono">{ex.code.split("\n")[0]}...</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── RESULTS VIEW ─────────────────────────────────────────── */}
        {view === "results" && result && (
          <div className="space-y-6">
            <button onClick={() => setView("editor")} className="text-sm text-gray-500 hover:text-mimo-400 transition flex items-center gap-1">
              ← Back to Editor
            </button>

            {/* Score Header */}
            <div className="card glow-mimo">
              <div className="flex flex-col md:flex-row items-center gap-8">
                <ScoreRing score={result.overall_score} size={120} />
                <div className="flex-1 text-center md:text-left">
                  <div className="flex items-center gap-3 justify-center md:justify-start">
                    <h2 className="text-2xl font-bold text-white">Code Review: {result.filename}</h2>
                    <span className={`text-3xl font-bold ${getGradeColor(result.quality_grade)}`}>{result.quality_grade}</span>
                  </div>
                  {result.summary && <p className="text-gray-400 mt-2">{result.summary}</p>}
                  <div className="flex flex-wrap gap-2 mt-3 justify-center md:justify-start">
                    <span className="badge bg-gray-800 text-gray-400 border border-gray-700">
                      <FileCode className="w-3 h-3 mr-1" /> {result.language}
                    </span>
                    <span className="badge bg-gray-800 text-gray-400 border border-gray-700">
                      <Clock className="w-3 h-3 mr-1" /> {result.review_time_ms}ms
                    </span>
                    <span className="badge-critical"><XCircle className="w-3 h-3 mr-1" /> {result.issues.filter((i) => i.severity === "critical").length} Critical</span>
                    <span className="badge-warning"><AlertTriangle className="w-3 h-3 mr-1" /> {result.issues.filter((i) => i.severity === "warning").length} Warnings</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left: Metrics + Security */}
              <div className="space-y-6">
                {/* Metrics */}
                <div className="card">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <Gauge className="w-4 h-4 text-mimo-400" /> Code Metrics
                  </h3>
                  <div className="space-y-4">
                    <MetricBar name="readability" value={result.metrics?.readability || 0} icon={<Eye className="w-3.5 h-3.5" />} />
                    <MetricBar name="maintainability" value={result.metrics?.maintainability || 0} icon={<Code2 className="w-3.5 h-3.5" />} />
                    <MetricBar name="performance" value={result.metrics?.performance || 0} icon={<Zap className="w-3.5 h-3.5" />} />
                    <MetricBar name="security" value={result.metrics?.security || 0} icon={<Lock className="w-3.5 h-3.5" />} />
                    <MetricBar name="test coverage" value={result.metrics?.test_coverage || 0} icon={<CheckCircle className="w-3.5 h-3.5" />} />
                  </div>
                </div>

                {/* Security Checks */}
                <div className="card">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" /> Security Checks
                  </h3>
                  <div className="space-y-3">
                    {result.security_checks?.map((check, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-xl">
                        {check.status === "pass" ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                        ) : check.status === "fail" ? (
                          <XCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-200 capitalize">{check.check_type.replace(/_/g, " ")}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{check.description}</p>
                          {check.recommendation && <p className="text-xs text-gray-400 mt-1">💡 {check.recommendation}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Strengths & Improvements */}
                {result.strengths && result.strengths.length > 0 && (
                  <div className="card">
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400" /> Strengths
                    </h3>
                    <ul className="space-y-2">
                      {result.strengths.map((s, i) => (
                        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                          <span className="text-emerald-500 mt-1">•</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.improvements && result.improvements.length > 0 && (
                  <div className="card">
                    <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-amber-400" /> Top Improvements
                    </h3>
                    <ul className="space-y-2">
                      {result.improvements.map((s, i) => (
                        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                          <span className="text-amber-500 mt-1">{i + 1}.</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right: Issues + Chat */}
              <div className="lg:col-span-2 space-y-6">
                {/* Issues */}
                <div className="card">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <Bug className="w-4 h-4 text-red-400" /> Issues Found ({result.issues?.length || 0})
                  </h3>
                  <div className="space-y-3">
                    {result.issues?.map((issue, i) => (
                      <div key={i}
                        className={`p-4 rounded-xl border transition-all cursor-pointer ${
                          selectedIssue === issue
                            ? "bg-gray-800/50 border-mimo-500/30"
                            : "bg-gray-800/20 border-gray-800 hover:border-gray-700"
                        }`}
                        onClick={() => setSelectedIssue(selectedIssue === issue ? null : issue)}
                      >
                        <div className="flex items-start gap-3">
                          <SeverityIcon severity={issue.severity} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`badge-${issue.severity}`}>{issue.severity}</span>
                              <span className="badge bg-gray-800 text-gray-500 border border-gray-700">{issue.category}</span>
                              {issue.line_start && (
                                <span className="text-xs text-gray-600 font-mono">Line {issue.line_start}{issue.line_end ? `-${issue.line_end}` : ""}</span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-gray-200 mt-1">{issue.title}</p>
                            <p className="text-sm text-gray-400 mt-1">{issue.description}</p>

                            {selectedIssue === issue && (
                              <div className="mt-3 space-y-3 animate-slide-up">
                                {issue.code_snippet && (
                                  <pre className="p-3 bg-gray-900 rounded-lg text-xs font-mono text-gray-300 overflow-x-auto border border-gray-800">
                                    {issue.code_snippet}
                                  </pre>
                                )}
                                {issue.suggestion && (
                                  <div className="p-3 bg-mimo-500/10 rounded-lg border border-mimo-500/20">
                                    <p className="text-xs font-semibold text-mimo-400 mb-1">💡 Suggestion</p>
                                    <p className="text-sm text-gray-300">{issue.suggestion}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <ChevronRight className={`w-4 h-4 text-gray-600 transition-transform ${selectedIssue === issue ? "rotate-90" : ""}`} />
                        </div>
                      </div>
                    ))}

                    {(!result.issues || result.issues.length === 0) && (
                      <div className="text-center py-8 text-gray-500">
                        <CheckCircle className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                        <p>No issues found! Your code looks great. 🎉</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Code Chat */}
                <div className="card">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-purple-400" /> Ask About Your Code
                  </h3>
                  <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
                    {chatHistory.length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-4">Ask MiMo anything about your code...</p>
                    )}
                    {chatHistory.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${
                          msg.role === "user"
                            ? "bg-mimo-600 text-white"
                            : "bg-gray-800 text-gray-300"
                        }`}>
                          <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input className="input-field" value={chatQuestion}
                      onChange={(e) => setChatQuestion(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && askAboutCode()}
                      placeholder="How can I improve the performance of this code?" />
                    <button onClick={askAboutCode} className="btn-primary px-4">
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick questions */}
                  <div className="flex flex-wrap gap-2 mt-3">
                    {["How to fix the security issues?", "Explain the critical bugs", "Suggest refactoring tips"].map((q) => (
                      <button key={q} onClick={() => setChatQuestion(q)}
                        className="text-xs bg-gray-800 text-gray-400 px-3 py-1.5 rounded-full hover:bg-gray-700 hover:text-gray-300 transition">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── HISTORY VIEW ─────────────────────────────────────────── */}
        {view === "history" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <button onClick={() => setView("editor")} className="text-sm text-gray-500 hover:text-mimo-400 transition">← Back</button>
              <h2 className="text-xl font-bold text-white">Review History</h2>
              <div />
            </div>

            {history.length === 0 ? (
              <div className="text-center py-16">
                <History className="w-16 h-16 text-gray-800 mx-auto mb-4" />
                <p className="text-gray-500">No reviews yet. Submit some code to get started!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {history.map((review) => (
                  <button key={review.id} onClick={() => loadReview(review.id)}
                    className="card-hover text-left">
                    <div className="flex items-center gap-4">
                      <ScoreRing score={review.overall_score} size={56} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-200 truncate">{review.filename}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-lg font-bold ${getGradeColor(review.quality_grade)}`}>{review.quality_grade}</span>
                          <span className="badge bg-gray-800 text-gray-500 border border-gray-700">{review.language}</span>
                          <span className="text-xs text-gray-600">{new Date(review.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex gap-3 mt-2">
                          {review.critical_issues > 0 && <span className="badge-critical">{review.critical_issues} critical</span>}
                          {review.warnings > 0 && <span className="badge-warning">{review.warnings} warnings</span>}
                          {review.suggestions > 0 && <span className="badge-suggestion">{review.suggestions} suggestions</span>}
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-600" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative text-center py-6 text-xs text-gray-600 border-t border-gray-900">
        Powered by <span className="font-semibold text-mimo-400">MiMo V2.5</span> • Xiaomi AI • Code Review Agent
      </footer>
    </div>
  );
}
