import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, BookOpen,
  Boxes, CalendarDays, CandlestickChart, Check, CircleHelp,
  Clock3, Crosshair, Gauge, Gem, Languages, Layers3, LayoutDashboard,
  LineChart, LockKeyhole, Menu, Moon, Newspaper, Radio,
  RotateCcw, Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Sun, Target, TrendingUp,
  WalletCards, X, ZoomIn, ZoomOut,
} from 'lucide-react'
import { analyzeDemoMarket, createDemoCandles, createTradePlan } from './lib/analysis.js'
import TradingViewChart from './components/TradingViewChart.jsx'
import SetupsPage from './pages/SetupsPage.jsx'
import JournalPage from './pages/JournalPage.jsx'
import { makeJournalEntry, readJournal, resolveJournalOutcomes, writeJournal } from './lib/journal.js'
import { useI18n } from './lib/i18n.jsx'

const timeframes = ['5m', '15m', '1h', '4h', '1d']
const localBridgeEnabled = import.meta.env.VITE_ENABLE_LOCAL_BRIDGE !== 'false'
const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Market chart', icon: CandlestickChart },
  { label: 'Setups', icon: Crosshair, badge: true },
  { label: 'Journal', icon: BookOpen },
]

function money(value) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}

function Logo() {
  const { t } = useI18n()
  return <div className="brand-lockup"><div className="brand-mark"><Gem size={19} strokeWidth={1.8} /></div><div><div className="brand-name">aurum<span>.</span></div><div className="brand-caption">{t('MARKET INTELLIGENCE')}</div></div></div>
}

function Tag({ children, tone = 'neutral', dot = false }) {
  return <span className={`tag tag-${tone}`}>{dot && <i />}{children}</span>
}

function Sidebar({ active, onChange, mobileOpen, onClose, setupCount }) {
  const { t } = useI18n()
  return <>
    {mobileOpen && <button aria-label={t('Close navigation')} className="mobile-scrim" onClick={onClose} />}
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Logo /><button className="icon-button mobile-close" onClick={onClose} aria-label={t('Close menu')}><X size={18} /></button></div>
      <div className="workspace-chip"><div className="workspace-avatar">G</div><div className="workspace-copy"><strong>{t('Gold workspace')}</strong><span>{t('Personal account')}</span></div></div>
      <div className="nav-label">{t('WORKSPACE')}</div>
      <nav className="primary-nav">
        {navItems.map(({ label, icon: Icon, badge }) => <button key={label} className={`nav-item ${active === label ? 'nav-active' : ''}`} onClick={() => { onChange(label); onClose() }}><Icon size={17} strokeWidth={1.8} /><span>{t(label)}</span>{badge && <span className="nav-badge">{setupCount}</span>}</button>)}
      </nav>
      <div className="nav-label nav-label-market">{t('MARKET')}</div>
      <div className="market-watch"><div className="watch-icon">Au</div><div className="watch-copy"><strong>{t('Gold Spot')}</strong><span>XAU / USD</span></div><span className="watch-active"><i /></span></div>
      <button className={`nav-item ${active === 'Economic calendar' ? 'nav-active' : ''}`} onClick={() => { onChange('Economic calendar'); onClose() }}><CalendarDays size={17} strokeWidth={1.8} /><span>{t('Economic calendar')}</span></button>
      <div className="sidebar-bottom"><div className="upgrade-card"><div className="upgrade-gem"><Sparkles size={15} /></div><strong>{t('Better decisions,')}<br />{t('one signal at a time.')}</strong><span>{t('Analysis workspace')}</span><div className="upgrade-line"><i /></div><small>{t('DEMO ENVIRONMENT')}</small></div><button className={`nav-item ${active === 'Settings' ? 'nav-active' : ''}`} onClick={() => { onChange('Settings'); onClose() }}><Settings2 size={17} strokeWidth={1.8} /><span>{t('Settings')}</span></button><div className="profile-row"><div className="profile-avatar">TR</div><div className="profile-copy"><strong>{t('Trader')}</strong><span>{t('Free workspace')}</span></div></div></div>
    </aside>
  </>
}

function Topbar({ page, onMenu, onOpenSettings, onHelp, onNotifications, feedStatus, theme, onToggleTheme }) {
  const { t, language, setLanguage } = useI18n()
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <header className="topbar"><div className="topbar-left"><button className="icon-button menu-trigger" onClick={onMenu} aria-label={t('Open navigation')}><Menu size={19} /></button><div className="breadcrumb"><span>{t('Workspace')}</span><span>/</span><strong>{t(page)}</strong></div></div><div className="topbar-right"><div className={`environment-pill ${live ? 'environment-live' : stale ? 'environment-stale' : ''}`}><i /> {live ? t('EXNESS MT5') : stale ? t('STALE QUOTE') : t('DEMO DATA')} <span>·</span> {live ? t('LIVE') : stale ? t('CHECK FEED') : t('SIMULATED')}</div><div className="topbar-divider" /><label className="language-select-wrap"><Languages size={15} /><select className="language-select" value={language} onChange={(event) => setLanguage(event.target.value)} aria-label={t('Language')}><option value="en">EN</option><option value="km">ខ្មែរ</option></select></label><button className="icon-button theme-toggle" onClick={onToggleTheme} aria-label={t(theme === 'dark' ? 'Light theme' : 'Dark theme')} title={t(theme === 'dark' ? 'Light theme' : 'Dark theme')}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button><button className="icon-button" onClick={onHelp} aria-label={t('Help')} title={t('Help')}><CircleHelp size={18} /></button><button className="icon-button notification-button" onClick={onNotifications} aria-label={t('Notifications')} title={t('Notifications')}><Bell size={18} /></button><button className="topbar-avatar" onClick={onOpenSettings} aria-label={t('Open settings')}>TR</button></div></header>
}
function MetricCard({ icon: Icon, label, value, note, tone, extra }) {
  return <div className="metric-card"><div className="metric-head"><span className={`metric-icon ${tone}`}><Icon size={16} /></span><span className="metric-label">{label}</span></div><div className="metric-value">{value}</div><div className="metric-foot"><span className={tone === 'green' ? 'text-green' : tone === 'red' ? 'text-red' : 'text-muted'}>{note}</span>{extra && <span className="metric-extra">{extra}</span>}</div></div>
}

