const AGENT_CONFIG = {
  bug_detector: {
    label: 'Bug Detector',
    description: 'Logic errors, null refs, exceptions, race conditions',
    icon: '🐛',
    countKey: 'bugs',
    countLabel: (n) => (n === 1 ? '1 bug found' : `${n} bugs found`),
  },
  security: {
    label: 'Security Auditor',
    description: 'SQL injection, XSS, hardcoded secrets, OWASP Top 10',
    icon: '🔒',
    countKey: 'vulnerabilities',
    countLabel: (n) => (n === 1 ? '1 vulnerability' : `${n} vulnerabilities`),
  },
  performance: {
    label: 'Performance Analyzer',
    description: 'O(n²) loops, N+1 queries, memory leaks, inefficiencies',
    icon: '⚡',
    countKey: 'issues',
    countLabel: (n) => (n === 1 ? '1 issue found' : `${n} issues found`),
  },
  refactor: {
    label: 'Code Refactoring',
    description: 'DRY violations, naming, design patterns, complexity',
    icon: '♻️',
    countKey: 'suggestions',
    countLabel: (n) => (n === 1 ? '1 suggestion' : `${n} suggestions`),
  },
  test_writer: {
    label: 'Test Generator',
    description: 'Unit tests, edge cases, error scenarios',
    icon: '✅',
    countKey: 'tests',
    countLabel: (n) => (n === 1 ? '1 test written' : `${n} tests written`),
  },
  synthesizer: {
    label: 'Synthesizer',
    description: 'Merges all findings, ranks by severity, final report',
    icon: '🧠',
    countKey: 'findings',
    countLabel: (n) => (n === 1 ? '1 total finding' : `${n} total findings`),
  },
}

function SpinnerIcon() {
  return (
    <svg
      className="w-5 h-5 text-blue-400 spin"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
      </svg>
    </div>
  )
}

function ErrorIcon() {
  return (
    <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
      </svg>
    </div>
  )
}

function IdleIcon() {
  return <div className="w-5 h-5 rounded-full border-2 border-slate-600 bg-slate-700 flex-shrink-0" />
}

function AgentRow({ agentId, statusInfo }) {
  const config = AGENT_CONFIG[agentId]
  if (!config) return null

  const status = statusInfo?.status || 'idle'
  const result = statusInfo?.result

  const getCount = () => {
    if (!result || status !== 'complete') return null
    const arr = result[config.countKey]
    if (!Array.isArray(arr)) return null
    return arr.length
  }

  const count = getCount()

  const rowStyle = {
    idle: 'border-slate-700 bg-slate-800/50',
    running: 'border-blue-500/50 bg-blue-900/20',
    complete: 'border-emerald-500/40 bg-emerald-900/10',
    error: 'border-red-500/40 bg-red-900/10',
  }

  return (
    <div
      className={`agent-row flex items-center gap-3 p-3 rounded-xl border ${rowStyle[status] || rowStyle.idle}`}
    >
      <div className="flex-shrink-0">
        {status === 'idle' && <IdleIcon />}
        {status === 'running' && <SpinnerIcon />}
        {status === 'complete' && <CheckIcon />}
        {status === 'error' && <ErrorIcon />}
      </div>

      <div className="text-xl flex-shrink-0 select-none">{config.icon}</div>

      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-slate-200 leading-tight">{config.label}</div>
        <div className="text-xs text-slate-500 mt-0.5 leading-tight truncate">{config.description}</div>
      </div>

      {status === 'complete' && count !== null && (
        <div
          className={`flex-shrink-0 text-xs font-bold px-2 py-1 rounded-full animate-fade-in ${
            count === 0
              ? 'bg-emerald-900/60 text-emerald-400 border border-emerald-700/50'
              : agentId === 'test_writer'
              ? 'bg-blue-900/60 text-blue-400 border border-blue-700/50'
              : 'bg-red-900/60 text-red-400 border border-red-700/50'
          }`}
        >
          {count === 0 ? '✓ Clear' : config.countLabel(count)}
        </div>
      )}

      {status === 'running' && (
        <div className="flex-shrink-0 text-xs text-blue-400 animate-pulse">analyzing...</div>
      )}

      {status === 'error' && (
        <div className="flex-shrink-0 text-xs text-red-400">failed</div>
      )}
    </div>
  )
}

export default function AgentStatusPanel({ agentStatuses }) {
  const agentOrder = ['bug_detector', 'security', 'performance', 'refactor', 'test_writer', 'synthesizer']

  const activeCount = agentOrder.filter(
    (id) => agentStatuses[id]?.status === 'running'
  ).length

  const doneCount = agentOrder.filter(
    (id) => agentStatuses[id]?.status === 'complete'
  ).length

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Agent Status</h2>
        {(activeCount > 0 || doneCount > 0) && (
          <span className="text-xs text-slate-500">
            {doneCount}/{agentOrder.length} complete
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2 flex-1">
        {agentOrder.map((agentId) => (
          <AgentRow
            key={agentId}
            agentId={agentId}
            statusInfo={agentStatuses[agentId]}
          />
        ))}
      </div>

      {doneCount === agentOrder.length && (
        <div className="mt-3 text-center text-xs text-emerald-400 animate-fade-in">
          Analysis complete
        </div>
      )}
    </div>
  )
}
