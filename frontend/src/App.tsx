import React, { lazy, Suspense } from 'react'
import { RiverDataProvider, useRiverData } from './context/RiverDataContext'
import { Header } from './components/layout/Header'
import { LoadingState } from './components/common/LoadingState'
import { ErrorBanner } from './components/common/ErrorBanner'
import { SwarmCommandView } from './views/SwarmCommandView'
import { ArrowUpRight } from 'lucide-react'

const TacticalGlobe3D = lazy(() => import('./components/globe/TacticalGlobe3D'))
const OverviewView = lazy(() => import('./views/OverviewView').then((view) => ({ default: view.OverviewView })))
const StationDetailPanel = lazy(() => import('./components/station/StationDetailPanel').then((view) => ({ default: view.StationDetailPanel })))
const ModelTrustView = lazy(() => import('./views/ModelTrustView').then((view) => ({ default: view.ModelTrustView })))
const PeakComparison = lazy(() => import('./components/spotlight/PeakComparison').then((view) => ({ default: view.PeakComparison })))
const FloodIntelligenceView = lazy(() => import('./views/FloodIntelligenceView').then((view) => ({ default: view.FloodIntelligenceView })))
const MissionControlView = lazy(() => import('./views/MissionControlView').then((view) => ({ default: view.MissionControlView })))
const NetworkResilienceView = lazy(() => import('./views/NetworkResilienceView').then((view) => ({ default: view.NetworkResilienceView })))
const EvaluationBenchmarkView = lazy(() => import('./views/EvaluationBenchmarkView').then((view) => ({ default: view.EvaluationBenchmarkView })))
const HistoricalReplayView = lazy(() => import('./views/HistoricalReplayView').then((view) => ({ default: view.HistoricalReplayView })))