function PriceChart({ candles, analysis, tradePlan, timeframe, onTimeframe, showEma, setShowEma, showZones, setShowZones, fitContentRevision, setFitContentRevision, zoomLevel, setZoomLevel, theme, feedStatus, liveData }) {
  const { t } = useI18n()
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <section className="panel chart-panel">
    <div className="panel-heading chart-heading"><div><div className="section-title-row"><h2>{t('Price action')}</h2><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{live ? t('EXNESS LIVE') : stale ? t('STALE QUOTE') : t('SIMULATION')}</Tag></div><p>{live ? t('Broker OHLC bars · selected timeframe') : stale ? t('Showing last broker bars; current quote is stale') : t('Illustrative candles generated locally · not a live market feed')}</p></div><div className="chart-heading-actions"><button className={`chart-action ${showZones ? 'chart-action-active' : ''}`} onClick={() => setShowZones(!showZones)} aria-pressed={showZones}><Layers3 size={16} /> {t('Levels')} <i className={showZones ? 'switch-on' : ''} /></button><button className={`chart-action ${showEma ? 'chart-action-active' : ''}`} onClick={() => setShowEma(!showEma)} aria-pressed={showEma}><SlidersHorizontal size={16} /> {t('EMA')} <i className={showEma ? 'switch-on' : ''} /></button></div></div>
    <div className="chart-toolbar"><div className="timeframe-tabs">{timeframes.map((item) => <button className={timeframe === item ? 'time-active' : ''} key={item} onClick={() => onTimeframe(item)} aria-pressed={timeframe === item}>{item}</button>)}</div><div className="chart-tools"><span className="chart-mode"><CandlestickChart size={16} /> {t('Candles')}</span><span className="chart-separator" /><span className="chart-live"><span className={`chart-live-dot ${live ? 'chart-live-dot-on' : ''}`} /> {live ? `${liveData?.symbol || 'XAUUSDm'} ${t('Candles').toLowerCase()}` : stale ? t('Last received bars') : t('Sample bars')}</span><div className="chart-zoom-controls"><button className="chart-tool-button" aria-label={t('Zoom out')} title={t('Zoom out')} disabled={zoomLevel <= 4} onClick={() => setZoomLevel((current) => Math.max(4, current - 2))}><ZoomOut size={16} /></button><button className="chart-tool-button" aria-label={t('Zoom in')} title={t('Zoom in')} disabled={zoomLevel >= 24} onClick={() => setZoomLevel((current) => Math.min(24, current + 2))}><ZoomIn size={16} /></button><button className="chart-tool-button chart-fit-button" aria-label={t('Fit chart')} title={t('Fit chart')} onClick={() => { setZoomLevel(8); setFitContentRevision((current) => current + 1) }}><RotateCcw size={15} /><span>{t('Fit chart')}</span></button></div></div></div>
    <div className="chart-plot-wrap"><TradingViewChart candles={candles} analysis={analysis} tradePlan={tradePlan} timeframe={timeframe} showEma={showEma} showZones={showZones} fitContentRevision={fitContentRevision} zoomLevel={zoomLevel} theme={theme} live={live} stale={stale} digits={liveData?.specs?.digits || 3} /></div>
    <div className="chart-disclaimer"><ShieldCheck size={15} /><span>{live ? `${t('Broker bars from')} ${liveData?.server || 'Exness MT5'} · ${t('received')} ${liveData?.tickTimeUtc ? new Date(liveData.tickTimeUtc).toLocaleTimeString() : t('just now')}.` : stale ? t('The quote is stale; reconnect MT5 before using this price.') : t('These sample bars are generated for interface preview. They do not represent current or historical XAUUSD prices.')}</span><a href="https://www.tradingview.com/" target="_blank" rel="noreferrer" className="tv-credit">TradingView charts</a></div>
  </section>
}

