import { useState } from 'react'

const SEVERITY_STYLES = {
  critical: {
    badge: 'bg-red-600 text-white',
    card: 'border-red-500/40 bg-red-950/30',
    dot: 'bg-red-500',
  },
  high: {
    badge: 'bg-orange-500 text-white',
    card: 'border-orange-500/40 bg-orange-950/30',
    dot: 'bg-orange-500',
  },
  medium: {
    badge: 'bg-yellow-500 text-slate-900',
    card: 'border-yellow-500/30 bg-yellow-950/20',
    dot: 'bg-yellow-500',
  },
  low: {
    badge: 'bg-blue-500 text-white',
    card: 'border-blue-500/30 bg-blue-950/20',
    dot: 'bg-blue-500',
  },
}

const IMPACT_STYLES = {
  high: SEVERITY_STYLES.high,
  medium: SEVERITY_STYLES.medium,
  low: SEVERITY_STYLES.low,
}

function CopyButton({ code }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(code).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={handleCopy}
      className="text-xs px-2.5 py-1 bg-slate-700 text-slate-300 rounded-md hover:bg-slate-600
                 transition-colors border border-slate-600 font-medium"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

function CodeBlock({ code }) {
  if (!code) return null
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-500 font-medium">Suggested fix</span>
        <CopyButton code={code} />
      </div>
      <pre className="report-code text-xs bg-slate-900 border border-slate-700 text-emerald-400 p-3 rounded-lg overflow-x-auto">
        <code>{code}</code>
      </pre>
    </div>
  )
}

function FindingCard({ finding }) {
  const level = finding.severity || finding.impact || 'low'
  const styles = SEVERITY_STYLES[level] || SEVERITY_STYLES.low
  const categoryLabels = {
    bug: 'Bug',
    security: 'Security',
    performance: 'Performance',
    refactor: 'Refactor',
  }

  return (
    <div className={`border rounded-xl p-4 mb-3 animate-slide-in ${styles.card}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center flex-wrap gap-2">
          <span className={`px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wide ${styles.badge}`}>
            {level}
          </span>
          {finding.category && (
            <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-700 text-slate-300 border border-slate-600">
              {categoryLabels[finding.category] || finding.category}
            </span>
          )}
          {finding.type && (
            <span className="text-xs text-slate-400 font-mono">{finding.type}</span>
          )}
        </div>
        {finding.line && (
          <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded border border-slate-700 font-mono flex-shrink-0">
            L{finding.line}
          </span>
        )}
      </div>
      <p className="text-sm text-slate-300 leading-relaxed">{finding.description}</p>
      {(finding.fix || finding.optimization || finding.improved_code) && (
        <CodeBlock code={finding.fix || finding.optimization || finding.improved_code} />
      )}
    </div>
  )
}

function TestCard({ test }) {
  return (
    <div className="border border-slate-700 rounded-xl p-4 mb-3 bg-slate-800/50 animate-slide-in">
      <div className="flex items-center justify-between mb-1">
        <div>
          <span className="text-sm font-semibold text-slate-200 font-mono">{test.name}</span>
          <span className="ml-2 text-xs bg-blue-900/60 text-blue-400 border border-blue-700/50 px-2 py-0.5 rounded-full">
            {test.framework}
          </span>
        </div>
        <CopyButton code={test.code} />
      </div>
      <p className="text-xs text-slate-500 mb-2">{test.description}</p>
      <pre className="report-code text-xs bg-slate-900 border border-slate-700 text-sky-300 p-3 rounded-lg overflow-x-auto">
        <code>{test.code}</code>
      </pre>
    </div>
  )
}

function ScoreRing({ score }) {
  const color =
    score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-red-400'
  const label = score >= 80 ? 'Good' : score >= 50 ? 'Fair' : 'Poor'
  const ringColor =
    score >= 80 ? 'stroke-emerald-400' : score >= 50 ? 'stroke-amber-400' : 'stroke-red-400'

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-28">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className={`${ringColor} transition-all duration-700`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${color}`}>{score}</span>
        </div>
      </div>
      <div className={`text-sm font-semibold mt-1 ${color}`}>{label}</div>
      <div className="text-xs text-slate-500">Code Health</div>
    </div>
  )
}

function MetricBadge({ label, value, color }) {
  return (
    <div className={`flex flex-col items-center px-3 py-2 rounded-lg border ${color}`}>
      <span className="text-xl font-bold">{value}</span>
      <span className="text-xs opacity-80 mt-0.5">{label}</span>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="skeleton-pulse space-y-4 p-2">
      <div className="flex justify-center">
        <div className="w-28 h-28 rounded-full bg-slate-700" />
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-slate-700 rounded w-full" />
        <div className="h-3 bg-slate-700 rounded w-5/6" />
        <div className="h-3 bg-slate-700 rounded w-4/6" />
      </div>
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-14 bg-slate-700 rounded-lg" />
        ))}
      </div>
      <div className="space-y-3 mt-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-slate-700 rounded-xl" />
        ))}
      </div>
    </div>
  )
}

