import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight, Battery, Compass, Cpu, FastForward, Play, RefreshCw,
  RotateCcw, Waves, Wifi, WifiOff, Zap,
} from 'lucide-react'
import { SwarmApi } from '../api/swarmApi'
import type { ApiResponse, SwarmAgent, SwarmSnapshot } from '../types/swarm'

interface SwarmCommandViewProps {
  onNavigateToMissions: () => void
  onNavigateToResilience: () => void
}

const agentTypes = {
  DRONE_SURVEY: { label: 'Aerial drone', color: '#60a5fa', short: 'UAV' },
  ROV_DEPTH: { label: 'Surface vessel', color: '#2dd4bf', short: 'USV' },
  RELAY_NODE: { label: 'Mesh relay', color: '#fbbf24', short: 'RLY' },
  GROUND_SENSOR: { label: 'Ground scout', color: '#c4b5fd', short: 'UGV' },
}

function agentLabel(agent: SwarmAgent) {
  return `${agentTypes[agent.type].short}-${agent.id.split('_').at(-1)}`
}

function agentStatus(agent: SwarmAgent) {
  if (agent.connectivity === 'DISCONNECTED') return 'Offline'
  return agent.status === 'ON_MISSION' ? 'On mission' : 'Standby'
}

const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-45 enabled:cursor-pointer'