function SignalPanel({ analysis, tradePlan, feedStatus, onViewSetups }) {
  const { t } = useI18n()
  const liveInput = feedStatus === 'live' || feedStatus === 'limited_history'
  const isWait = analysis.direction === 'WAIT'
  const directionTone = analysis.direction === 'BUY' ? 'green' : analysis.direction === 'SELL' ? 'red' : 'neutral'
  const checks = [
    { label: 'Trend alignment', value: analysis.bullish > analysis.bearish ? 'Leaning bullish' : analysis.bearish > analysis.bullish ? 'Leaning bearish' : 'Mixed', tone: analysis.bullish === analysis.bearish ? 'muted' : analysis.bullish > analysis.bearish ? 'green' : 'red' },
    { label: 'RSI momentum', value: analysis.rsi > 60 ? 'Strong' : analysis.rsi < 40 ? 'Weak' : 'Neutral', tone: analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'muted' },
    { label: 'Volatility', value: analysis.atr > 3.1 ? 'Elevated' : 'Moderate', tone: analysis.atr > 3.1 ? 'gold' : 'muted' },
  ]
  return <section className="panel signal-panel"><div className="panel-heading"><div><div className="section-title-row"><h2>{t('Analysis snapshot')}</h2><Tag tone={liveInput ? 'green' : 'gold'} dot>{liveInput ? t('LIVE RULE PREVIEW') : t('RULE-BASED DEMO')}</Tag></div><p>{liveInput ? t('Live MT5 bars · no connected AI service') : t('Sample bars · no connected AI service')}</p></div></div>
    <div className={`signal-status ${directionTone}`}><div className="signal-status-icon">{isWait ? <Clock3 size={19} /> : analysis.direction === 'BUY' ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}</div><div className="signal-status-copy"><span>{t('MARKET BIAS')}</span><strong>{isWait ? t('Wait for confirmation') : `${t(analysis.direction)} ${t('bias')}`}</strong></div><div className="signal-score"><strong>{analysis.confidence}%</strong><span>{t('alignment score')}</span></div></div>
    <div className="score-track"><i style={{ width: `${analysis.confidence}%` }} /></div><div className="signal-note"><Sparkles size={16} /><span>{t('Signals need 200 bars and at least 3 of 4 checks: price/EMA20, EMA20/50, EMA50/200, and RSI. MACD is shown as context. This score is not win probability.')}</span></div>
    <div className="signal-checks">{checks.map((check) => <div className="signal-check" key={check.label}><span className="check-label"><i className={check.tone} />{t(check.label)}</span><span className={`check-value ${check.tone}`}>{t(check.value)}</span></div>)}</div>
    <div className="trade-levels"><div className="trade-levels-heading"><span>{t('TRADE PLAN')}</span><Tag tone={tradePlan ? liveInput ? 'green' : 'gold' : 'neutral'}>{tradePlan ? liveInput ? t('LEVELS READY') : t('DEMO ONLY') : t('NOT ACTIVE')}</Tag></div>{tradePlan ? <><div className="trade-plan-grid"><div><span>{t('Entry')}</span><strong>${money(tradePlan.entry)}</strong></div><div><span>{t('Stop loss')}</span><strong className="text-red">${money(tradePlan.stopLoss)}</strong></div><div><span>{t('Take profit')} · 1:{tradePlan.rewardRatio}R</span><strong className="text-green">${money(tradePlan.takeProfit)}</strong></div></div><p className="trade-plan-method">{t('Automated rule estimate · review before use')}: {t('based on ATR and recent swing structure')}</p></> : <div className="empty-trade-plan"><div className="empty-trade-icon"><LockKeyhole size={16} /></div><div><strong>{isWait ? t('No directional candidate') : t('Risk levels not calculated')}</strong><span>{t('Price levels appear after a directional rule result.')}</span></div></div>}</div>
    <button className="secondary-button signal-button" type="button" onClick={onViewSetups}>{t('View setup details')} <ArrowRight size={16} /></button>
  </section>
}

function IndicatorPanel({ analysis, liveInput }) {
  const { t } = useI18n()
  const indicators = [
    { name: 'RSI', period: '14', value: analysis.rsi.toFixed(1), text: analysis.rsi > 60 ? 'Bullish momentum' : analysis.rsi < 40 ? 'Bearish momentum' : 'Inside neutral range', position: `${Math.max(3, Math.min(97, analysis.rsi))}%`, tone: analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'gold' },
    { name: 'EMA 20 / 50', period: 'Trend', value: analysis.ema20 > analysis.ema50 ? 'Bullish' : 'Bearish', text: 'Short-term alignment', tone: analysis.ema20 > analysis.ema50 ? 'green' : 'red' },
    { name: 'EMA 200', period: 'Long trend', value: analysis.historyReady ? analysis.price > analysis.ema200 ? 'Above' : 'Below' : 'Need 200 bars', text: analysis.historyReady ? 'Price vs. long EMA' : `${analysis.barsAnalyzed} bars loaded`, tone: analysis.historyReady ? analysis.price > analysis.ema200 ? 'green' : 'red' : 'muted' },
    { name: 'MACD', period: '12 / 26 / 9', value: analysis.macd > analysis.macdSignal ? 'Positive' : 'Negative', text: 'Momentum cross', tone: analysis.macd > analysis.macdSignal ? 'green' : 'red' },
    { name: 'ATR', period: '14', value: `$${analysis.atr.toFixed(2)}`, text: 'Average candle range', tone: analysis.atr > 3.1 ? 'gold' : 'muted' },
    { name: 'VWAP', period: 'Session', value: 'Unavailable', text: 'Needs provider volume', tone: 'muted' },
  ]
  return <section className="panel indicator-panel"><div className="panel-heading compact-heading"><div><h2>{t('Technical indicators')}</h2><p>{liveInput ? t('Calculated from Exness MT5 bars') : t('Calculated from simulated candles')}</p></div><span className="text-button text-button-static">{t('14 indicators')}</span></div><div className="indicator-list">{indicators.map((item) => <div className="indicator-row" key={item.name}><div className="indicator-title"><strong>{item.name}</strong><span>{t(item.period)}</span></div><div className="indicator-mid">{item.name === 'RSI' ? <div className="rsi-track"><i style={{ left: item.position }} /></div> : <span className="indicator-description">{t(item.text)}</span>}</div><div className="indicator-result"><strong className={`text-${item.tone}`}>{t(item.value)}</strong><span>{t(item.text)}</span></div></div>)}</div></section>
}

