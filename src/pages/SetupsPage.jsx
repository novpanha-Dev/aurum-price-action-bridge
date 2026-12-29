import { Activity, ArrowRight, ArrowUpRight, ArrowDownRight, BookmarkPlus, Check, Clock3, Gauge, ShieldCheck, Sparkles, Target } from 'lucide-react'

function money(value) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })
}

function Tag({ children, tone = 'neutral', dot = false }) {
  return <span className={`tag tag-${tone}`}>{dot && <i />}{children}</span>
}

export default function SetupsPage({ analysis, price, timeframe, feedStatus, rewardRatio, onRewardRatio, onSave, journalCount, isDuplicate }) {
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  const isWait = analysis.direction === 'WAIT'
  const insufficientHistory = !analysis.historyReady
  const isBuy = analysis.direction === 'BUY'
  const side = isBuy ? 'BUY' : 'SELL'
  const readiness = [
    { label: 'EMA 20 / 50 alignment', value: analysis.ema20 > analysis.ema50 ? 'Bullish' : 'Bearish', match: isBuy ? analysis.ema20 > analysis.ema50 : analysis.ema20 < analysis.ema50 },
    { label: 'RSI confirmation', value: analysis.rsi.toFixed(1), match: isBuy ? analysis.rsi > 52 : analysis.rsi < 48 },
    { label: 'MACD momentum', value: analysis.macd > analysis.macdSignal ? 'Positive' : 'Negative', match: isBuy ? analysis.macd > analysis.macdSignal : analysis.macd < analysis.macdSignal },
    { label: 'Structure filter', value: analysis.structure, match: isBuy ? analysis.price > analysis.ema50 : analysis.price < analysis.ema50 },
  ]

  return <div className="alternate-page setups-page">
    <div className="page-intro"><div><div className="eyebrow">XAUUSD · DECISION WORKSPACE</div><h1>Setups</h1><p>Review rule alignment, record a setup, and track what happened next.</p></div><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{live ? 'EXNESS LIVE' : stale ? 'STALE QUOTE' : 'DEMO DATA'}</Tag></div>
    <section className="setup-workbench">
      <div className={`setup-feature ${isWait ? 'setup-wait' : isBuy ? 'setup-buy' : 'setup-sell'}`}>
        <div className="setup-feature-head"><div className="setup-feature-label"><span className="setup-feature-icon">{isWait ? <Clock3 size={18} /> : isBuy ? <ArrowUpRight size={20} /> : <ArrowDownRight size={20} />}</span><div><span className="setup-kicker">CURRENT RULE SCREEN</span><h2>{isWait ? 'Wait for confirmation' : `${side} setup candidate`}</h2></div></div><Tag tone={live ? 'green' : 'gold'} dot>{live ? 'LIVE INPUT' : 'SIMULATED'}</Tag></div>
        <p className="setup-description">{insufficientHistory ? `Only ${analysis.barsAnalyzed} bars are loaded. The 200-bar trend filter is unavailable, so the engine will not produce a directional setup yet.` : isWait ? 'The selected rules do not agree strongly enough to create a directional setup. Keep it on watch and wait for another bar.' : `${side} conditions pass the local rule screen on ${timeframe.toUpperCase()}. This is a candidate for review, not a validated trade signal.`}</p>
        <div className="setup-summary-grid"><div><span>REFERENCE PRICE</span><strong>${money(price)}</strong><small>{live ? 'Current Exness bid' : 'Sample price · demo only'}</small></div><div><span>TIMEFRAME</span><strong>{timeframe.toUpperCase()}</strong><small>MT5 bar interval</small></div><div><span>RULE ALIGNMENT</span><strong>{analysis.confidence}%</strong><small>Not win probability</small></div><div><span>STRUCTURE</span><strong className="setup-structure-value">{analysis.structure}</strong><small>EMA-based heuristic</small></div></div>
        <div className="setup-plan-row"><div><span className="setup-kicker">TARGET PROFILE</span><div className="rr-selector" role="group" aria-label="Reward ratio"><button className={rewardRatio === 2 ? 'rr-active' : ''} onClick={() => onRewardRatio(2)}>1 : 2R</button><button className={rewardRatio === 3 ? 'rr-active' : ''} onClick={() => onRewardRatio(3)}>1 : 3R</button></div></div><div className="setup-plan-note"><ShieldCheck size={15} /><span>Entry, stop distance and TP price stay unset until the MT5 tick size and your pip convention are confirmed.</span></div><button className="primary-action" disabled={isWait || stale || isDuplicate} onClick={onSave}><BookmarkPlus size={15} /> {stale ? 'Reconnect feed' : isWait ? 'No directional setup' : isDuplicate ? 'Already in journal' : 'Add to journal'}</button></div>
      </div>
      <div className="setup-method panel"><div className="panel-heading compact-heading"><div><h2>Why this setup is here</h2><p>{live ? 'Calculated from current Exness MT5 bars' : 'Calculated from sample candles'}</p></div><div className="method-icon"><Sparkles size={16} /></div></div><div className="setup-check-list">{readiness.map((item) => <div className="setup-check-row" key={item.label}><div className={`setup-check-icon ${item.match ? 'check-pass' : 'check-neutral'}`}>{item.match ? <Check size={14} /> : <Activity size={14} />}</div><div className="setup-check-copy"><strong>{item.label}</strong><span>{item.match ? 'Supports the current bias' : 'Does not confirm this bias'}</span></div><span className={`setup-check-value ${item.match ? 'text-green' : 'text-muted'}`}>{item.value}</span></div>)}</div><div className="setup-method-footer"><Gauge size={14} /><span>Rules are deterministic and explainable. This workspace has no connected LLM or validated performance history.</span></div></div>
    </section>
    <div className="setup-lower-grid"><section className="panel setup-guidance"><div className="panel-heading compact-heading"><div><h2>Risk plan</h2><p>Selected target-to-risk ratio</p></div><Target size={17} className="heading-icon" /></div><div className="risk-plan-main"><div className="risk-plan-ratio">1 : {rewardRatio}<span>R</span></div><div><strong>Target profile</strong><p>At a 1R stop distance, the target would be {rewardRatio}R away. Actual prices are not calculated until broker tick and pip conventions are confirmed.</p></div></div><div className="risk-plan-foot"><ShieldCheck size={14} /><span>Manual setup tracking only. No orders are sent to MT5.</span></div></section><section className="panel setup-activity"><div className="panel-heading compact-heading"><div><h2>Setup journal</h2><p>Saved locally in this browser</p></div><span className="activity-count">{journalCount}</span></div>{journalCount ? <div className="setup-activity-copy"><span>{journalCount} setup{journalCount === 1 ? '' : 's'} recorded</span><span>Open Journal to update outcomes.</span></div> : <div className="setup-activity-empty"><span className="journal-empty-icon"><BookmarkPlus size={17} /></span><strong>No saved setups yet</strong><span>Save a directional candidate to start tracking.</span></div>}</section></div>
  </div>
}
