import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen,
  Boxes, CalendarDays, CandlestickChart, Check, ChevronDown, CircleHelp,
  Clock3, Command, Crosshair, Gauge, Gem, Layers3, LayoutDashboard,
  LineChart, LockKeyhole, Menu, MoreHorizontal, Newspaper, Radio,
  Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Target, TrendingUp,
  WalletCards, X,
} from 'lucide-react'
import { analyzeDemoMarket, createDemoCandles } from './lib/analysis.js'
import TradingViewChart from './components/TradingViewChart.jsx'
import SetupsPage from './pages/SetupsPage.jsx'
import JournalPage from './pages/JournalPage.jsx'
import { makeJournalEntry, readJournal, writeJournal } from './lib/journal.js'

const timeframes = ['5m', '15m', '1h', '4h', '1d']
const localBridgeEnabled = import.meta.env.VITE_ENABLE_LOCAL_BRIDGE !== 'false'
const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Market chart', icon: CandlestickChart },
  { label: 'Setups', icon: Crosshair, badge: true },
  { label: 'Journal', icon: BookOpen },
]

function money(value) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function Logo() {
  return <div className="brand-lockup"><div className="brand-mark"><Gem size={19} strokeWidth={1.8} /></div><div><div className="brand-name">aurum<span>.</span></div><div className="brand-caption">MARKET INTELLIGENCE</div></div></div>
}

function Tag({ children, tone = 'neutral', dot = false }) {
  return <span className={`tag tag-${tone}`}>{dot && <i />}{children}</span>
}