function StructurePanel({ analysis, liveInput }) {
  const { t } = useI18n()
  return <section className="panel structure-panel"><div className="panel-heading compact-heading"><div><h2>{t('Structure & liquidity')}</h2><p>{liveInput ? t('Heuristics from Exness MT5 bars') : t('Heuristic preview from sample candles')}</p></div></div><div className="structure-summary"><div className="structure-icon"><Boxes size={18} /></div><div><span>{t('MARKET STRUCTURE')}</span><strong>{t(analysis.structure)}</strong></div><Tag tone={liveInput ? 'green' : 'gold'}>{liveInput ? t('LIVE BARS') : t('DEMO')}</Tag></div><div className="structure-levels"><div className="structure-level"><span className="structure-level-name"><i className="level-dot resistance-dot" />{t('Potential resistance')}</span><strong>${money(analysis.resistance)}</strong></div><div className="structure-level"><span className="structure-level-name"><i className="level-dot support-dot" />{t('Potential support')}</span><strong>${money(analysis.support)}</strong></div></div><div className="structure-foot"><Activity size={15} /><span>{t('Zones are price-range heuristics, not confirmed institutional activity.')}</span></div></section>
}

function NewsPanel() {
  const { t } = useI18n()
  return <section className="panel news-panel"><div className="panel-heading compact-heading"><div><div className="section-title-row"><h2>{t('Economic calendar')}</h2><Tag tone="neutral">{t('NOT CONNECTED')}</Tag></div><p>{t('USD and gold-sensitive events')}</p></div><CalendarDays size={17} className="heading-icon" /></div><div className="news-empty"><div className="news-empty-icon"><Newspaper size={18} /></div><div><strong>{t('Connect a calendar provider')}</strong><span>{t('Upcoming events and impact ratings will appear here after setup.')}</span></div></div><div className="news-note"><LockKeyhole size={14} /><span>{t('No current events are being displayed because no news feed is connected.')}</span></div></section>
}

function JournalPanel({ entries, onOpen }) {
  const { t } = useI18n()
  return <section className="panel journal-panel"><div className="panel-heading compact-heading"><div><h2>{t('Recent signals')}</h2><p>{t('Signal history is stored locally on this device.')}</p></div><button className="text-button" onClick={onOpen}>{t('View journal')} <ArrowRight size={15} /></button></div>{entries.length ? <div className="recent-entry-list">{entries.slice(0, 3).map((entry) => <button className="recent-entry" key={entry.id} onClick={onOpen}><span className={`recent-direction ${entry.direction.toLowerCase()}`}>{t(entry.direction)}</span><span className="recent-entry-copy"><strong>{entry.symbol} · {entry.timeframe.toUpperCase()}</strong><small>{t('Entry')} ${money(entry.entryReference)} · 1:{entry.targetR}R · {t(entry.status === 'target' ? 'Target reached' : entry.status === 'stopped' ? 'Stopped out' : entry.status === 'ambiguous' ? 'Needs review' : 'Watching')}</small></span><Tag tone={entry.source === 'LIVE' ? 'green' : 'gold'}>{t(entry.source)}</Tag><ArrowRight size={15} /></button>)}</div> : <div className="journal-empty"><div className="journal-empty-icon"><WalletCards size={19} /></div><strong>{t('No signals recorded yet')}</strong><span>{t('Directional signals are recorded automatically here.')}</span></div>}</section>
}

function ProviderCard({ feedStatus, feedMessage, onConnect, onDisconnect, connecting }) {
  const { t } = useI18n()
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  return <section className={`provider-callout ${live ? 'provider-connected' : stale ? 'provider-stale' : ''}`}><div className="provider-callout-icon">{live ? <Check size={18} /> : <Radio size={18} />}</div><div className="provider-callout-copy"><strong>{t(live ? 'Connected to Exness MT5' : stale ? 'Exness MT5 quote is stale' : 'Connect your Exness MT5 terminal')}</strong><span>{t(feedMessage || 'Open the Exness MT5 desktop terminal and sign in. This connector reads XAUUSDm bid/ask and bars only.')}</span></div><div className="provider-callout-side"><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{t(live ? 'LIVE FEED' : stale ? 'STALE' : 'MT5 REQUIRED')}</Tag><button className="connect-button" onClick={live ? onDisconnect : onConnect} disabled={connecting}>{t(connecting ? 'Connecting…' : live ? 'Disconnect' : stale ? 'Reconnect MT5' : 'Connect MT5')} <ArrowRight size={15} /></button></div></section>
}

