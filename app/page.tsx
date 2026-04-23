"use client";

import { useState } from "react";
import type { EmailGenerationResult } from "@/types";

type Stage = "idle" | "scraping" | "researching" | "generating" | "done" | "error";

const STAGE_LABELS: Record<Stage, string> = {
  idle: "",
  scraping: "Scraping LinkedIn profile via Apify...",
  researching: "Researching institution insights...",
  generating: "Generating personalized email...",
  done: "",
  error: "",
};

const STAGE_ORDER: Stage[] = ["scraping", "researching", "generating"];

export default function Home() {
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderTitle, setSenderTitle] = useState("");
  const [senderCompany, setSenderCompany] = useState("LearnWise");
  const [stage, setStage] = useState<Stage>("idle");
  const [result, setResult] = useState<EmailGenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showResearch, setShowResearch] = useState(false);

  async function handleGenerate() {
    if (!linkedinUrl.trim()) return;
    setResult(null);
    setError(null);
    setCopied(false);

    // Simulate stage progression (real stages happen server-side)
    setStage("scraping");

    // Start a timer to advance the displayed stage
    const stageTimer = setInterval(() => {
      setStage((prev) => {
        const idx = STAGE_ORDER.indexOf(prev as "scraping" | "researching" | "generating");
        if (idx < STAGE_ORDER.length - 1) return STAGE_ORDER[idx + 1];
        return prev;
      });
    }, 18000); // Advance every 18s — Apify typically takes 30-60s total

    try {
      const res = await fetch("/api/generate-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          linkedinUrl: linkedinUrl.trim(),
          senderName: senderName.trim() || undefined,
          senderTitle: senderTitle.trim() || undefined,
          senderCompany: senderCompany.trim() || undefined,
        }),
      });

      clearInterval(stageTimer);

      if (!res.ok) {
        const { error: msg } = await res.json();
        throw new Error(msg || `HTTP ${res.status}`);
      }

      const data: EmailGenerationResult = await res.json();
      setResult(data);
      setStage("done");
    } catch (err) {
      clearInterval(stageTimer);
      setError(err instanceof Error ? err.message : "Unknown error occurred");
      setStage("error");
    }
  }

  async function copyEmail() {
    if (!result) return;
    const full = `Subject: ${result.email.subject}\n\n${result.email.body}`;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const isLoading = ["scraping", "researching", "generating"].includes(stage);

  return (
    <main className="min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header */}
      <header className="border-b" style={{ borderColor: "var(--border)" }}>
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold"
              style={{ background: "var(--accent)" }}
            >
              L
            </div>
            <span className="font-semibold" style={{ color: "var(--text)" }}>
              LearnWise{" "}
              <span style={{ color: "var(--text-muted)" }}>Email Agent</span>
            </span>
          </div>
          <span
            className="text-xs px-2 py-1 rounded-full"
            style={{
              background: "var(--accent-glow)",
              color: "var(--accent-light)",
              border: "1px solid rgba(99,102,241,0.3)",
            }}
          >
            AI-Powered BDR
          </span>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold mb-3">
            <span className="gradient-text">Hyper-Personalized</span>
            <br />
            Outreach in Seconds
          </h1>
          <p style={{ color: "var(--text-muted)" }} className="text-lg max-w-xl mx-auto">
            Drop in a LinkedIn URL. We scrape their profile, research their
            institution, and generate an email that feels hand-written.
          </p>
        </div>

        {/* Input Card */}
        <div className="glass p-6 mb-6 glow-accent">
          <div className="grid gap-4">
            {/* LinkedIn URL — full width */}
            <div>
              <label
                className="block text-sm font-medium mb-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                LinkedIn Profile URL *
              </label>
              <input
                type="text"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/username"
                disabled={isLoading}
                className="w-full px-4 py-3 rounded-lg text-sm outline-none transition-all"
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                }}
                onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
              />
            </div>

            {/* Sender info row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "Your Name", value: senderName, set: setSenderName, placeholder: "Alex Chen" },
                { label: "Your Title", value: senderTitle, set: setSenderTitle, placeholder: "Account Executive" },
                { label: "Company", value: senderCompany, set: setSenderCompany, placeholder: "LearnWise" },
              ].map(({ label, value, set, placeholder }) => (
                <div key={label}>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {label}
                  </label>
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => set(e.target.value)}
                    placeholder={placeholder}
                    disabled={isLoading}
                    className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
                    style={{
                      background: "var(--surface-2)",
                      border: "1px solid var(--border)",
                      color: "var(--text)",
                    }}
                  />
                </div>
              ))}
            </div>

            <button
              onClick={handleGenerate}
              disabled={isLoading || !linkedinUrl.trim()}
              className="w-full py-3 rounded-lg font-semibold text-sm transition-all"
              style={{
                background: isLoading || !linkedinUrl.trim()
                  ? "var(--surface-2)"
                  : "var(--accent)",
                color: isLoading || !linkedinUrl.trim()
                  ? "var(--text-muted)"
                  : "white",
                cursor: isLoading || !linkedinUrl.trim() ? "not-allowed" : "pointer",
              }}
            >
              {isLoading ? "Generating..." : "Generate Email"}
            </button>
          </div>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="glass p-6 mb-6">
            <div className="flex flex-col gap-3">
              {STAGE_ORDER.map((s, i) => {
                const currentIdx = STAGE_ORDER.indexOf(stage as "scraping" | "researching" | "generating");
                const isDone = i < currentIdx;
                const isActive = i === currentIdx;
                return (
                  <div key={s} className="flex items-center gap-3">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0"
                      style={{
                        background: isDone
                          ? "var(--success)"
                          : isActive
                          ? "var(--accent)"
                          : "var(--surface-2)",
                        border: `1px solid ${isDone ? "var(--success)" : isActive ? "var(--accent)" : "var(--border)"}`,
                      }}
                    >
                      {isDone ? "✓" : isActive ? (
                        <span className="animate-pulse-soft">·</span>
                      ) : ""}
                    </div>
                    <span
                      className="text-sm"
                      style={{
                        color: isActive
                          ? "var(--text)"
                          : isDone
                          ? "var(--success)"
                          : "var(--text-muted)",
                      }}
                    >
                      {STAGE_LABELS[s]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Error */}
        {stage === "error" && error && (
          <div
            className="glass p-4 mb-6 rounded-lg"
            style={{
              borderColor: "#ef4444",
              background: "rgba(239,68,68,0.05)",
            }}
          >
            <p className="text-sm font-medium text-red-400">{error}</p>
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              Check that your APIFY_API_TOKEN and ANTHROPIC_API_KEY are set in .env.local
            </p>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="grid gap-4">
            {/* Generated Email — primary */}
            <div className="glass p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-semibold text-lg">Generated Email</h2>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{
                      background:
                        result.email.confidenceScore >= 80
                          ? "rgba(34,197,94,0.1)"
                          : "rgba(245,158,11,0.1)",
                      color:
                        result.email.confidenceScore >= 80
                          ? "var(--success)"
                          : "var(--warning)",
                      border: `1px solid ${result.email.confidenceScore >= 80 ? "rgba(34,197,94,0.3)" : "rgba(245,158,11,0.3)"}`,
                    }}
                  >
                    {result.email.confidenceScore}% confidence
                  </span>
                </div>
                <button
                  onClick={copyEmail}
                  className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{
                    background: copied ? "rgba(34,197,94,0.1)" : "var(--surface-2)",
                    color: copied ? "var(--success)" : "var(--text)",
                    border: `1px solid ${copied ? "rgba(34,197,94,0.3)" : "var(--border)"}`,
                  }}
                >
                  {copied ? "Copied!" : "Copy Email"}
                </button>
              </div>

              {/* Subject */}
              <div
                className="px-4 py-3 rounded-lg mb-4"
                style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}
              >
                <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                  SUBJECT
                </span>
                <p className="mt-1 font-semibold">{result.email.subject}</p>
              </div>

              {/* Body */}
              <div
                className="px-4 py-4 rounded-lg font-mono text-sm leading-relaxed"
                style={{
                  background: "var(--surface-2)",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  whiteSpace: "pre-wrap",
                }}
              >
                {result.email.body}
              </div>

              {/* Personalization hooks */}
              {result.email.personalizationHooks.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium mb-2" style={{ color: "var(--text-muted)" }}>
                    PERSONALIZATION SIGNALS USED
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.email.personalizationHooks.map((hook, i) => (
                      <span
                        key={i}
                        className="text-xs px-2.5 py-1 rounded-full"
                        style={{
                          background: "var(--accent-glow)",
                          color: "var(--accent-light)",
                          border: "1px solid rgba(99,102,241,0.25)",
                        }}
                      >
                        {hook}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2-col: Profile + Institution */}
            <div className="grid grid-cols-2 gap-4">
              {/* Profile summary */}
              <div className="glass p-5">
                <button
                  onClick={() => setShowProfile(!showProfile)}
                  className="w-full flex items-center justify-between mb-3"
                >
                  <span className="font-medium text-sm">
                    Scraped Profile — {result.profile.name}
                  </span>
                  <span style={{ color: "var(--text-muted)" }} className="text-xs">
                    {showProfile ? "collapse" : "expand"}
                  </span>
                </button>
                <div className="flex items-start gap-3 mb-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
                    style={{ background: "var(--accent)" }}
                  >
                    {result.profile.firstName?.[0] || "?"}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{result.profile.name}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {result.profile.currentPosition.title} · {result.profile.currentPosition.company}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {result.profile.location}
                    </p>
                  </div>
                </div>

                {showProfile && (
                  <div className="space-y-3 text-xs" style={{ color: "var(--text-muted)" }}>
                    {result.profile.about && (
                      <div>
                        <p className="text-xs font-medium mb-1" style={{ color: "var(--text)" }}>About</p>
                        <p>{result.profile.about.slice(0, 300)}{result.profile.about.length > 300 ? "..." : ""}</p>
                      </div>
                    )}
                    {result.profile.experience.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1" style={{ color: "var(--text)" }}>Experience</p>
                        {result.profile.experience.slice(0, 3).map((e, i) => (
                          <p key={i}>• {e.title} @ {e.company}</p>
                        ))}
                      </div>
                    )}
                    {result.profile.skills.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1" style={{ color: "var(--text)" }}>Top Skills</p>
                        <p>{result.profile.skills.slice(0, 8).join(", ")}</p>
                      </div>
                    )}
                    {result.profile.recentActivity.length > 0 && (
                      <div>
                        <p className="text-xs font-medium mb-1" style={{ color: "var(--text)" }}>Recent Activity</p>
                        {result.profile.recentActivity.slice(0, 2).map((a, i) => (
                          <p key={i} className="mb-1">
                            [{a.type}] {a.content.slice(0, 120)}...
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Institution research */}
              <div className="glass p-5">
                <button
                  onClick={() => setShowResearch(!showResearch)}
                  className="w-full flex items-center justify-between mb-3"
                >
                  <span className="font-medium text-sm">
                    Institution Research —{" "}
                    <span
                      className="capitalize text-xs px-1.5 py-0.5 rounded"
                      style={{ background: "var(--surface-2)", color: "var(--accent-light)" }}
                    >
                      {result.institution.type}
                    </span>
                  </span>
                  <span style={{ color: "var(--text-muted)" }} className="text-xs">
                    {showResearch ? "collapse" : "expand"}
                  </span>
                </button>

                <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>
                  {result.institution.summary}
                </p>

                {showResearch && (
                  <div className="space-y-3 text-xs">
                    {result.institution.keyInsights.length > 0 && (
                      <div>
                        <p className="font-medium mb-1" style={{ color: "var(--text)" }}>Key Insights</p>
                        {result.institution.keyInsights.map((insight, i) => (
                          <p key={i} style={{ color: "var(--text-muted)" }}>
                            • {insight}
                          </p>
                        ))}
                      </div>
                    )}
                    {result.institution.challenges.length > 0 && (
                      <div>
                        <p className="font-medium mb-1" style={{ color: "var(--text)" }}>Challenges We Solve</p>
                        {result.institution.challenges.map((c, i) => (
                          <p key={i} style={{ color: "var(--text-muted)" }}>
                            • {c}
                          </p>
                        ))}
                      </div>
                    )}
                    {result.institution.edtechInitiatives && result.institution.edtechInitiatives.length > 0 && (
                      <div>
                        <p className="font-medium mb-1" style={{ color: "var(--text)" }}>EdTech Initiatives</p>
                        {result.institution.edtechInitiatives.map((init, i) => (
                          <p key={i} style={{ color: "var(--text-muted)" }}>
                            • {init}
                          </p>
                        ))}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {result.institution.lmsInUse && (
                        <div className="glass-2 px-3 py-2">
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>LMS</p>
                          <p className="font-medium">{result.institution.lmsInUse}</p>
                        </div>
                      )}
                      {result.institution.enrollment && (
                        <div className="glass-2 px-3 py-2">
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Enrollment</p>
                          <p className="font-medium">{result.institution.enrollment.toLocaleString()}</p>
                        </div>
                      )}
                      {result.institution.ranking && (
                        <div className="glass-2 px-3 py-2 col-span-2">
                          <p className="text-xs" style={{ color: "var(--text-muted)" }}>Ranking</p>
                          <p className="font-medium">{result.institution.ranking}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Meta */}
            <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
              Generated {new Date(result.generatedAt).toLocaleString()} ·{" "}
              {result.email.researchSources.join(" · ")}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
