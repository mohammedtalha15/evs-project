import type { AgentType, GridPoint, NetworkEventLog, SwarmAgent, SwarmMission, SwarmSnapshot } from '../types/swarm'

const gridSize: GridPoint = [20, 20]
const obstacles: GridPoint[] = [[7, 8], [7, 9], [7, 10], [14, 12], [14, 13], [14, 14]]
const blocked = new Set(obstacles.map((point) => point.join(',')))
const fleet = [
  { id: 'DRONE_AERIAL_1', name: 'Aerial drone 1', type: 'DRONE_SURVEY', position: { x: 1, y: 1 }, batteryPct: 95 },
  { id: 'DRONE_AERIAL_2', name: 'Aerial drone 2', type: 'DRONE_SURVEY', position: { x: 18, y: 1 }, batteryPct: 88 },
  { id: 'USV_RIVER_1', name: 'Surface vessel 1', type: 'ROV_DEPTH', position: { x: 5, y: 10 }, batteryPct: 92 },
  { id: 'USV_RIVER_2', name: 'Surface vessel 2', type: 'ROV_DEPTH', position: { x: 12, y: 10 }, batteryPct: 85 },
  { id: 'RELAY_NODE_1', name: 'Mesh relay', type: 'RELAY_NODE', position: { x: 10, y: 5 }, batteryPct: 90 },
  { id: 'GROUND_SCOUT_1', name: 'Ground scout', type: 'GROUND_SENSOR', position: { x: 2, y: 18 }, batteryPct: 78 },
] satisfies Pick<SwarmAgent, 'id' | 'name' | 'type' | 'position' | 'batteryPct'>[]

const role: Record<SwarmMission['type'], AgentType> = {
  GAUGE_VERIFY: 'DRONE_SURVEY',
  WATERWAY_SURVEY: 'ROV_DEPTH',
  COMM_RELAY: 'RELAY_NODE',
  SURFACE_EVAL: 'GROUND_SENSOR',
}

type MissionOrder = Pick<SwarmMission, 'title' | 'stationId' | 'stationName' | 'type' | 'priority' | 'details'>
type BrowserMission = SwarmMission & { target: GridPoint; expiresAt?: number }
const demoOrders = [
  { stationId: '01570500', stationName: 'Susquehanna at Harrisburg', title: 'Emergency crest verification', type: 'GAUGE_VERIFY', priority: 'CRITICAL', target: [11, 5] },
  { stationId: '01570500', stationName: 'Susquehanna at Harrisburg', title: 'Downstream surveillance', type: 'SURFACE_EVAL', priority: 'HIGH', target: [12, 6] },
  { stationId: '01638500', stationName: 'Potomac at Point of Rocks', title: 'Surface flow monitoring', type: 'WATERWAY_SURVEY', priority: 'HIGH', target: [9, 11] },
  { stationId: '01638500', stationName: 'Potomac at Point of Rocks', title: 'Network relay bridge', type: 'COMM_RELAY', priority: 'HIGH', target: [8, 11] },
] satisfies (Omit<MissionOrder, 'details'> & { target: GridPoint })[]

function findRoute(start: GridPoint, goal: GridPoint): GridPoint[] {
  const queue: GridPoint[][] = [[start]]
  const visited = new Set([start.join(',')])
  const directions: GridPoint[] = [[-1, 0], [0, -1], [0, 1], [1, 0]]

  for (let index = 0; index < queue.length; index++) {
    const path = queue[index]
    const [x, y] = path[path.length - 1]
    if (x === goal[0] && y === goal[1]) return path
    for (const [dx, dy] of directions) {
      const next: GridPoint = [x + dx, y + dy]
      const key = next.join(',')
      if (next[0] < 0 || next[0] >= gridSize[0] || next[1] < 0 || next[1] >= gridSize[1] || blocked.has(key) || visited.has(key)) continue
      visited.add(key)
      queue.push([...path, next])
    }
  }
  return []
}

export class BrowserSwarm {
  private agents: SwarmAgent[] = []
  private missions: BrowserMission[] = []
  private logs: NetworkEventLog[] = []
  private stepCount = 0
  private nextId = 0
  private online = true

  constructor() {
    this.reset()
  }

  reset() {
    this.agents = fleet.map((agent) => ({
      ...agent,
      position: { ...agent.position },
      route: [],
      connectivity: 'CONNECTED',
      status: 'IDLE',
      bufferedEventCount: 0,
    }))
    this.missions = []
    this.logs = []
    this.stepCount = 0
    this.nextId = 0
    this.online = true
    return { reset_status: 'COMPLETED', simulation_state: 'NORMAL' }
  }

  snapshot(): SwarmSnapshot {
    const connected = this.agents.filter((agent) => agent.connectivity === 'CONNECTED').length
    return structuredClone({
      source: 'browser',
      stepCount: this.stepCount,
      gridSize,
      obstacles,
      agents: this.agents,
      missions: this.missions.map((mission) => ({
        ...mission,
        remainingLeaseSec: this.remainingSeconds(mission),
      })),
      coordinator: {
        status: this.online ? 'HEALTHY' : 'FAILED',
        activeAgents: connected,
        disconnectedAgents: this.agents.length - connected,
        bufferedEventsCount: this.agents.reduce((count, agent) => count + agent.bufferedEventCount, 0),
        lastSyncTimestamp: new Date().toISOString(),
        heartbeatIntervalMs: 2000,
      },
    })
  }