function SettingsPage({ feedStatus, feedMessage, liveData, onConnect, onDisconnect, connecting }) {
  const { t } = useI18n()
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const specs = liveData?.specs
  return <div className="alternate-page">
    <div className="page-intro"><div><div className="eyebrow">{t('WORKSPACE CONFIGURATION')}</div><h1>{t('Settings')}</h1><p>{t('Manage data sources and analysis preferences.')}</p></div><Tag tone={live ? 'green' : 'gold'} dot>{t(live ? 'EXNESS MT5 CONNECTED' : 'DEMO MODE')}</Tag></div>
    <div className="settings-grid">
      <section className="panel settings-card"><div className="settings-card-head"><div className="settings-symbol"><Radio size={19} /></div><div><h2>{t('Market data')}</h2><p>{t('Exness MT5 terminal connection')}</p></div><Tag tone={live ? 'green' : 'neutral'}>{t(live ? 'CONNECTED' : 'DISCONNECTED')}</Tag></div>
        <div className="settings-row"><div><strong>{t('Connection status')}</strong><span>{t(feedMessage || 'Open and sign in to the Exness MT5 desktop terminal, then connect.')}</span></div><Tag tone={live ? 'green' : 'gold'} dot>{t(live ? 'LIVE' : 'READY')}</Tag></div>
        <div className="settings-row"><div><strong>{t('Instrument')}</strong><span>{t('Broker feed symbol')}</span></div><span className="settings-static">{liveData?.symbol || 'XAUUSDm'}</span></div>
        <div className="settings-row"><div><strong>{t('Account type')}</strong><span>{t('Provided account profile')}</span></div><span className="settings-static">{t('Standard')}</span></div>
        <div className="settings-hint"><LockKeyhole size={16} /><span>{t('The local bridge only reads quotes and bars. It does not expose order placement or account passwords.')}</span></div>
        <button className="secondary-button settings-connect" onClick={live ? onDisconnect : onConnect} disabled={connecting}>{t(connecting ? 'Connecting…' : live ? 'Disconnect terminal' : 'Connect Exness MT5')} <ArrowRight size={15} /></button>
      </section>
      <section className="panel settings-card"><div className="settings-card-head"><div className="settings-symbol"><Gauge size={19} /></div><div><h2>{t('Broker specifications')}</h2><p>{t('Read from the connected MT5 symbol')}</p></div><Tag tone={live ? 'green' : 'gold'}>{t(live ? 'TERMINAL' : 'USER PROVIDED')}</Tag></div>
        <div className="settings-row"><div><strong>{t('Digits / point')}</strong><span>{t('Price precision reported by MT5')}</span></div><span className="settings-static">{specs ? `${specs.digits} / ${specs.point}` : '3 / 0.001'}</span></div>
        <div className="settings-row"><div><strong>{t('Contract size')}</strong><span>{t('Per standard lot')}</span></div><span className="settings-static">{specs ? specs.contractSize : 100}</span></div>
        <div className="settings-row"><div><strong>{t('Minimum lot / volume step')}</strong><span>{t('Broker-reported volume constraints')}</span></div><span className="settings-static">{specs ? `${specs.volumeMin} / ${specs.volumeStep}` : '0.01 / 0.01'}</span></div>
        <div className="settings-row"><div><strong>{t('Spread')}</strong><span>{t('Read from current bid and ask')}</span></div><span className="settings-static">{t('Floating')}</span></div>
        {liveData?.specWarnings?.map((warning) => <div className="spec-warning" key={warning}><CircleHelp size={15} />{t(warning)}</div>)}
        <div className="settings-hint"><ShieldCheck size={16} /><span>{t('Levels use MT5 tick size and price precision when connected. They are estimates for review only; position sizing and order placement are not enabled.')}</span></div>
      </section>
      <section className="panel settings-card settings-wide"><div className="settings-card-head"><div className="settings-symbol"><Newspaper size={19} /></div><div><h2>{t('News and calendar')}</h2><p>{t('Economic event context')}</p></div><Tag tone="neutral">{t('NOT CONNECTED')}</Tag></div><div className="settings-row"><div><strong>{t('Calendar provider')}</strong><span>{t('No economic calendar source is configured. Event cards stay unavailable until a news feed is connected.')}</span></div><span className="settings-static">{t('Pending')}</span></div></section>
    </div>
  </div>
}
function AlternatePage({ page, feedStatus, feedMessage, onConnect, onDisconnect, connecting }) {
  const { t } = useI18n()
  const content = {
    'Market chart': ['Market chart', 'Explore simulated XAUUSD price action and technical overlays.'],
    Setups: ['Setups', 'Signal history will be available after a verified market feed is connected.'],
    Journal: ['Trading journal', 'No trades have been logged in this workspace.'],
    'Economic calendar': ['Economic calendar', 'Connect an event provider to see USD and gold-sensitive releases.'],
  }[page] ?? [page, 'Workspace details and controls.']
  return <div className="alternate-page"><div className="page-intro"><div><div className="eyebrow">{t('XAUUSD WORKSPACE')}</div><h1>{t(content[0])}</h1><p>{t(content[1])}</p></div><Tag tone={feedStatus === 'live' ? 'green' : 'gold'} dot>{t(feedStatus === 'live' ? 'EXNESS MT5' : 'DEMO DATA')}</Tag></div><ProviderCard feedStatus={feedStatus} feedMessage={feedMessage} onConnect={onConnect} onDisconnect={onDisconnect} connecting={connecting} /><section className="panel alternate-empty"><div className="empty-illustration"><LineChart size={28} /></div><h2>{t('This view is ready for connected data')}</h2><p>{t('Price charts and technical analysis use the Exness MT5 feed after the terminal connects. Calendar events need a separate provider.')}</p><div className="alternate-info"><span><Check size={15} />{t('Read-only MT5 bridge')}</span><span><LockKeyhole size={15} />{t('Trade execution is not enabled')}</span></div></section></div>
}

