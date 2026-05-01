import { useState } from 'react'
import CodeEditor, { DEFAULT_CODE } from './components/CodeEditor'
import AgentStatusPanel from './components/AgentStatusPanel'
import ReportViewer from './components/ReportViewer'
import LanguageSelector from './components/LanguageSelector'

const INITIAL_AGENT_STATUSES = {
  bug_detector: { status: 'idle', result: null },
  security: { status: 'idle', result: null },
  performance: { status: 'idle', result: null },
  refactor: { status: 'idle', result: null },
  test_writer: { status: 'idle', result: null },
  synthesizer: { status: 'idle', result: null },
}

function resetStatuses() {
  return Object.fromEntries(
    Object.keys(INITIAL_AGENT_STATUSES).map((k) => [k, { status: 'idle', result: null }])
  )
}

export default function App() {
  const [code, setCode] = useState(DEFAULT_CODE)
  const [language, setLanguage] = useState('python')
  const [isLoading, setIsLoading] = useState(false)
  const [agentStatuses, setAgentStatuses] = useState(INITIAL_AGENT_STATUSES)
  const [finalReport, setFinalReport] = useState(null)
  const [error, setError] = useState(null)
  const [isSynthesizing, setIsSynthesizing] = useState(false)

  const handleReview = async () => {
    if (isLoading || !code.trim()) return

    setIsLoading(true)
    setFinalReport(null)
    setError(null)
    setIsSynthesizing(false)
    setAgentStatuses(resetStatuses())

    try {
      const response = await fetch('/api/review/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, language }),
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`Server error ${response.status}: ${text}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data: ')) continue

          let data
          try {
            data = JSON.parse(trimmed.slice(6))
          } catch {
            continue
          }

          if (data.type === 'done') {
            setFinalReport(data.report)
            setIsSynthesizing(false)
            setIsLoading(false)
          } else if (data.agent) {
            if (data.agent === 'synthesizer' && data.status === 'running') {
              setIsSynthesizing(true)
            }
            if (data.agent === 'synthesizer' && data.status === 'complete') {
              setIsSynthesizing(false)
            }
            setAgentStatuses((prev) => ({
              ...prev,
              [data.agent]: { status: data.status, result: data.result ?? null },
            }))
          }
        }
      }
    } catch (err) {
      setError(err.message)
      setIsLoading(false)
      setIsSynthesizing(false)
      // Mark any still-running agents as errored
      setAgentStatuses((prev) => {
        const updated = { ...prev }
        Object.keys(updated).forEach((key) => {
          if (updated[key].status === 'running') {
            updated[key] = { ...updated[key], status: 'error' }
          }
        })
        return updated
      })
    }
  }

  const handleReset = () => {
    setIsLoading(false)
    setFinalReport(null)
    setError(null)
    setIsSynthesizing(false)
    setAgentStatuses(resetStatuses())
  }

  const codeLineCount = code.split('\n').length

  return (
    <div className="flex flex-col h-screen bg-slate-950">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between px-6 py-3 bg-slate-900 border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <div className="text-2xl select-none">🔍</div>
          <div>
            <h1 className="text-base font-bold text-slate-100 leading-tight">AI Code Reviewer</h1>
            <p className="text-xs text-slate-500">5 specialized Claude agents in parallel</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {error && (
            <div className="text-xs text-red-400 bg-red-950/60 border border-red-700/50 px-3 py-1.5 rounded-lg max-w-xs truncate">
              ⚠ {error}
            </div>
          )}
          <LanguageSelector language={language} onChange={setLanguage} />
          {(isLoading || finalReport) && (
            <button
              onClick={handleReset}
              className="px-3 py-2 text-sm font-medium rounded-lg bg-slate-800 text-slate-400
                         hover:text-slate-200 hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              Reset
            </button>
          )}
          <button
            onClick={handleReview}
            disabled={isLoading || !code.trim()}
            className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-all shadow-lg ${
              isLoading || !code.trim()
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-500 active:scale-95 shadow-blue-900/40'
            }`}
          >
            {isLoading ? (
              <>
                <svg className="w-4 h-4 spin" fill="none" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                  <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" className="opacity-75" />
                </svg>
                Analyzing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Analyze Code
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main 3-column layout */}
      <div className="flex flex-1 min-h-0 gap-0">
        {/* Left: Code Editor */}
        <div className="flex flex-col w-[42%] min-w-0 p-4 border-r border-slate-800">
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider">Editor</h2>
            <span className="text-xs text-slate-600">{codeLineCount} lines</span>
          </div>
          <div className="flex-1 min-h-0">
            <CodeEditor code={code} onChange={setCode} language={language} />
          </div>
        </div>

        {/* Middle: Agent Status */}
        <div className="flex flex-col w-[22%] min-w-0 p-4 border-r border-slate-800">
          <AgentStatusPanel agentStatuses={agentStatuses} />
        </div>

        {/* Right: Report */}
        <div className="flex flex-col flex-1 min-w-0 p-4">
          <ReportViewer report={finalReport} isSynthesizing={isSynthesizing} />
        </div>
      </div>
    </div>
  )
}