const AppContent: React.FC = () => {
  const {
    status,
    scene,
    setScene,
    region,
    activeTab,
    setActiveTab,
    selectedStationId,
    setSelectedStationId,
    switchRegionAndEnterMap,
    reload,
  } = useRiverData()

  // Fullscreen Globe Mode if explicitly toggled to scene='globe'
  if (scene === 'globe') {
    return (
      <div className="relative w-full h-[calc(100vh-80px)]">
        <TacticalGlobe3D
          onSelectRegion={(reg) => {
            switchRegionAndEnterMap(reg)
          }}
          onSkipIntro={() => {
            setActiveTab('map')
            setScene('map')
          }}
        />
      </div>
    )
  }

  // The simulator and replay have their own data sources.
  const independentView = {
    swarm: <SwarmCommandView
      onNavigateToMissions={() => setActiveTab('missions')}
      onNavigateToResilience={() => setActiveTab('resilience')}
    />,
    missions: <MissionControlView />,
    replay: <HistoricalReplayView />,
    resilience: <NetworkResilienceView />,
    benchmarks: <EvaluationBenchmarkView />,
  }
  if (activeTab in independentView) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8">
        {independentView[activeTab as keyof typeof independentView]}
      </main>
    )
  }

  if (status.status === 'loading') {
    return <LoadingState />
  }

  if (status.status === 'error') {
    return (
      <ErrorBanner
        message={status.message}
        missingField={status.missingField}
        file={status.file}
        onRetry={reload}
      />
    )
  }

  const { data } = status
  const currentStation =
    data.stations.find((s) => s.station_id === selectedStationId) || data.stations[0]

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8">
      {/* 1. MAIN DASHBOARD: EXACT MATCH TO REFERENCE IMAGE 1 */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center min-h-[calc(100vh-180px)]">
          {/* Left Column: Bold Typography & Description matching Reference Image 1 */}
          <div className="lg:col-span-5 flex flex-col justify-center space-y-5">
            <h1 className="font-black italic uppercase tracking-tighter text-5xl sm:text-6xl xl:text-7xl text-black leading-[0.88] select-none">
              REAL-TIME<br />
              FLOOD<br />
              INTELLIGENCE.
            </h1>

            {/* Blue Wave Accent Line matching Reference Image 1 */}
            <div className="py-1">
              <svg
                className="w-24 h-4 text-[#2563EB]"
                viewBox="0 0 96 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2 8C8 2 16 2 22 8C28 14 36 14 42 8C48 2 56 2 62 8C68 14 76 14 82 8C88 2 94 2 94 8"
                  stroke="#2563EB"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p className="text-base sm:text-lg font-medium text-black/80 leading-relaxed max-w-md">
              Monitor rivers, predict risks and coordinate autonomous swarms for faster response.
            </p>

            <div className="pt-3">
              <button
                onClick={() => switchRegionAndEnterMap(region)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-black text-white hover:bg-black/90 font-bold text-sm shadow-md transition-all group cursor-pointer"
              >
                <span>Explore Globe</span>
                <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </button>
            </div>
          </div>

          {/* Right Column: Large Rounded Globe Container matching Reference Image 1 */}
          <div className="lg:col-span-7">
            <div className="w-full rounded-[2.5rem] border border-black/80 overflow-hidden bg-[#111417] shadow-2xl relative aspect-[16/11] min-h-[480px]">
              <TacticalGlobe3D
                onSelectRegion={(reg) => {
                  switchRegionAndEnterMap(reg)
                }}
                onSkipIntro={() => {
                  setActiveTab('map')
                  setScene('map')
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. RIVER CATCHMENT MAP: EXACT MATCH TO REFERENCE IMAGE 2 */}
      {activeTab === 'map' && (
        <OverviewView
          region={data.region}
          stations={data.stations}
          selectedStationId={selectedStationId}
          onSelectStation={setSelectedStationId}
          onNavigateToStation={(id) => {
            setSelectedStationId(id)
            setActiveTab('station')
          }}
        />
      )}

      {/* 3. STATION HYDROGRAPH & DETAIL VIEW: EXACT MATCH TO RIVER CATCHMENT MAP THEME */}
      {activeTab === 'station' && currentStation && (
        <div className="space-y-8 w-full max-w-7xl mx-auto">
          {/* Top Navigation Row: Cleanly separated so button never overlaps heading */}
          <div className="flex items-center justify-between pb-4 border-b border-black/10">
            <button
              onClick={() => setActiveTab('map')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-black/15 hover:border-black bg-white text-xs font-bold text-black transition shadow-xs cursor-pointer hover:bg-black/5"
            >
              &larr; Return to Catchment Map
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/5 border border-black/10 text-[11px] font-mono font-bold text-black uppercase">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
                {data.region === 'india' ? 'INDIA PROTOTYPE GAUGE' : 'USGS 22 BASIN GAUGE'}
              </span>
            </div>
          </div>

          {/* Prominent Centered Editorial Heading matching River Catchment Map */}
          <div className="flex flex-col items-center text-center pt-2 pb-6">
            <h1 className="font-black italic uppercase tracking-tighter text-4xl sm:text-5xl lg:text-6xl text-black leading-none select-none">
              STATION HYDROGRAPH TELEMETRY.
            </h1>

            {/* Blue Wave Accent Line matching Reference */}
            <div className="py-2.5">
              <svg
                className="w-24 h-4 text-[#2563EB]"
                viewBox="0 0 96 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2 8C8 2 16 2 22 8C28 14 36 14 42 8C48 2 56 2 62 8C68 14 76 14 82 8C88 2 94 2 94 8"
                  stroke="#2563EB"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p className="text-sm font-medium text-black/75 max-w-2xl mx-auto leading-relaxed">
              Real-time discharge observations vs predictive AI baseline with empirical backtest confidence intervals
            </p>
          </div>

          <StationDetailPanel
            station={currentStation}
            stations={data.stations}
            selectedStationId={selectedStationId}
            onSelectStation={setSelectedStationId}
            onBackToMap={() => setActiveTab('map')}
            validationRows={data.validationPredictions}
            predictionRows={data.predictions}
            modelResults={data.modelResults}
            isDemo={data.isDemo}
          />
        </div>
      )}

      {/* 4. MODEL TRUST */}
      {activeTab === 'trust' && (
        <ModelTrustView
          results={data.modelResults}
          stations={data.stations}
          onSelectStation={(id) => {
            setSelectedStationId(id)
            setActiveTab('station')
          }}
        />
      )}

      {/* 5. SPOTLIGHT & PEAK COMPARISON */}
      {activeTab === 'spotlight' && (
        <PeakComparison
          validationRows={data.validationPredictions}
          stations={data.stations}
          onSelectStation={(id) => {
            setSelectedStationId(id)
            setActiveTab('station')
          }}
        />
      )}

      {/* 6. FLOOD INTELLIGENCE VIEW */}
      {activeTab === 'flood' && (
        <FloodIntelligenceView
          stations={data.stations}
          selectedStationId={selectedStationId || data.stations[0]?.station_id || 'IND-BR-01'}
          onSelectStation={setSelectedStationId}
          onNavigateToSwarm={() => setActiveTab('swarm')}
        />
      )}

    </main>
  )
}

export function App() {
  return (
    <RiverDataProvider>
      <div className="min-h-screen bg-white text-black flex flex-col font-sans selection:bg-[#2563EB]/20 selection:text-black">
        <Header />
        <div className="flex-1">
          <Suspense fallback={<LoadingState />}>
            <AppContent />
          </Suspense>
        </div>
        <footer className="border-t border-black/10 bg-white py-6 px-6 sm:px-12 text-xs text-black/50">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="font-bold text-black text-xs">
              VEGA-MITI &middot; Real-Time Flood Intelligence & Multi-Agent Swarm Coordination
            </span>
            <span className="text-[11px] text-black/50 font-mono">
              USGS Gauging Network &bull; High-Resolution 3D Relief Terrain &bull; Interactive Global Earth
            </span>
          </div>
        </footer>
      </div>
    </RiverDataProvider>
  )
}

export default App