function AppDialog({ kind, feedStatus, feedMessage, onClose }) {
  const { t } = useI18n()
  const isHelp = kind === 'help'
  return <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="app-dialog-title"><div className="dialog-heading"><h2 id="app-dialog-title">{t(isHelp ? 'Help and data notes' : 'Notifications')}</h2><button className="icon-button" onClick={onClose} aria-label={t('Close')}><X size={18} /></button></div>{isHelp ? <><p>{t('The alignment score is a rule summary, not win probability. Entry, stop loss and take profit are estimates for review, not broker orders.')}</p><div className="dialog-detail"><strong>{t('Chart controls')}</strong><span>{t('Use the timeframe tabs, EMA and Levels controls, plus/minus zoom buttons, or Fit chart.')}</span></div><div className="dialog-detail"><strong>{t('Data source')}</strong><span>{t('The hosted preview uses sample data. The local app reads Exness MT5 after you connect the terminal.')}</span></div></> : <><div className="notification-status"><Tag tone={feedStatus === 'live' ? 'green' : feedStatus === 'stale' ? 'red' : 'gold'} dot>{t(feedStatus === 'live' || feedStatus === 'limited_history' ? 'LIVE FEED' : feedStatus === 'stale' ? 'STALE' : 'DEMO DATA')}</Tag><span>{t('Feed status')}</span></div><p>{t(feedMessage || 'No new notifications')}</p></>}<button className="secondary-button dialog-close" onClick={onClose}>{t('Close')}</button></section></div>
}