function Sidebar({ active, onChange, mobileOpen, onClose, setupCount }) {
  return <>
    {mobileOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={onClose} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Logo /><button className="icon-button mobile-close" onClick={onClose} aria-label="Close menu"><X size={18} /></button></div>
      <div className="workspace-chip"><div className="workspace-avatar">G</div><div className="workspace-copy"><strong>Gold workspace</strong><span>Personal account</span></div><ChevronDown size={14} /></div>
      <div className="nav-label">WORKSPACE</div>
      <nav className="primary-nav">
        {navItems.map(({ label, icon: Icon, badge }) => <button key={label} className={`nav-item ${active === label ? 'nav-active' : ''}`} onClick={() => { onChange(label); onClose() }}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{badge && <span className="nav-badge">{setupCount}</span>}</button>)}
      </nav>
      <div className="nav-label nav-label-market">MARKET</div>
      <div className="market-watch"><div className="watch-icon">Au</div><div className="watch-copy"><strong>Gold Spot</strong><span>XAU / USD</span></div><span className="watch-active"><i /></span></div>
      <button className={`nav-item ${active === 'Economic calendar' ? 'nav-active' : ''}`} onClick={() => { onChange('Economic calendar'); onClose() }}><CalendarDays size={17} strokeWidth={1.8} /><span>Economic calendar</span></button>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-gem"><Sparkles size={15} /></div><strong>Better decisions,<br />one signal at a time.</strong><span>Analysis workspace</span><div className="upgrade-line"><i /></div><small>DEMO ENVIRONMENT</small></div><button className={`nav-item ${active === 'Settings' ? 'nav-active' : ''}`} onClick={() => { onChange('Settings'); onClose() }}><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></button><div className="profile-row"><div className="profile-avatar">TR</div><div className="profile-copy"><strong>Trader</strong><span>Free workspace</span></div><MoreHorizontal size={18} /></div></div>
    </aside>
  </>
}

function Topbar({ page, onMenu, onOpenSettings, feedStatus }) {
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <header className="topbar"><div className="topbar-left"><button className="icon-button menu-trigger" onClick={onMenu} aria-label="Open navigation"><Menu size={19} /></button><div className="breadcrumb">Workspace<span>/</span><strong>{page}</strong></div></div><div className="topbar-right"><div className={`environment-pill ${live ? 'environment-live' : stale ? 'environment-stale' : ''}`}><i /> {live ? 'EXNESS MT5' : stale ? 'STALE QUOTE' : 'DEMO DATA'} <span>·</span> {live ? 'LIVE' : stale ? 'CHECK FEED' : 'SIMULATED'}</div><div className="topbar-divider" /><button className="icon-button" aria-label="Help"><CircleHelp size={18} /></button><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><button className="topbar-avatar" onClick={onOpenSettings} aria-label="Open settings">HK</button></div></header>
}

function MetricCard({ icon: Icon, label, value, note, tone, extra }) {
  return <div className="metric-card"><div className="metric-head"><span className={`metric-icon ${tone}`}><Icon size={16} /></span><span className="metric-label">{label}</span><button className="tiny-more" aria-label={`More about ${label}`}><MoreHorizontal size={16} /></button></div><div className="metric-value">{value}</div><div className="metric-foot"><span className={tone === 'green' ? 'text-green' : tone === 'red' ? 'text-red' : 'text-muted'}>{note}</span>{extra && <span className="metric-extra">{extra}</span>}</div></div>
}

function PriceChart({ candles, analysis, timeframe, onTimeframe, showEma, setShowEma, showZones, setShowZones, fitContentRevision, feedStatus, liveData }) {
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <section className="panel chart-panel">
    <div className="panel-heading chart-heading"><div><div className="section-title-row"><h2>Price action</h2><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{live ? 'EXNESS LIVE' : stale ? 'STALE QUOTE' : 'SIMULATION'}</Tag></div><p>{live ? 'Broker OHLC bars · selected timeframe' : stale ? 'Showing last broker bars; current quote is stale' : 'Illustrative candles generated locally · not a live market feed'}</p></div><div className="chart-heading-actions"><button className="chart-action" onClick={() => setShowZones(!showZones)}><Layers3 size={15} /> Levels <i className={showZones ? 'switch-on' : ''} /></button><button className="chart-action" onClick={() => setShowEma(!showEma)}><SlidersHorizontal size={15} /> EMA <i className={showEma ? 'switch-on' : ''} /></button></div></div>
    <div className="chart-toolbar"><div className="timeframe-tabs">{timeframes.map((item) => <button className={timeframe === item ? 'time-active' : ''} key={item} onClick={() => onTimeframe(item)}>{item}</button>)}</div><div className="chart-tools"><span className="chart-mode"><CandlestickChart size={15} /> Candles <ChevronDown size={13} /></span><span className="chart-separator" /><span className="chart-live"><span className={`chart-live-dot ${live ? 'chart-live-dot-on' : ''}`} /> {live ? `${liveData?.symbol || 'XAUUSDm'} bars` : stale ? 'Last received bars' : 'Sample bars'}</span></div></div>
    <div className="chart-plot-wrap"><TradingViewChart candles={candles} analysis={analysis} timeframe={timeframe} showEma={showEma} showZones={showZones} fitContentRevision={fitContentRevision} live={live} stale={stale} digits={liveData?.specs?.digits || 3} /></div>
    <div className="chart-disclaimer"><ShieldCheck size={14} /><span>{live ? `Broker bars from ${liveData?.server || 'Exness MT5'} · received ${liveData?.tickTimeUtc ? new Date(liveData.tickTimeUtc).toLocaleTimeString() : 'just now'}.` : stale ? 'The quote is stale; reconnect MT5 before using this price.' : 'These sample bars are generated for interface preview. They do not represent current or historical XAUUSD prices.'}</span><a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="tv-credit">TradingView charts</a></div>
  </section>
}

function SignalPanel({ analysis, feedStatus, onViewSetups }) {
  const liveInput = feedStatus === 'live' || feedStatus === 'limited_history'
  const isWait = analysis.direction === 'WAIT'
  const directionTone = analysis.direction === 'BUY' ? 'green' : analysis.direction === 'SELL' ? 'red' : 'neutral'
  const checks = [
    { label: 'Trend alignment', value: analysis.bullish > analysis.bearish ? 'Leaning bullish' : analysis.bearish > analysis.bullish ? 'Leaning bearish' : 'Mixed', tone: analysis.bullish === analysis.bearish ? 'muted' : analysis.bullish > analysis.bearish ? 'green' : 'red' },
    { label: 'RSI momentum', value: analysis.rsi > 60 ? 'Strong' : analysis.rsi < 40 ? 'Weak' : 'Neutral', tone: analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'muted' },
    { label: 'Volatility', value: analysis.atr > 3.1 ? 'Elevated' : 'Moderate', tone: analysis.atr > 3.1 ? 'gold' : 'muted' },
  ]
  return <section className="panel signal-panel"><div className="panel-heading"><div><div className="section-title-row"><h2>Analysis snapshot</h2><Tag tone={liveInput ? 'green' : 'gold'} dot>{liveInput ? 'LIVE RULE PREVIEW' : 'RULE-BASED DEMO'}</Tag></div><p>{liveInput ? 'Live MT5 bars · no connected AI service' : 'Sample bars · no connected AI service'}</p></div><button className="tiny-more" aria-label="More signal options"><MoreHorizontal size={17} /></button></div>
    <div className={`signal-status ${directionTone}`}><div className="signal-status-icon">{isWait ? <Clock3 size={18} /> : analysis.direction === 'BUY' ? <ArrowUpRight size={19} /> : <ArrowDownRight size={19} />}</div><div className="signal-status-copy"><span>MARKET BIAS</span><strong>{analysis.direction === 'WAIT' ? 'Wait for confirmation' : `${analysis.direction} bias`}</strong></div><div className="signal-score"><strong>{analysis.confidence}%</strong><span>alignment score</span></div></div>
    <div className="score-track"><i style={{ width: `${analysis.confidence}%` }} /></div><div className="signal-note"><Sparkles size={15} /><span>{liveInput ? 'Local rules compare broker-bar EMA, RSI and MACD alignment. This score is not win probability.' : 'Demo rules compare EMA, RSI and MACD alignment. This score is not win probability.'}</span></div>
    <div className="signal-checks">{checks.map((check) => <div className="signal-check" key={check.label}><span className="check-label"><i className={check.tone} />{check.label}</span><span className={`check-value ${check.tone}`}>{check.value}</span></div>)}</div>
    <div className="trade-levels"><div className="trade-levels-heading"><span>TRADE PLAN</span><Tag tone="neutral">{isWait ? 'NOT ACTIVE' : liveInput ? 'LEVELS PENDING' : 'DEMO ONLY'}</Tag></div><div className="empty-trade-plan"><div className="empty-trade-icon"><LockKeyhole size={15} /></div><div><strong>{isWait ? 'No directional candidate' : liveInput ? 'Risk levels not calculated' : 'Sample setup only'}</strong><span>{liveInput ? 'Confirm the stop distance and pip convention before calculating entry or targets.' : 'Sample prices and setup levels are not valid for trading.'}</span></div></div></div>
    <button className="secondary-button signal-button" type="button" onClick={onViewSetups}>View setup details <ArrowRight size={15} /></button>
  </section>
}

function IndicatorPanel({ analysis, liveInput }) {
  const indicators = [
    { name: 'RSI', period: '14', value: analysis.rsi.toFixed(1), text: analysis.rsi > 60 ? 'Bullish momentum' : analysis.rsi < 40 ? 'Bearish momentum' : 'Inside neutral range', position: `${Math.max(3, Math.min(97, analysis.rsi))}%`, tone: analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'gold' },
    { name: 'EMA 20 / 50', period: 'Trend', value: analysis.ema20 > analysis.ema50 ? 'Bullish' : 'Bearish', text: 'Short-term alignment', tone: analysis.ema20 > analysis.ema50 ? 'green' : 'red' },
    { name: 'EMA 200', period: 'Long trend', value: analysis.historyReady ? analysis.price > analysis.ema200 ? 'Above' : 'Below' : 'Need 200 bars', text: analysis.historyReady ? 'Price vs. long EMA' : `${analysis.barsAnalyzed} bars loaded`, tone: analysis.historyReady ? analysis.price > analysis.ema200 ? 'green' : 'red' : 'muted' },
    { name: 'MACD', period: '12 / 26 / 9', value: analysis.macd > analysis.macdSignal ? 'Positive' : 'Negative', text: 'Momentum cross', tone: analysis.macd > analysis.macdSignal ? 'green' : 'red' },
    { name: 'ATR', period: '14', value: `$${analysis.atr.toFixed(2)}`, text: 'Average candle range', tone: analysis.atr > 3.1 ? 'gold' : 'muted' },
    { name: 'VWAP', period: 'Session', value: 'Unavailable', text: 'Needs provider volume', tone: 'muted' },
  ]
  return <section className="panel indicator-panel"><div className="panel-heading compact-heading"><div><h2>Technical indicators</h2><p>{liveInput ? 'Calculated from Exness MT5 bars' : 'Calculated from simulated candles'}</p></div><button className="text-button">Details <ArrowRight size={14} /></button></div><div className="indicator-list">{indicators.map((item) => <div className="indicator-row" key={item.name}><div className="indicator-title"><strong>{item.name}</strong><span>{item.period}</span></div><div className="indicator-mid">{item.name === 'RSI' ? <div className="rsi-track"><i style={{ left: item.position }} /></div> : <span className="indicator-description">{item.text}</span>}</div><div className="indicator-result"><strong className={`text-${item.tone}`}>{item.value}</strong><span>{item.text}</span></div></div>)}</div></section>
}

function StructurePanel({ analysis, liveInput }) {
  return <section className="panel structure-panel"><div className="panel-heading compact-heading"><div><h2>Structure & liquidity</h2><p>{liveInput ? 'Heuristics from Exness MT5 bars' : 'Heuristic preview from sample candles'}</p></div><button className="tiny-more" aria-label="More structure options"><MoreHorizontal size={17} /></button></div><div className="structure-summary"><div className="structure-icon"><Boxes size={17} /></div><div><span>MARKET STRUCTURE</span><strong>{analysis.structure}</strong></div><Tag tone={liveInput ? 'green' : 'gold'}>{liveInput ? 'LIVE BARS' : 'DEMO'}</Tag></div><div className="structure-levels"><div className="structure-level"><span className="structure-level-name"><i className="level-dot resistance-dot" />Potential resistance</span><strong>${money(analysis.resistance)}</strong></div><div className="structure-level"><span className="structure-level-name"><i className="level-dot support-dot" />Potential support</span><strong>${money(analysis.support)}</strong></div></div><div className="structure-foot"><Activity size={14} /><span>Zones are price-range heuristics, not confirmed institutional activity.</span></div></section>
}

function NewsPanel() {
  return <section className="panel news-panel"><div className="panel-heading compact-heading"><div><div className="section-title-row"><h2>Economic calendar</h2><Tag tone="neutral">NOT CONNECTED</Tag></div><p>USD and gold-sensitive events</p></div><CalendarDays size={16} className="heading-icon" /></div><div className="news-empty"><div className="news-empty-icon"><Newspaper size={17} /></div><div><strong>Connect a calendar provider</strong><span>Upcoming events and impact ratings will appear here after setup.</span></div></div><div className="news-note"><LockKeyhole size={13} /><span>No current events are being displayed because no news feed is connected.</span></div></section>
}

function JournalPanel({ entries, onOpen }) {
  return <section className="panel journal-panel"><div className="panel-heading compact-heading"><div><h2>Recent activity</h2><p>Setup tracking saved on this device</p></div><button className="text-button" onClick={onOpen}>View journal <ArrowRight size={14} /></button></div>{entries.length ? <div className="recent-entry-list">{entries.slice(0, 3).map((entry) => <button className="recent-entry" key={entry.id} onClick={onOpen}><span className={`recent-direction ${entry.direction.toLowerCase()}`}>{entry.direction}</span><span className="recent-entry-copy"><strong>{entry.symbol} · {entry.timeframe.toUpperCase()}</strong><small>${money(entry.entryReference)} reference · 1:{entry.targetR}R</small></span><Tag tone={entry.source === 'LIVE' ? 'green' : 'gold'}>{entry.source}</Tag><ArrowRight size={14} /></button>)}</div> : <div className="journal-empty"><div className="journal-empty-icon"><WalletCards size={18} /></div><strong>No setups journaled yet</strong><span>Review a setup and save it to start tracking its outcome.</span></div>}</section>
}

function ProviderCard({ feedStatus, feedMessage, onConnect, onDisconnect, connecting }) {
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <section className={`provider-callout ${live ? 'provider-connected' : stale ? 'provider-stale' : ''}`}><div className="provider-callout-icon">{live ? <Check size={17} /> : <Radio size={17} />}</div><div className="provider-callout-copy"><strong>{live ? 'Connected to Exness MT5' : stale ? 'Exness MT5 quote is stale' : 'Connect your Exness MT5 terminal'}</strong><span>{feedMessage || 'Open the Exness MT5 desktop terminal and sign in. This connector reads XAUUSDm bid/ask and bars only.'}</span></div><div className="provider-callout-side"><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{live ? 'LIVE FEED' : stale ? 'STALE' : 'MT5 REQUIRED'}</Tag><button className="connect-button" onClick={live ? onDisconnect : onConnect} disabled={connecting}>{connecting ? 'Connecting…' : live ? 'Disconnect' : stale ? 'Reconnect MT5' : 'Connect MT5'} <ArrowRight size={13} /></button></div></section>
}

function SettingsPage({ feedStatus, feedMessage, liveData, onConnect, onDisconnect, connecting }) {
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const specs = liveData?.specs
  return <div className="alternate-page"><div className="page-intro"><div><div className="eyebrow">WORKSPACE CONFIGURATION</div><h1>Settings</h1><p>Manage data sources and analysis preferences.</p></div><Tag tone={live ? 'green' : 'gold'} dot>{live ? 'EXNESS MT5 CONNECTED' : 'DEMO MODE'}</Tag></div><div className="settings-grid"><section className="panel settings-card"><div className="settings-card-head"><div className="settings-symbol"><Radio size={18} /></div><div><h2>Market data</h2><p>Exness MT5 terminal connection</p></div><Tag tone={live ? 'green' : 'neutral'}>{live ? 'CONNECTED' : 'DISCONNECTED'}</Tag></div><div className="settings-row"><div><strong>Connection status</strong><span>{feedMessage || 'Open and sign in to the Exness MT5 desktop terminal, then connect.'}</span></div><Tag tone={live ? 'green' : 'gold'} dot>{live ? 'LIVE' : 'READY'}</Tag></div><div className="settings-row"><div><strong>Instrument</strong><span>Broker feed symbol</span></div><span className="settings-static">{liveData?.symbol || 'XAUUSDm'}</span></div><div className="settings-row"><div><strong>Account type</strong><span>Provided account profile</span></div><span className="settings-static">Standard</span></div><div className="settings-hint"><LockKeyhole size={15} /><span>The local bridge only reads quotes and bars. It does not expose order placement or account passwords.</span></div><button className="secondary-button settings-connect" onClick={live ? onDisconnect : onConnect} disabled={connecting}>{connecting ? 'Connecting…' : live ? 'Disconnect terminal' : 'Connect Exness MT5'} <ArrowRight size={14} /></button></section><section className="panel settings-card"><div className="settings-card-head"><div className="settings-symbol"><Gauge size={18} /></div><div><h2>Broker specifications</h2><p>Read from the connected MT5 symbol</p></div><Tag tone={live ? 'green' : 'gold'}>{live ? 'TERMINAL' : 'USER PROVIDED'}</Tag></div><div className="settings-row"><div><strong>Digits / point</strong><span>Price precision reported by MT5</span></div><span className="settings-static">{specs ? `${specs.digits} / ${specs.point}` : '3 / 0.001'}</span></div><div className="settings-row"><div><strong>Contract size</strong><span>Per standard lot</span></div><span className="settings-static">{specs ? specs.contractSize : 100}</span></div><div className="settings-row"><div><strong>Minimum lot / volume step</strong><span>Broker-reported volume constraints</span></div><span className="settings-static">{specs ? `${specs.volumeMin} / ${specs.volumeStep}` : '0.01 / 0.01'}</span></div><div className="settings-row"><div><strong>Spread</strong><span>Read from current bid and ask</span></div><span className="settings-static">Floating</span></div>{liveData?.specWarnings?.map((warning) => <div className="spec-warning" key={warning}><CircleHelp size={14} />{warning}</div>)}<div className="settings-hint"><ShieldCheck size={15} /><span>Reward target profile: 1:2R or 1:3R. Pip sizing remains disabled until MT5 tick size and your pip convention agree.</span></div></section><section className="panel settings-card settings-wide"><div className="settings-card-head"><div className="settings-symbol"><Newspaper size={18} /></div><div><h2>News and calendar</h2><p>Economic event context</p></div><Tag tone="neutral">NOT CONNECTED</Tag></div><div className="settings-row"><div><strong>Calendar provider</strong><span>No economic calendar source is configured. Event cards stay unavailable until a news feed is connected.</span></div><span className="settings-static">Pending</span></div></section></div></div>
}

function AlternatePage({ page, feedStatus, feedMessage, onConnect, onDisconnect, connecting }) {
  const content = {
    'Market chart': ['Market chart', 'Explore simulated XAUUSD price action and technical overlays.'],
    Setups: ['Setups', 'Signal history will be available after a verified market feed is connected.'],
    Journal: ['Trading journal', 'No trades have been logged in this workspace.'],
    'Economic calendar': ['Economic calendar', 'Connect an event provider to see USD and gold-sensitive releases.'],
  }[page] ?? [page, 'Workspace details and controls.']
  return <div className="alternate-page"><div className="page-intro"><div><div className="eyebrow">XAUUSD WORKSPACE</div><h1>{content[0]}</h1><p>{content[1]}</p></div><Tag tone={feedStatus === 'live' ? 'green' : 'gold'} dot>{feedStatus === 'live' ? 'EXNESS MT5' : 'DEMO DATA'}</Tag></div><ProviderCard feedStatus={feedStatus} feedMessage={feedMessage} onConnect={onConnect} onDisconnect={onDisconnect} connecting={connecting} /><section className="panel alternate-empty"><div className="empty-illustration"><LineChart size={25} /></div><h2>This view is ready for connected data</h2><p>Price charts and technical analysis use the Exness MT5 feed after the terminal connects. Calendar events need a separate provider.</p><div className="alternate-info"><span><Check size={14} />Read-only MT5 bridge</span><span><LockKeyhole size={14} />Trade execution is not enabled</span></div></section></div>
}

export default function App() {
  const [timeframe, setTimeframe] = useState('15m')
  const [activePage, setActivePage] = useState('Overview')
  const [showEma, setShowEma] = useState(true)
  const [showZones, setShowZones] = useState(true)
  const [fitContentRevision, setFitContentRevision] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [feedStatus, setFeedStatus] = useState('disconnected')
  const [feedMessage, setFeedMessage] = useState(localBridgeEnabled
    ? 'Open the Exness MT5 desktop terminal, sign into your Standard account, then connect here.'
    : 'Hosted preview uses sample data. Run this project locally for Exness MT5 and ChatGPT bridge access.')
  const [liveData, setLiveData] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const [rewardRatio, setRewardRatio] = useState(2)
  const [journalEntries, setJournalEntries] = useState(() => readJournal())
  const lastChartCommandId = useRef(0)
  const demoCandles = useMemo(() => createDemoCandles(timeframe), [timeframe])
  const hasLiveQuote = liveData && ['live', 'limited_history', 'stale'].includes(feedStatus) && Number.isFinite(liveData.bid)
  const hasLiveBars = hasLiveQuote && liveData.timeframe === timeframe && liveData.candles?.length >= 20
  const sourceCandles = hasLiveBars
    ? liveData.candles.map(({ open, high, low, close, time, tickVolume, realVolume }) => ({ open, high, low, close, time, tickVolume, realVolume }))
    : demoCandles
  const chartCandles = useMemo(() => sourceCandles.slice(-92), [sourceCandles])
  const analysis = useMemo(() => analyzeDemoMarket(sourceCandles), [sourceCandles])
  const price = hasLiveQuote ? liveData.bid : analysis.price
  const positive = price >= chartCandles[0].open
  const change = ((price - chartCandles[0].open) / chartCandles[0].open) * 100
  const onOpenSettings = () => setActivePage('Settings')

  useEffect(() => {
    if (!localBridgeEnabled) {
      setFeedStatus('disconnected')
      return undefined
    }
    let active = true
    setFeedStatus((current) => ['live', 'limited_history', 'stale'].includes(current) ? 'loading' : current)
    const poll = async () => {
      try {
        const response = await fetch(`/api/market?timeframe=${timeframe}`, { cache: 'no-store' })
        if (!response.ok) throw new Error('Bridge unavailable')
        const snapshot = await response.json()
        if (!active) return
        setLiveData(snapshot)
        setFeedStatus(snapshot.status || 'disconnected')
        setFeedMessage(snapshot.message || '')
      } catch {
        if (!active) return
        setFeedStatus('bridge_offline')
        setFeedMessage('Start the local Exness MT5 bridge. See README for setup.')
      }
    }
    poll()
    const timer = window.setInterval(poll, 1200)
    return () => { active = false; window.clearInterval(timer) }
  }, [timeframe])

  useEffect(() => {
    if (!localBridgeEnabled) return undefined
    let active = true
    const pollCommand = async () => {
      try {
        const response = await fetch(`/api/chart/command?after=${lastChartCommandId.current}`, { cache: 'no-store' })
        if (!response.ok) return
        const result = await response.json()
        if (!active || !result.command || !Object.keys(result.command).length || result.id <= lastChartCommandId.current) return
        lastChartCommandId.current = result.id
        const command = result.command
        if (command.timeframe) setTimeframe(command.timeframe)
        if (typeof command.showEma === 'boolean') setShowEma(command.showEma)
        if (typeof command.showLevels === 'boolean') setShowZones(command.showLevels)
        if (command.fitContent) setFitContentRevision((current) => current + 1)
        if (command.openChart) setActivePage('Market chart')
      } catch {
        // The chart controls are optional when the local bridge is offline.
      }
    }
    pollCommand()
    const timer = window.setInterval(pollCommand, 500)
    return () => { active = false; window.clearInterval(timer) }
  }, [])

  useEffect(() => {
    if (!localBridgeEnabled) return undefined
    const syncState = () => fetch('/api/chart/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activePage, timeframe, showEma, showLevels: showZones, fitContentRevision }),
    }).catch(() => {})
    syncState()
    const timer = window.setInterval(syncState, 2500)
    return () => window.clearInterval(timer)
  }, [activePage, timeframe, showEma, showZones, fitContentRevision])

  const connectMt5 = async () => {
    if (!localBridgeEnabled) {
      setFeedStatus('bridge_offline')
      setFeedMessage('This hosted preview is sample-data only. Run the project locally to connect Exness MT5.')
      return
    }
    setConnecting(true)
    try {
      const response = await fetch('/api/connect', { method: 'POST' })
      const result = await response.json()
      setFeedStatus(result.connected ? 'connecting' : 'disconnected')
      setFeedMessage(result.message || 'Could not connect to the MT5 terminal.')
      if (result.connected) {
        const quoteResponse = await fetch(`/api/market?timeframe=${timeframe}`, { cache: 'no-store' })
        const snapshot = await quoteResponse.json()
        setLiveData(snapshot)
        setFeedStatus(snapshot.status || 'live')
        setFeedMessage(snapshot.message || result.message)
      }
    } catch {
      setFeedStatus('bridge_offline')
      setFeedMessage('Local MT5 bridge is not available. Run npm install and npm run dev after Python setup.')
    } finally {
      setConnecting(false)
    }
  }

  const disconnectMt5 = async () => {
    try { await fetch('/api/disconnect', { method: 'POST' }) } catch { /* The local bridge may already be stopped. */ }
    setLiveData(null)
    setFeedStatus('disconnected')
    setFeedMessage('Disconnected by user. The dashboard has returned to clearly marked sample data.')
  }
  const actualConnection = feedStatus === 'live' || feedStatus === 'limited_history'
  const sourceLabel = actualConnection ? 'LIVE' : 'DEMO'
  const isDuplicate = analysis.direction !== 'WAIT' && journalEntries.some((entry) => entry.status === 'watching' && entry.direction === analysis.direction && entry.timeframe === timeframe && entry.source === sourceLabel && Date.now() - new Date(entry.createdAt).getTime() < 30 * 60 * 1000)
  const saveSetup = () => {
    if (analysis.direction === 'WAIT' || feedStatus === 'stale' || isDuplicate) return
    const entry = makeJournalEntry({ analysis, timeframe, price, ratio: rewardRatio, source: sourceLabel, symbol: liveData?.symbol || 'XAUUSDm' })
    setJournalEntries((current) => {
      const next = [entry, ...current]
      writeJournal(next)
      return next
    })
  }
  const updateJournalEntry = (id, changes) => {
    setJournalEntries((current) => {
      const next = current.map((entry) => entry.id === id ? { ...entry, ...changes, updatedAt: new Date().toISOString() } : entry)
      writeJournal(next)
      return next
    })
  }
  const deleteJournalEntry = (id) => {
    setJournalEntries((current) => {
      const next = current.filter((entry) => entry.id !== id)
      writeJournal(next)
      return next
    })
  }
  const openSetups = () => setActivePage('Setups')
  const setupCount = journalEntries.filter((entry) => entry.status === 'watching').length
  const displayDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()

  return <div className="app-shell"><Sidebar active={activePage} onChange={setActivePage} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} setupCount={setupCount} /><div className="main-shell"><Topbar page={activePage} onMenu={() => setMobileOpen(true)} onOpenSettings={onOpenSettings} feedStatus={feedStatus} /><main className="main-content">{activePage === 'Overview' || activePage === 'Market chart' ? <>
      <div className="page-intro overview-intro"><div><div className="eyebrow">{displayDate} <span>·</span> GOLD WORKSPACE</div><h1>Market overview</h1><p>A clear view of the market. A calmer way to decide.</p></div><button className="outline-button" onClick={onOpenSettings}><Settings2 size={15} /> Data settings</button></div>
      <ProviderCard feedStatus={feedStatus} feedMessage={feedMessage} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} />
      <section className="market-banner"><div className="instrument-name"><div className="gold-icon">Au</div><div><div className="instrument-title">Gold Spot <Tag tone={actualConnection ? 'green' : 'neutral'}>{liveData?.symbol || 'XAUUSDm'}</Tag></div><span>{actualConnection ? `Exness ${liveData?.server || 'MT5'} · broker quote` : 'Sample workspace · no live broker connection'} <i /> {actualConnection ? 'MT5 feed' : 'Demo feed'}</span></div></div><div className="market-price"><span>{hasLiveQuote ? (feedStatus === 'stale' ? 'LAST BID · STALE' : 'LIVE BID') : 'DEMO PRICE'}</span><strong>${money(price)}</strong><small className={positive ? 'text-green' : 'text-red'}>{positive ? '+' : ''}{change.toFixed(2)}% <span>{hasLiveQuote ? 'visible bars' : 'sample bars'}</span></small></div><div className="banner-stat"><span>ASK</span><strong>{hasLiveQuote ? `$${money(liveData.ask)}` : 'Connect MT5'}</strong><small>{hasLiveQuote && liveData.tickTimeUtc ? `Tick ${new Date(liveData.tickTimeUtc).toLocaleTimeString()}` : 'Account quote unavailable'}</small></div><div className="banner-stat"><span>FLOATING SPREAD</span><strong>{hasLiveQuote ? `$${Number(liveData.spreadPrice).toFixed(liveData.specs?.digits ?? 3)}` : '—'}</strong><small>{hasLiveQuote && Number.isFinite(liveData.spreadPoints) ? `${liveData.spreadPoints.toFixed(0)} points · broker feed` : 'Read from bid / ask'}</small></div><button className="banner-arrow" aria-label="Open chart" onClick={() => setActivePage('Market chart')}><ArrowRight size={17} /></button></section>
      <div className="metrics-grid"><MetricCard icon={TrendingUp} label="Market direction" value={analysis.direction === 'WAIT' ? 'Neutral' : analysis.direction === 'BUY' ? 'Bullish' : 'Bearish'} note={actualConnection ? 'Rule preview · live MT5 bars' : 'Rule preview · sample bars'} tone={analysis.direction === 'WAIT' ? 'gold' : analysis.direction === 'BUY' ? 'green' : 'red'} extra={actualConnection ? 'LIVE INPUT' : 'DEMO'} /><MetricCard icon={Activity} label="Volatility (ATR 14)" value={`$${analysis.atr.toFixed(2)}`} note={actualConnection ? 'MT5 bars · selected timeframe' : 'Sample bars'} tone="gold" /><MetricCard icon={Gauge} label="RSI momentum" value={analysis.rsi.toFixed(1)} note={analysis.rsi > 60 ? 'Momentum elevated' : analysis.rsi < 40 ? 'Momentum subdued' : 'Neutral zone'} tone={analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'gold'} extra="14" /><MetricCard icon={Target} label="Signal alignment" value={`${analysis.confidence}%`} note="Not win probability" tone="violet" extra="RULES" /></div>
      <div className="dashboard-grid"><div className="dashboard-main"><PriceChart candles={sourceCandles} analysis={analysis} timeframe={timeframe} onTimeframe={setTimeframe} showEma={showEma} setShowEma={setShowEma} showZones={showZones} setShowZones={setShowZones} fitContentRevision={fitContentRevision} feedStatus={hasLiveBars ? feedStatus : 'disconnected'} liveData={liveData} /><IndicatorPanel analysis={analysis} liveInput={hasLiveBars && actualConnection} /><JournalPanel entries={journalEntries} onOpen={() => setActivePage('Journal')} /></div><div className="dashboard-side"><SignalPanel analysis={analysis} feedStatus={hasLiveBars ? feedStatus : 'disconnected'} onViewSetups={openSetups} /><StructurePanel analysis={analysis} liveInput={hasLiveBars && actualConnection} /><NewsPanel /></div></div>
      <footer className="page-footer"><span><ShieldCheck size={14} /> {actualConnection ? 'Read-only market analysis. This app does not place MT5 orders.' : 'Sample data only until Exness MT5 connects. Not a live quote.'}</span><span>Data status: <strong>{actualConnection ? 'Exness MT5' : 'simulated'}</strong></span></footer>
    </> : activePage === 'Settings' ? <SettingsPage feedStatus={feedStatus} feedMessage={feedMessage} liveData={liveData} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} /> : activePage === 'Setups' ? <SetupsPage analysis={analysis} price={price} timeframe={timeframe} feedStatus={feedStatus} rewardRatio={rewardRatio} onRewardRatio={setRewardRatio} onSave={saveSetup} journalCount={journalEntries.length} isDuplicate={isDuplicate} /> : activePage === 'Journal' ? <JournalPage entries={journalEntries} onUpdate={updateJournalEntry} onDelete={deleteJournalEntry} onOpenSetups={openSetups} /> : <AlternatePage page={activePage} feedStatus={feedStatus} feedMessage={feedMessage} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} />}</main></div></div>
}