  activate() {
    let generated = 0
    for (const order of demoOrders) {
      if (this.missions.some((mission) => mission.stationId === order.stationId && mission.type === order.type && mission.status !== 'COMPLETED')) continue
      this.queue({ ...order, details: 'Part of the simulated high-flow scenario.' }, order.target)
      generated++
    }
    this.allocate()
    return { missions_generated: generated }
  }

  dispatch(order: MissionOrder) {
    const target = demoOrders.find((entry) => entry.stationId === order.stationId)?.target ?? [4, 16]
    const mission = this.queue(order, target)
    this.allocate()
    return { ...mission, remainingLeaseSec: this.remainingSeconds(mission) }
  }

  step(steps: number) {
    for (let i = 0; i < steps; i++) {
      this.allocate()
      for (const agent of this.agents) {
        if (agent.status !== 'ON_MISSION' || !agent.currentMissionId) continue
        const mission = this.missions.find((entry) => entry.id === agent.currentMissionId)
        if (!mission) continue
        if (agent.route.length > 1) {
          agent.route = agent.route.slice(1)
          const [x, y] = agent.route[0]
          agent.position = { x, y }
          agent.batteryPct = Math.max(0, agent.batteryPct - 0.5)
          if (!this.online) agent.bufferedEventCount++
        }
        if (agent.route.length <= 1) {
          mission.status = 'COMPLETED'
          this.release(agent, mission)
        }
      }
      this.stepCount++
    }
    return { steps_executed: steps }
  }

  changeLink(agentId: string, connected: boolean) {
    const agent = this.agents.find((entry) => entry.id === agentId)
    if (!agent) throw new Error(`Agent ${agentId} not found.`)
    agent.connectivity = connected ? 'CONNECTED' : 'DISCONNECTED'
    agent.status = connected ? (agent.currentMissionId ? 'ON_MISSION' : 'IDLE') : 'FAULT'

    const mission = this.missions.find((entry) => entry.id === agent.currentMissionId)
    if (!connected && mission) {
      mission.status = 'REASSIGNED'
      mission.assignedAgentId = undefined
      this.release(agent, mission)
    }
    agent.bufferedEventCount = connected && this.online ? 0 : agent.bufferedEventCount + 1
    this.log(connected ? 'SYNC_RESTORED' : 'DISCONNECT', `${agent.name} ${connected ? 'reconnected' : 'disconnected'}.`, agentId)
    this.allocate()
  }

  changeCoordinator(online: boolean) {
    this.online = online
    this.log(online ? 'SYNC_RESTORED' : 'COORDINATOR_FAIL', `Coordinator ${online ? 'restored' : 'offline'}.`)
    if (online) {
      for (const agent of this.agents) {
        if (agent.connectivity === 'CONNECTED') agent.bufferedEventCount = 0
      }
      this.allocate()
    }
  }

  events() {
    return [...this.logs]
  }

  private queue(order: MissionOrder, target: GridPoint): BrowserMission {
    const mission: BrowserMission = {
      ...order,
      id: `DEMO-${String(++this.nextId).padStart(3, '0')}`,
      target,
      status: 'PENDING',
      leaseDurationSec: 45,
      remainingLeaseSec: 0,
    }
    this.missions.push(mission)
    return mission
  }

  private remainingSeconds(mission: BrowserMission) {
    return Math.max(0, Math.ceil(((mission.expiresAt ?? 0) - Date.now()) / 1000))
  }

  private release(agent: SwarmAgent, mission: BrowserMission) {
    agent.currentMissionId = undefined
    agent.route = []
    agent.status = agent.connectivity === 'CONNECTED' ? 'IDLE' : 'FAULT'
    mission.expiresAt = undefined
  }

  private allocate() {
    for (const agent of this.agents) {
      const mission = this.missions.find((entry) => entry.id === agent.currentMissionId)
      if (mission && !this.remainingSeconds(mission)) {
        mission.status = 'REASSIGNED'
        mission.assignedAgentId = undefined
        this.release(agent, mission)
      }
    }
    if (!this.online) return

    const priorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
    const queued = this.missions
      .filter((mission) => mission.status === 'PENDING' || mission.status === 'REASSIGNED')
      .sort((left, right) => priorities.indexOf(left.priority) - priorities.indexOf(right.priority))
    for (const mission of queued) {
      const candidates = this.agents
        .filter((agent) => agent.status === 'IDLE' && agent.type === role[mission.type])
        .map((agent) => {
          const route = findRoute([agent.position.x, agent.position.y], mission.target)
          return { agent, route, score: agent.batteryPct * 0.4 - (route.length - 1) * 3 }
        })
        .filter(({ route }) => route.length > 0)
        .sort((left, right) => right.score - left.score)
      const assignment = candidates[0]
      if (!assignment) continue
      const { agent, route } = assignment
      if (mission.status === 'REASSIGNED') this.log('REASSIGNED', `${mission.title} assigned to ${agent.name}.`, agent.id)
      agent.route = route
      agent.status = 'ON_MISSION'
      agent.currentMissionId = mission.id
      mission.assignedAgentId = agent.id
      mission.status = 'IN_PROGRESS'
      mission.expiresAt = Date.now() + mission.leaseDurationSec * 1000
    }
  }

  private log(type: NetworkEventLog['type'], message: string, agentId?: string) {
    this.logs.unshift({
      id: `EVT-${++this.nextId}`,
      timestamp: new Date().toISOString(),
      type,
      message,
      agentId,
      severity: type === 'DISCONNECT' || type === 'COORDINATOR_FAIL' ? 'critical' : 'info',
    })
    this.logs.length = Math.min(this.logs.length, 100)
  }
}
