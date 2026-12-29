import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookmarkPlus, Check, Clock3, Gauge, ShieldCheck, Sparkles, Target } from 'lucide-react'
import { useI18n } from '../lib/i18n.jsx'

function money(value) {
  return Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5 })
}

function Tag({ children, tone = 'neutral', dot = false }) {
  return <span className={`tag tag-${tone}`}>{dot && <i />}{children}</span>
}

export default function SetupsPage({ analysis, price, tradePlan, timeframe, feedStatus, rewardRatio, onRewardRatio, onOpenJournal, journalCount }) {
  const { t } = useI18n()
  const live = feedStatus === 'live' || feedStatus === 'limited_history'
  const stale = feedStatus === 'stale'
  const isWait = analysis.direction === 'WAIT'
  const insufficientHistory = !analysis.historyReady
  const isBuy = analysis.direction === 'BUY'
  const isSell = analysis.direction === 'SELL'
  const side = isBuy ? 'BUY' : 'SELL'
  const readiness = [
    { label: 'Price vs EMA 20', value: analysis.price > analysis.ema20 ? 'Above' : 'Below', match: isBuy ? analysis.price > analysis.ema20 : isSell && analysis.price < analysis.ema20 },
    { label: 'EMA 20 / 50 alignment', value: analysis.ema20 > analysis.ema50 ? 'Bullish' : 'Bearish', match: isBuy ? analysis.ema20 > analysis.ema50 : isSell && analysis.ema20 < analysis.ema50 },
    { label: 'EMA 50 / 200 trend', value: analysis.historyReady ? analysis.ema50 > analysis.ema200 ? 'Bullish' : 'Bearish' : 'Need 200 bars', match: analysis.historyReady && (isBuy ? analysis.ema50 > analysis.ema200 : isSell && analysis.ema50 < analysis.ema200) },
    { label: 'RSI threshold', value: analysis.rsi.toFixed(1), match: isBuy ? analysis.rsi > 52 : isSell && analysis.rsi < 48 },
    { label: 'MACD context', value: analysis.macd > analysis.macdSignal ? 'Positive' : 'Negative', match: isBuy ? analysis.macd > analysis.macdSignal : isSell && analysis.macd < analysis.macdSignal },
  ]
  const planReady = Boolean(tradePlan) && !stale

  return <div className="alternate-page setups-page">
    <div className="page-intro"><div><div className="eyebrow">XAUUSD · {t('DECISION WORKSPACE')}</div><h1>{t('Setups')}</h1><p>{t('Review the analysis, risk levels, and signal history.')}</p></div><Tag tone={live ? 'green' : stale ? 'red' : 'gold'} dot>{live ? t('EXNESS LIVE') : stale ? t('STALE QUOTE') : t('DEMO DATA')}</Tag></div>
    <section className="setup-workbench">
      <div className={`setup-feature ${isWait ? 'setup-wait' : isBuy ? 'setup-buy' : 'setup-sell'}`}>
        <div className="setup-feature-head"><div className="setup-feature-label"><span className="setup-feature-icon">{isWait ? <Clock3 size={19} /> : isBuy ? <ArrowUpRight size={21} /> : <ArrowDownRight size={21} />}</span><div><span className="setup-kicker">{t('CURRENT RULE SCREEN')}</span><h2>{isWait ? t('Wait for confirmation') : `${t(side)} ${t('setup candidate')}`}</h2></div></div><Tag tone={live ? 'green' : 'gold'} dot>{live ? t('LIVE INPUT') : t('SIMULATED')}</Tag></div>
        <p className="setup-description">{insufficientHistory ? t('The 200-bar trend filter is unavailable, so the engine will not produce a directional setup yet.') : isWait ? t('The selected rules do not agree strongly enough to create a directional setup. Keep it on watch and wait for another bar.') : `${t('Conditions pass the local rule screen on')} ${timeframe.toUpperCase()}. ${t('This is a candidate for review, not a validated trade signal.')}`}</p>
        <div className="setup-summary-grid"><div><span>{t('ENTRY')}</span><strong>{tradePlan ? `$${money(tradePlan.entry)}` : `$${money(price)}`}</strong><small>{tradePlan ? live ? t('Current MT5 quote') : t('Sample price · demo only') : t('Reference price')}</small></div><div><span>{t('TIMEFRAME')}</span><strong>{timeframe.toUpperCase()}</strong><small>{t('MT5 bar interval')}</small></div><div><span>{t('RULE ALIGNMENT')}</span><strong>{analysis.confidence}%</strong><small>{t('Not win probability')}</small></div><div><span>{t('STRUCTURE')}</span><strong className="setup-structure-value">{t(analysis.structure)}</strong><small>{t('EMA-based heuristic')}</small></div></div>
        <div className="setup-plan-row"><div><span className="setup-kicker">{t('TARGET PROFILE')}</span><div className="rr-selector" role="group" aria-label={t('Reward ratio')}><button type="button" className={rewardRatio === 2 ? 'rr-active' : ''} aria-pressed={rewardRatio === 2} onClick={() => onRewardRatio(2)}>1 : 2R</button><button type="button" className={rewardRatio === 3 ? 'rr-active' : ''} aria-pressed={rewardRatio === 3} onClick={() => onRewardRatio(3)}>1 : 3R</button></div></div><div className="setup-plan-note"><ShieldCheck size={16} /><span>{t('Entry, SL and TP use ATR and recent swing levels. Treat them as estimates and review before use.')}</span></div><button className="primary-action" type="button" onClick={onOpenJournal}><BookmarkPlus size={16} /> {planReady ? t('View signal history') : t('Open signal history')}</button></div>
      </div>
      <div className="setup-method panel"><div className="panel-heading compact-heading"><div><h2>{t('Why this setup is here')}</h2><p>{live ? t('Calculated from current Exness MT5 bars') : t('Calculated from sample candles')}</p></div><div className="method-icon"><Sparkles size={17} /></div></div><div className="setup-check-list">{readiness.map((item) => <div className="setup-check-row" key={item.label}><div className={`setup-check-icon ${item.match ? 'check-pass' : 'check-neutral'}`}>{item.match ? <Check size={15} /> : <Activity size={15} />}</div><div className="setup-check-copy"><strong>{t(item.label)}</strong><span>{t(item.match ? 'Supports the current bias' : 'Does not confirm this bias')}</span></div><span className={`setup-check-value ${item.match ? 'text-green' : 'text-muted'}`}>{t(item.value)}</span></div>)}</div><div className="setup-method-footer"><Gauge size={15} /><span>{t('Rules are deterministic and explainable. No connected AI service or verified performance record is available.')}</span></div></div>
    </section>
    <div className="setup-lower-grid"><section className="panel setup-guidance"><div className="panel-heading compact-heading"><div><h2>{t('Risk plan')}</h2><p>{t('Selected target-to-risk ratio')}</p></div><Target size={18} className="heading-icon" /></div>{tradePlan ? <div className="risk-level-grid"><div><span>{t('Entry')}</span><strong>${money(tradePlan.entry)}</strong></div><div><span>{t('Stop loss')}</span><strong className="text-red">${money(tradePlan.stopLoss)}</strong></div><div><span>{t('Take profit')} · 1:{rewardRatio}R</span><strong className="text-green">${money(tradePlan.takeProfit)}</strong></div></div> : <div className="risk-plan-main"><div className="risk-plan-ratio">1 : {rewardRatio}<span>R</span></div><div><strong>{t('Target profile')}</strong><p>{t(isWait ? 'Wait for a directional result before levels can be calculated.' : 'A current, non-stale quote and a directional result are required to calculate levels.')}</p></div></div>}<div className="risk-plan-foot"><ShieldCheck size={15} /><span>{t('Every directional signal is saved to history automatically. This does not place an order.')}</span></div></section><section className="panel setup-activity"><div className="panel-heading compact-heading"><div><h2>{t('Signal history')}</h2><p>{t('Signal history is stored locally on this device.')}</p></div><span className="activity-count">{journalCount}</span></div>{journalCount ? <div className="setup-activity-copy"><span>{journalCount} {t(journalCount === 1 ? 'signal recorded' : 'signals recorded')}</span><span>{t('Open Journal to update outcomes.')}</span></div> : <div className="setup-activity-empty"><span className="journal-empty-icon"><BookmarkPlus size={18} /></span><strong>{t('No signals recorded yet')}</strong><span>{t('Directional signals are recorded automatically here.')}</span></div>}</section></div>
  </div>
}