const TABS = [
  { id: 'all', label: 'All Findings', category: null },
  { id: 'bugs', label: 'Bugs', category: 'bug' },
  { id: 'security', label: 'Security', category: 'security' },
  { id: 'performance', label: 'Performance', category: 'performance' },
  { id: 'refactor', label: 'Refactoring', category: 'refactor' },
  { id: 'tests', label: 'Tests', category: 'tests' },
]

export default function ReportViewer({ report, isSynthesizing }) {
  const [activeTab, setActiveTab] = useState('all')

  if (isSynthesizing && !report) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between mb-3 px-1">
          <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Report</h2>
          <span className="text-xs text-blue-400 animate-pulse">Synthesizing...</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <LoadingSkeleton />
        </div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="flex flex-col h-full">
        <div className="mb-3 px-1">
          <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Report</h2>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="text-5xl mb-4 opacity-30">📋</div>
          <p className="text-slate-500 text-sm leading-relaxed">
            Paste your code in the editor and click{' '}
            <span className="text-blue-400 font-medium">Analyze Code</span> to run all 5 agents in
            parallel.
          </p>
          <p className="text-slate-600 text-xs mt-3">
            The default code has intentional bugs, security vulnerabilities, and performance issues
            to demo all agents.
          </p>
        </div>
      </div>
    )
  }

  const findings = report.findings || []
  const tests = report.generated_tests || []
  const metrics = report.metrics || {}

  const getTabFindings = () => {
    if (activeTab === 'tests') return []
    if (activeTab === 'all') return findings
    const tab = TABS.find((t) => t.id === activeTab)
    return findings.filter((f) => f.category === tab?.category)
  }

  const getTabCount = (tab) => {
    if (tab.id === 'tests') return tests.length
    if (tab.id === 'all') return findings.length
    return findings.filter((f) => f.category === tab.category).length
  }

  const tabFindings = getTabFindings()

  return (
    <div className="flex flex-col h-full">
      <div className="mb-3 px-1">
        <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Report</h2>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {/* Score & Metrics */}
        <div className="flex items-center gap-4 p-4 bg-slate-800/60 rounded-xl border border-slate-700">
          <ScoreRing score={report.overall_score || 0} />
          <div className="flex-1 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MetricBadge
                label="Bugs"
                value={metrics.bugs ?? 0}
                color={
                  metrics.bugs > 0
                    ? 'border-red-700/50 text-red-400 bg-red-950/30'
                    : 'border-slate-700 text-slate-400 bg-slate-800'
                }
              />
              <MetricBadge
                label="Security"
                value={metrics.security_issues ?? 0}
                color={
                  metrics.security_issues > 0
                    ? 'border-orange-700/50 text-orange-400 bg-orange-950/30'
                    : 'border-slate-700 text-slate-400 bg-slate-800'
                }
              />
              <MetricBadge
                label="Performance"
                value={metrics.performance_issues ?? 0}
                color={
                  metrics.performance_issues > 0
                    ? 'border-yellow-700/50 text-yellow-400 bg-yellow-950/30'
                    : 'border-slate-700 text-slate-400 bg-slate-800'
                }
              />
              <MetricBadge
                label="Refactor"
                value={metrics.refactor_suggestions ?? 0}
                color={
                  metrics.refactor_suggestions > 0
                    ? 'border-blue-700/50 text-blue-400 bg-blue-950/30'
                    : 'border-slate-700 text-slate-400 bg-slate-800'
                }
              />
            </div>
            {report.critical_count > 0 && (
              <div className="text-xs text-red-400 bg-red-950/40 border border-red-700/40 px-3 py-1.5 rounded-lg font-medium">
                ⚠ {report.critical_count} critical issue{report.critical_count !== 1 ? 's' : ''} require immediate attention
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        {report.summary && (
          <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-700">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Executive Summary
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">{report.summary}</p>
          </div>
        )}

        {/* Tabs */}
        <div>
          <div className="flex gap-1 flex-wrap mb-3">
            {TABS.map((tab) => {
              const count = getTabCount(tab)
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                    activeTab === tab.id
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                      : 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700 border border-slate-700'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-xs font-bold ${
                      activeTab === tab.id ? 'bg-blue-500' : 'bg-slate-700 text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Findings */}
          {activeTab !== 'tests' ? (
            tabFindings.length === 0 ? (
              <div className="text-center py-8 text-slate-600">
                <div className="text-3xl mb-2">✓</div>
                <p className="text-sm">No issues found in this category</p>
              </div>
            ) : (
              <div>
                {tabFindings.map((finding, idx) => (
                  <FindingCard key={idx} finding={finding} />
                ))}
              </div>
            )
          ) : (
            <div>
              {tests.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  <div className="text-3xl mb-2">📝</div>
                  <p className="text-sm">No tests were generated</p>
                </div>
              ) : (
                tests.map((test, idx) => <TestCard key={idx} test={test} />)
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