export default function App() {
  const { t, language } = useI18n()
  const [timeframe, setTimeframe] = useState('15m')
  const [activePage, setActivePage] = useState('Overview')
  const [showEma, setShowEma] = useState(true)
  const [showZones, setShowZones] = useState(true)
  const [fitContentRevision, setFitContentRevision] = useState(0)
  const [zoomLevel, setZoomLevel] = useState(8)
  const [theme, setTheme] = useState(() => window.localStorage.getItem('aurum.theme.v1') === 'light' ? 'light' : 'dark')
  const [dialog, setDialog] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [feedStatus, setFeedStatus] = useState('disconnected')
  const [feedMessage, setFeedMessage] = useState(localBridgeEnabled
    ? 'Open and sign in to the Exness MT5 desktop terminal, then connect.'
    : 'Hosted preview uses sample data. Run this project locally for Exness MT5 and ChatGPT bridge access.')
  const [liveData, setLiveData] = useState(null)
  const [connecting, setConnecting] = useState(false)
  const [rewardRatio, setRewardRatio] = useState(2)
  const [journalEntries, setJournalEntries] = useState(() => readJournal())
  const journalEntriesRef = useRef(journalEntries)
  const commitJournalEntries = useCallback((update) => {
    const current = journalEntriesRef.current
    const next = typeof update === 'function' ? update(current) : update
    if (next === current) return
    journalEntriesRef.current = next
    writeJournal(next)
    setJournalEntries(next)
  }, [])
  const lastChartCommandId = useRef(0)
  const demoCandles = useMemo(() => createDemoCandles(timeframe), [timeframe])
  const hasLiveQuote = liveData && ['live', 'limited_history', 'stale'].includes(feedStatus) && Number.isFinite(liveData.bid)
  const hasLiveBars = hasLiveQuote && liveData.timeframe === timeframe && liveData.candles?.length >= 20
  const sourceCandles = hasLiveBars
    ? liveData.candles.map(({ open, high, low, close, time, tickVolume, realVolume }) => ({ open, high, low, close, time, tickVolume, realVolume }))
    : demoCandles
  const chartCandles = useMemo(() => sourceCandles.slice(-92), [sourceCandles])
  const analysis = useMemo(() => analyzeDemoMarket(sourceCandles), [sourceCandles])
  const actualConnection = feedStatus === 'live' || feedStatus === 'limited_history'
  const liveAnalysis = actualConnection && hasLiveBars
  const price = hasLiveQuote ? liveData.bid : analysis.price
  const planEntryPrice = liveAnalysis
    ? analysis.direction === 'BUY' ? liveData.ask : liveData.bid
    : analysis.price
  const tradePlan = useMemo(() => createTradePlan(analysis, sourceCandles, {
    ratio: rewardRatio,
    entryPrice: planEntryPrice,
    tickSize: liveData?.specs?.tickSize,
    digits: liveData?.specs?.digits ?? 3,
    source: liveAnalysis ? 'LIVE' : 'DEMO',
    stale: feedStatus === 'stale',
  }), [analysis, sourceCandles, rewardRatio, planEntryPrice, liveData, liveAnalysis, feedStatus])
  const signalSource = liveAnalysis ? 'LIVE' : 'DEMO'
  const signalSymbol = liveData?.symbol || 'XAUUSDm'
  const signalBarTime = sourceCandles.at(-1)?.time
  const signalKey = tradePlan && Number.isFinite(signalBarTime)
    ? `${signalSource}:${signalSymbol}:${timeframe}:${signalBarTime}:${analysis.direction}`
    : null
  const comparisonPrice = liveAnalysis ? price : analysis.price
  const positive = comparisonPrice >= chartCandles[0].open
  const change = ((comparisonPrice - chartCandles[0].open) / chartCandles[0].open) * 100
  const onOpenSettings = () => setActivePage('Settings')
  const toggleTheme = () => setTheme((current) => {
    const next = current === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem('aurum.theme.v1', next)
    return next
  })

  useEffect(() => {
    document.documentElement.lang = language === 'km' ? 'km' : 'en'
  }, [language])

  useEffect(() => {
    if (!signalKey || !tradePlan) return
    const entry = makeJournalEntry({
      analysis,
      timeframe,
      price: tradePlan.entry,
      ratio: rewardRatio,
      source: signalSource,
      symbol: signalSymbol,
      tradePlan,
      signalKey,
      signalBarTime,
    })
    commitJournalEntries((current) => current.some((saved) => saved.signalKey === signalKey) ? current : [entry, ...current])
  }, [analysis, timeframe, rewardRatio, signalSource, signalSymbol, tradePlan, signalKey, signalBarTime, commitJournalEntries])

  useEffect(() => {
    if (!sourceCandles.length) return
    const source = hasLiveBars ? 'LIVE' : 'DEMO'
    const next = resolveJournalOutcomes(journalEntriesRef.current, {
      symbol: signalSymbol,
      timeframe,
      source,
      candles: sourceCandles,
    })
    if (next !== journalEntriesRef.current) commitJournalEntries(next)
  }, [sourceCandles, timeframe, signalSymbol, hasLiveBars, commitJournalEntries])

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
  const updateJournalEntry = (id, changes) => {
    commitJournalEntries((current) => current.map((entry) => entry.id === id ? { ...entry, ...changes, updatedAt: new Date().toISOString() } : entry))
  }
  const deleteJournalEntry = (id) => {
    commitJournalEntries((current) => current.filter((entry) => entry.id !== id))
  }
  const openSetups = () => setActivePage('Setups')
  const openJournal = () => setActivePage('Journal')
  const setupCount = journalEntries.filter((entry) => entry.status === 'watching' || entry.status === 'ambiguous').length
  const displayDate = new Date().toLocaleDateString(language === 'km' ? 'km-KH' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()

  return <div className={`app-shell theme-${theme}`}>
    <Sidebar active={activePage} onChange={setActivePage} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} setupCount={setupCount} />
    <div className="main-shell">
      <Topbar page={activePage} onMenu={() => setMobileOpen(true)} onOpenSettings={onOpenSettings} onHelp={() => setDialog('help')} onNotifications={() => setDialog('notifications')} feedStatus={feedStatus} theme={theme} onToggleTheme={toggleTheme} />
      <main className="main-content">
        {activePage === 'Overview' || activePage === 'Market chart' ? <>
          <div className="page-intro overview-intro"><div><div className="eyebrow">{displayDate} <span>·</span> {t('GOLD WORKSPACE')}</div><h1>{t('Market overview')}</h1><p>{t('A clear view of the market. A calmer way to decide.')}</p></div><button className="outline-button" onClick={onOpenSettings}><Settings2 size={15} /> {t('Data settings')}</button></div>
          <ProviderCard feedStatus={feedStatus} feedMessage={feedMessage} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} />
          <section className="market-banner"><div className="instrument-name"><div className="gold-icon">Au</div><div><div className="instrument-title">{t('Gold Spot')} <Tag tone={actualConnection ? 'green' : 'neutral'}>{liveData?.symbol || 'XAUUSDm'}</Tag></div><span>{actualConnection ? `${t('Exness')} ${liveData?.server || 'MT5'} · ${t('broker quote')}` : t('Sample workspace · no live broker connection')} <i /> {actualConnection ? t('MT5 feed') : t('Demo feed')}</span></div></div><div className="market-price"><span>{hasLiveQuote ? (feedStatus === 'stale' ? t('LAST BID · STALE') : t('LIVE BID')) : t('DEMO PRICE')}</span><strong>${money(price)}</strong><small className={hasLiveQuote && !liveAnalysis ? 'text-muted' : positive ? 'text-green' : 'text-red'}>{hasLiveQuote && !liveAnalysis ? '—' : `${positive ? '+' : ''}${change.toFixed(2)}%`} <span>{liveAnalysis ? t('MT5 bars · selected timeframe') : hasLiveQuote ? t('Quote · sample chart') : t('sample bars')}</span></small></div><div className="banner-stat"><span>{t('ASK')}</span><strong>{hasLiveQuote ? `$${money(liveData.ask)}` : t('Connect MT5')}</strong><small>{hasLiveQuote && liveData.tickTimeUtc ? `${t('Tick')} ${new Date(liveData.tickTimeUtc).toLocaleTimeString()}` : t('Account quote unavailable')}</small></div><div className="banner-stat"><span>{t('FLOATING SPREAD')}</span><strong>{hasLiveQuote ? `$${Number(liveData.spreadPrice).toFixed(liveData.specs?.digits ?? 3)}` : '—'}</strong><small>{hasLiveQuote && Number.isFinite(liveData.spreadPoints) ? `${liveData.spreadPoints.toFixed(0)} ${t('points · broker feed')}` : t('Read from bid / ask')}</small></div><button className="banner-arrow" aria-label={t('Open chart')} onClick={() => setActivePage('Market chart')}><ArrowRight size={17} /></button></section>
          <div className="metrics-grid"><MetricCard icon={TrendingUp} label={t('Market direction')} value={t(analysis.direction === 'WAIT' ? 'Neutral' : analysis.direction === 'BUY' ? 'Bullish' : 'Bearish')} note={liveAnalysis ? t('Rule preview · live MT5 bars') : t('Rule preview · sample bars')} tone={analysis.direction === 'WAIT' ? 'gold' : analysis.direction === 'BUY' ? 'green' : 'red'} extra={liveAnalysis ? t('LIVE INPUT') : t('DEMO')} /><MetricCard icon={Activity} label={t('Volatility (ATR 14)')} value={`$${analysis.atr.toFixed(2)}`} note={liveAnalysis ? t('MT5 bars · selected timeframe') : t('Sample bars')} tone="gold" /><MetricCard icon={Gauge} label={t('RSI momentum')} value={analysis.rsi.toFixed(1)} note={t(analysis.rsi > 60 ? 'Momentum elevated' : analysis.rsi < 40 ? 'Momentum subdued' : 'Neutral zone')} tone={analysis.rsi > 60 ? 'green' : analysis.rsi < 40 ? 'red' : 'gold'} extra="14" /><MetricCard icon={Target} label={t('Signal alignment')} value={`${analysis.confidence}%`} note={t('Not win probability')} tone="violet" extra={t('RULES')} /></div>
          <div className="dashboard-grid"><div className="dashboard-main"><PriceChart candles={sourceCandles} analysis={analysis} tradePlan={tradePlan} timeframe={timeframe} onTimeframe={setTimeframe} showEma={showEma} setShowEma={setShowEma} showZones={showZones} setShowZones={setShowZones} fitContentRevision={fitContentRevision} setFitContentRevision={setFitContentRevision} zoomLevel={zoomLevel} setZoomLevel={setZoomLevel} theme={theme} feedStatus={hasLiveBars ? feedStatus : 'disconnected'} liveData={liveData} /><IndicatorPanel analysis={analysis} liveInput={hasLiveBars && actualConnection} /><JournalPanel entries={journalEntries} onOpen={() => setActivePage('Journal')} /></div><div className="dashboard-side"><SignalPanel analysis={analysis} tradePlan={tradePlan} feedStatus={hasLiveBars ? feedStatus : 'disconnected'} onViewSetups={openSetups} /><StructurePanel analysis={analysis} liveInput={hasLiveBars && actualConnection} /><NewsPanel /></div></div>
          <footer className="page-footer"><span><ShieldCheck size={14} /> {liveAnalysis ? t('Read-only market analysis. This app does not place MT5 orders.') : hasLiveQuote ? t('A broker quote is available, but this timeframe is using sample bars for analysis.') : t('Sample data only until Exness MT5 connects. Not a live quote.')}</span><span>{t('Data status')}: <strong>{liveAnalysis ? 'Exness MT5' : hasLiveQuote ? t('Quote + sample bars') : t('simulated')}</strong></span></footer>
        </> : activePage === 'Settings' ? <SettingsPage feedStatus={feedStatus} feedMessage={feedMessage} liveData={liveData} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} /> : activePage === 'Setups' ? <SetupsPage analysis={analysis} price={liveAnalysis ? price : analysis.price} tradePlan={tradePlan} timeframe={timeframe} feedStatus={hasLiveBars ? feedStatus : 'disconnected'} rewardRatio={rewardRatio} onRewardRatio={setRewardRatio} onOpenJournal={openJournal} journalCount={journalEntries.length} /> : activePage === 'Journal' ? <JournalPage entries={journalEntries} onUpdate={updateJournalEntry} onDelete={deleteJournalEntry} onOpenSetups={openSetups} /> : <AlternatePage page={activePage} feedStatus={feedStatus} feedMessage={feedMessage} onConnect={connectMt5} onDisconnect={disconnectMt5} connecting={connecting} />}
      </main>
    </div>
    {dialog && <AppDialog kind={dialog} feedStatus={feedStatus} feedMessage={feedMessage} onClose={() => setDialog(null)} />}
  </div>
}