function FleetGrid({ snapshot, selectedId, onSelect }: {
  snapshot: SwarmSnapshot
  selectedId: string | undefined
  onSelect: (id: string) => void
}) {
  const [width, height] = snapshot.gridSize
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 text-white" aria-labelledby="grid-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-slate-800 px-5 py-4">
        <h2 id="grid-heading" className="flex items-center gap-2.5 text-base font-semibold">
          <Compass className="size-4 text-sky-300" aria-hidden="true" /> Fleet map
        </h2>
        <span className="font-mono text-xs text-slate-400">{width} × {height} simulation grid</span>
      </div>
      <div className="px-3 pb-4 pt-3 sm:px-5">
        <div className="mx-auto max-w-[520px]">
          <div className="mb-1 flex justify-between px-0.5 font-mono text-[10px] text-slate-400" aria-hidden="true">
            <span>0, 0</span>
            <span>{width - 1}, 0</span>
          </div>
          <div className="relative rounded-lg border border-slate-700 bg-[#101d31]" style={{ aspectRatio: `${width} / ${height}` }}>
            <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
              <defs>
                <pattern id="swarm-grid-cell" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path d="M 1 0 H 0 V 1" fill="none" stroke="#2b4058" strokeWidth=".04" />
                </pattern>
                <pattern id="swarm-grid-block" width=".25" height=".25" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <rect width=".25" height=".25" fill="#334155" />
                  <path d="M 0 0 V .25" stroke="#77879d" strokeWidth=".12" />
                </pattern>
              </defs>
              <rect width={width} height={height} fill="url(#swarm-grid-cell)" />
              {snapshot.obstacles.map(([x, y]) => (
                <rect key={`${x},${y}`} x={x + .06} y={y + .06} width=".88" height=".88" rx=".08" fill="url(#swarm-grid-block)" />
              ))}
              {snapshot.agents.map((agent) => {
                const target = agent.route.at(-1)
                if (!target || agent.route.length < 2 || agent.connectivity === 'DISCONNECTED') return null
                const color = agentTypes[agent.type].color
                return (
                  <g key={agent.id} opacity={selectedId === agent.id ? 1 : .7}>
                    <polyline
                      points={agent.route.map(([x, y]) => `${x + .5},${y + .5}`).join(' ')}
                      fill="none" stroke={color} strokeWidth=".095" strokeDasharray=".22 .14" strokeLinejoin="round"
                    />
                    <circle cx={target[0] + .5} cy={target[1] + .5} r=".18" fill="#101d31" stroke={color} strokeWidth=".085" />
                  </g>
                )
              })}
            </svg>
            {snapshot.agents.map((agent) => {
              const selected = agent.id === selectedId
              const offline = agent.connectivity === 'DISCONNECTED'
              const label = agentLabel(agent)
              return (
                <button
                  type="button"
                  key={agent.id}
                  title={`${label} · ${agentStatus(agent)} · (${agent.position.x}, ${agent.position.y})`}
                  aria-label={`Select ${label} on map`}
                  aria-pressed={selected}
                  onClick={() => onSelect(agent.id)}
                  className={`absolute flex min-h-6 min-w-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md border bg-slate-950 px-0.5 font-mono text-[8px] font-bold transition-[top,left,box-shadow] duration-300 sm:min-h-7 sm:px-1.5 sm:text-[10px] ${selected ? 'z-10 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'z-[1] hover:z-10 hover:ring-1 hover:ring-white'}`}
                  style={{
                    left: `${(agent.position.x + .5) / width * 100}%`,
                    top: `${(agent.position.y + .5) / height * 100}%`,
                    color: offline ? '#fda4af' : agentTypes[agent.type].color,
                    borderColor: offline ? '#fb7185' : agentTypes[agent.type].color,
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
          <div className="mt-1 flex justify-between px-0.5 font-mono text-[10px] text-slate-400" aria-hidden="true">
            <span>0, {height - 1}</span>
            <span>{width - 1}, {height - 1}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800 px-5 py-3 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-sky-300" /> Planned route</span>
        <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full border border-teal-200" /> Destination</span>
        <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-sm border border-slate-400 bg-slate-600" /> Obstacle</span>
      </div>
    </section>
  )
}

export function SwarmCommandView({ onNavigateToMissions, onNavigateToResilience }: SwarmCommandViewProps) {
  const [snapshot, setSnapshot] = useState<SwarmSnapshot | null>(null)
  const [selectedId, setSelectedId] = useState<string>()
  const [pending, setPending] = useState<string>()
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [refreshError, setRefreshError] = useState('')
  const runState = useRef({ mounted: false, revision: 0, busy: false })

  const applySnapshot = useCallback((res: ApiResponse<SwarmSnapshot>, revision: number) => {
    const run = runState.current
    if (!run.mounted || run.revision !== revision) return
    if (res.status === 'success') {
      setSnapshot(res.data)
      setRefreshError('')
    } else {
      setRefreshError(res.error?.message ?? 'Fleet telemetry is unavailable.')
    }
  }, [])

  const refresh = useCallback(async () => {
    const revision = runState.current.revision
    const res = await SwarmApi.getSwarmState()
    applySnapshot(res, revision)
    return res
  }, [applySnapshot])

  useEffect(() => {
    const run = runState.current
    run.mounted = true
    const loop = { pending: false }
    function poll() {
      if (run.busy || loop.pending) return
      loop.pending = true
      void refresh().finally(() => { loop.pending = false })
    }

    poll()
    const timer = setInterval(poll, 2000)
    return () => {
      run.mounted = false
      run.revision++
      clearInterval(timer)
    }
  }, [refresh])

  async function perform<T>(label: string, command: () => Promise<ApiResponse<T>>, statusText: (data: T) => string, refreshAfter = true) {
    const run = runState.current
    if (run.busy) return
    run.busy = true
    run.revision++
    setPending(label)
    setMessage('')
    setActionError('')
    try {
      const res = await command()
      if (!run.mounted) return
      if (res.status === 'success') {
        setMessage(statusText(res.data))
      } else {
        setActionError(`${label} failed. ${res.error?.message ?? 'Try again.'}`)
      }
      if (refreshAfter) await refresh()
    } catch (error) {
      if (run.mounted) setActionError(error instanceof Error ? error.message : 'The simulation command failed.')
    } finally {
      run.busy = false
      if (run.mounted) setPending(undefined)
    }
  }

  const selected = snapshot?.agents.find((agent) => agent.id === selectedId) ?? snapshot?.agents[0]
  const mission = snapshot?.missions.find((entry) => entry.id === selected?.currentMissionId)
  const inProgress = snapshot?.missions.filter((entry) => entry.status === 'IN_PROGRESS' || entry.status === 'ASSIGNED').length ?? 0
  const queued = snapshot?.missions.filter((entry) => entry.status === 'PENDING' || entry.status === 'REASSIGNED').length ?? 0
  const completed = snapshot?.missions.filter((entry) => entry.status === 'COMPLETED').length ?? 0
  const canStep = (inProgress + queued) > 0
  const canControl = Boolean(snapshot && !pending && !refreshError)
  const offline = selected?.connectivity === 'DISCONNECTED'
  const linkAction = offline ? 'Reconnect' : 'Disconnect'
  const LinkIcon = offline ? Wifi : WifiOff

  const step = (count: number) => perform(
    'Advance simulation',
    () => SwarmApi.stepSimulation(count),
    ({ steps_executed }) => `Advanced ${steps_executed} simulation ${steps_executed === 1 ? 'step' : 'steps'}.`,
  )

  return (
    <div className="space-y-5 pb-8 text-slate-900">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
            <Waves className="size-4" aria-hidden="true" /> Flood response simulation
          </div>
          <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Swarm command</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Launch a flood scenario, track the fleet, and test how missions recover from signal loss.</p>
        </div>
        {snapshot && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-700">
              {snapshot.source === 'backend' ? 'Backend simulation' : 'Browser demo'}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${snapshot.coordinator.status === 'HEALTHY' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
              <Cpu className="size-3.5" aria-hidden="true" /> Coordinator {snapshot.coordinator.status === 'HEALTHY' ? 'online' : 'offline'}
            </span>
          </div>
        )}
      </header>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 sm:px-5" aria-label="Simulation controls">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canControl}
            onClick={() => void perform('Launch scenario', SwarmApi.activateSwarm, ({ missions_generated }) =>
              missions_generated === 0 ? 'The scenario already has missions running or queued.' : `Launched the scenario with ${missions_generated} missions.`)}
            className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white enabled:hover:bg-blue-800 disabled:cursor-default disabled:opacity-45"
          >
            <Zap className="size-4" aria-hidden="true" /> Launch scenario
          </button>
          <button type="button" disabled={!canControl || !canStep} onClick={() => void step(1)} className={secondaryButton}>
            <Play className="size-4" aria-hidden="true" /> Step
          </button>
          <button type="button" disabled={!canControl || !canStep} onClick={() => void step(5)} className={secondaryButton}>
            <FastForward className="size-4" aria-hidden="true" /> +5 steps
          </button>
          <button type="button" disabled={!canControl} onClick={() => void perform('Reset simulation', SwarmApi.resetSimulation, () => 'Simulation reset. The fleet is on standby.')} className={secondaryButton}>
            <RotateCcw className="size-4" aria-hidden="true" /> Reset
          </button>
          <button type="button" disabled={Boolean(pending)} onClick={() => void perform('Refresh', refresh, () => 'Fleet refreshed.', false)} className={secondaryButton}>
            <RefreshCw className="size-4" aria-hidden="true" /> Refresh
          </button>
          {snapshot && <span className="ml-auto rounded-lg bg-slate-200/60 px-3 py-2 font-mono text-xs font-bold text-slate-700">STEP {snapshot.stepCount}</span>}
        </div>
        <p role="status" className="mt-2.5 text-sm text-slate-600">
          {pending ? `${pending}…` : message || (snapshot ? (
            snapshot.missions.length ? 'Advance the grid to move agents along their routes.' : 'Launch the high-flow scenario to assign the fleet its first missions.'
          ) : 'Connecting to the simulator…')}
        </p>
        {(actionError || refreshError) && (
          <div role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
            {actionError && <p>{actionError}</p>}
            {refreshError && <p>Fleet refresh failed. {refreshError} {snapshot && 'Showing the last received snapshot.'}</p>}
          </div>
        )}
      </section>

      {snapshot && (
        <>
          <dl className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 sm:grid-cols-4 sm:divide-y-0">
            {[
              { title: 'Fleet online', value: `${snapshot.coordinator.activeAgents} / ${snapshot.agents.length}` },
              { title: 'In progress', value: inProgress },
              { title: 'Queued', value: queued },
              { title: 'Completed', value: completed },
            ].map(({ title, value }) => (
              <div key={title} className="px-4 py-3 sm:px-5">
                <dt className="text-xs font-semibold text-slate-600">{title}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
            <FleetGrid snapshot={snapshot} selectedId={selected?.id} onSelect={setSelectedId} />
            <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="fleet-heading">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
                <h2 id="fleet-heading" className="text-base font-semibold">Agent telemetry</h2>
                <button type="button" onClick={onNavigateToResilience} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
                  Network resilience <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
              <ul className="divide-y divide-slate-100 px-2 py-1">
                {snapshot.agents.map((agent) => (
                  <li key={agent.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(agent.id)}
                      aria-pressed={agent.id === selected?.id}
                      className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-xs hover:bg-slate-50 aria-pressed:bg-blue-50"
                    >
                      <span className="w-12 shrink-0 font-mono font-bold text-slate-800">{agentLabel(agent)}</span>
                      <span className="grow text-slate-600">{agentTypes[agent.type].label}</span>
                      <span className={`shrink-0 font-semibold ${agent.connectivity === 'DISCONNECTED' ? 'text-rose-700' : 'text-slate-700'}`}>{agentStatus(agent)}</span>
                      <span className="w-10 shrink-0 text-right font-mono text-slate-600">{agent.batteryPct}%</span>
                    </button>
                  </li>
                ))}
              </ul>
              {selected && (
                <div className="space-y-3 border-t border-slate-200 bg-slate-50 px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">{agentLabel(selected)} <span className="font-medium text-slate-600">/ {agentTypes[selected.type].label}</span></h3>
                    <button
                      type="button"
                      disabled={!canControl}
                      onClick={() => void perform(
                        linkAction,
                        () => offline ? SwarmApi.reconnectAgent(selected.id) : SwarmApi.disconnectAgent(selected.id),
                        () => `${agentLabel(selected)} ${offline ? 'reconnected' : 'disconnected'}.`,
                      )}
                      className={`${secondaryButton} ${offline ? 'text-emerald-800' : 'text-rose-800'}`}
                    >
                      <LinkIcon className="size-4" aria-hidden="true" /> {linkAction}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5"><Compass className="size-3.5" aria-hidden="true" /> ({selected.position.x}, {selected.position.y})</span>
                    <span className="inline-flex items-center gap-1.5"><Battery className="size-3.5" aria-hidden="true" /> {selected.batteryPct}% battery</span>
                    <span>{Math.max(0, selected.route.length - 1)} waypoints left</span>
                  </div>
                  <p className="text-sm text-slate-700">{mission?.title ?? 'No active mission'}</p>
                </div>
              )}
              <div className="border-t border-slate-200 px-5 py-3">
                <button type="button" onClick={onNavigateToMissions} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-blue-700 hover:underline">
                  Open mission queue <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
