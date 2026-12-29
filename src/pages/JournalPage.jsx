import { Fragment, useState } from 'react'
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, CircleHelp, Trash2 } from 'lucide-react'
import { useI18n } from '../lib/i18n.jsx'

function money(value) {
  return Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 5 })
}

function Tag({ children, tone = 'neutral', dot = false }) {
  return <span className={`tag tag-${tone}`}>{dot && <i />}{children}</span>
}

function winRate(entries, source) {
  const settled = entries.filter((entry) => entry.source === source && (entry.status === 'target' || entry.status === 'stopped'))
  return { resolved: settled.length, value: settled.length ? settled.filter((entry) => entry.status === 'target').length / settled.length * 100 : null }
}

export default function JournalPage({ entries, onUpdate, onDelete, onOpenSetups }) {
  const { t, language } = useI18n()
  const [expandedId, setExpandedId] = useState(null)
  const openCount = entries.filter((entry) => entry.status === 'watching' || entry.status === 'ambiguous').length
  const demoCount = entries.filter((entry) => entry.source === 'DEMO').length
  const liveCount = entries.filter((entry) => entry.source === 'LIVE').length
  const targetCount = entries.filter((entry) => entry.status === 'target').length
  const stoppedCount = entries.filter((entry) => entry.status === 'stopped').length
  const liveRate = winRate(entries, 'LIVE')
  const demoRate = winRate(entries, 'DEMO')
  const locale = language === 'km' ? 'km-KH' : 'en-US'
  const rateText = (rate) => rate.value === null ? '—' : `${rate.value.toFixed(1)}%`

  return <div className="alternate-page journal-page">
    <div className="page-intro"><div><div className="eyebrow">{t('REVIEW · LEARN · REFINE')}</div><h1>{t('Signal history')}</h1><p>{t('Every directional signal is recorded automatically. Outcomes are checked against later bars or can be updated manually.')}</p></div><button className="outline-button" onClick={onOpenSetups}><BookOpen size={16} /> {t('Review setups')}</button></div>
    <div className="journal-stats signal-stats"><div className="journal-stat panel"><span>{t('TOTAL SIGNALS')}</span><strong>{entries.length}</strong><small>{t('Live')} {liveCount} · {t('Demo')} {demoCount}</small></div><div className="journal-stat panel"><span>{t('LIVE WIN RATE')}</span><strong>{rateText(liveRate)}</strong><small>{liveRate.resolved} {t('resolved signals')}</small></div><div className="journal-stat panel"><span>{t('DEMO WIN RATE')}</span><strong>{rateText(demoRate)}</strong><small>{demoRate.resolved} {t('resolved signals')}</small></div><div className="journal-stat panel"><span>{t('TAKE PROFIT COUNT')}</span><strong className="text-green">{targetCount}</strong><small>{t('TP reached')}</small></div><div className="journal-stat panel"><span>{t('STOP LOSS COUNT')}</span><strong className="text-red">{stoppedCount}</strong><small>{t('SL hit')}</small></div><div className="journal-stat panel"><span>{t('PENDING')}</span><strong>{openCount}</strong><small>{t('Watching or needs review')}</small></div></div>
    <section className="panel journal-table-panel"><div className="panel-heading journal-table-heading"><div><h2>{t('Signal history')}</h2><p>{entries.length ? t('Review each signal, its saved indicator snapshot, and its outcome.') : t('Directional signals are stored here automatically when the rules show BUY or SELL.')}</p></div><Tag tone="neutral">{t('SAVED ON THIS DEVICE')}</Tag></div>{entries.length ? <div className="journal-table-scroll"><table className="journal-table"><thead><tr><th>{t('RECORDED')}</th><th>{t('PAIR / TF')}</th><th>{t('BIAS')}</th><th>{t('ENTRY')}</th><th>{t('STOP LOSS')}</th><th>{t('TAKE PROFIT')}</th><th>{t('SOURCE')}</th><th>{t('STATUS')}</th><th>{t('PLANNED R')}</th><th>{t('ANALYSIS')}</th><th>{t('NOTES')}</th><th aria-label={t('Actions')} /></tr></thead><tbody>{entries.map((entry) => {
      const detail = entry.analysisSnapshot || {}
      const isExpanded = expandedId === entry.id
      return <Fragment key={entry.id}>
        <tr key={entry.id}>
          <td><strong>{new Date(entry.createdAt).toLocaleDateString(locale)}</strong><span>{new Date(entry.createdAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</span></td>
          <td><strong>{entry.symbol}</strong><span>{entry.timeframe.toUpperCase()}</span></td>
          <td><Tag tone={entry.direction === 'BUY' ? 'green' : entry.direction === 'SELL' ? 'red' : 'neutral'}>{t(entry.direction)}</Tag></td>
          <td>${money(entry.entryReference)}</td>
          <td>{Number.isFinite(entry.stopLoss) ? <strong className="text-red">${money(entry.stopLoss)}</strong> : '—'}</td>
          <td>{Number.isFinite(entry.takeProfit) ? <strong className="text-green">${money(entry.takeProfit)}</strong> : '—'}</td>
          <td><Tag tone={entry.source === 'LIVE' ? 'green' : 'gold'} dot>{t(entry.source)}</Tag></td>
          <td><select className={`journal-status status-${entry.status}`} value={entry.status} onChange={(event) => onUpdate(entry.id, { status: event.target.value, resolutionSource: event.target.value === 'watching' ? null : 'manual' })} aria-label={`${t('Update status for')} ${t(entry.direction)} ${entry.symbol}`}><option value="watching">{t('Watching')}</option><option value="target">{t('Target reached')}</option><option value="stopped">{t('Stopped out')}</option><option value="ambiguous">{t('Needs review')}</option><option value="cancelled">{t('Cancelled')}</option></select><span>{entry.resolutionSource === 'auto' ? t('Auto from later bars') : entry.status === 'watching' ? t('Waiting for TP or SL') : entry.status === 'ambiguous' ? t('TP and SL touched in one bar; review') : t('Manual log')}</span></td>
          <td><strong className={entry.status === 'target' ? 'text-green' : entry.status === 'stopped' ? 'text-red' : 'text-muted'}>{entry.status === 'target' ? `${t('Planned')} +${entry.targetR}R` : entry.status === 'stopped' ? t('Planned -1R') : '—'}</strong><span>{entry.status === 'watching' ? t('Unresolved') : t('Manual log')}</span></td>
          <td><button className="journal-detail-toggle" type="button" aria-expanded={isExpanded} onClick={() => setExpandedId(isExpanded ? null : entry.id)}>{t(isExpanded ? 'Hide details' : 'Details')}{isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button></td>
          <td><input className="journal-note-input" defaultValue={entry.notes || ''} placeholder={t('Add note')} onBlur={(event) => { if (event.target.value !== (entry.notes || '')) onUpdate(entry.id, { notes: event.target.value }) }} aria-label={`${t('Notes for')} ${t(entry.direction)} ${entry.symbol}`} /></td>
          <td><button className="delete-entry" onClick={() => { if (window.confirm(t('Delete this journal entry?'))) onDelete(entry.id) }} aria-label={t('Delete journal entry')}><Trash2 size={16} /></button></td>
        </tr>
        {isExpanded && <tr className="journal-detail-row" key={`${entry.id}-detail`}><td colSpan={12}><div className="journal-detail-grid">
          <div><span>{t('Rule score')}</span><strong>{entry.confidence ?? '—'}%</strong></div><div><span>RSI (14)</span><strong>{Number.isFinite(detail.rsi ?? entry.rsi) ? Number(detail.rsi ?? entry.rsi).toFixed(1) : '—'}</strong></div><div><span>ATR (14)</span><strong>{Number.isFinite(detail.atr) ? `$${money(detail.atr)}` : '—'}</strong></div><div><span>EMA 20 / 50</span><strong>{Number.isFinite(detail.ema20) && Number.isFinite(detail.ema50) ? `${money(detail.ema20)} / ${money(detail.ema50)}` : '—'}</strong></div><div><span>EMA 200</span><strong>{Number.isFinite(detail.ema200) ? `$${money(detail.ema200)}` : '—'}</strong></div><div><span>MACD / signal</span><strong>{Number.isFinite(detail.macd) && Number.isFinite(detail.macdSignal) ? `${money(detail.macd)} / ${money(detail.macdSignal)}` : '—'}</strong></div><div><span>{t('Support / resistance')}</span><strong>{Number.isFinite(detail.support) && Number.isFinite(detail.resistance) ? `$${money(detail.support)} / $${money(detail.resistance)}` : '—'}</strong></div><div><span>{t('Rule votes')}</span><strong>{Number.isFinite(detail.bullish) ? `${t('Bullish')} ${detail.bullish} · ${t('Bearish')} ${detail.bearish}` : '—'}</strong></div><div><span>{t('Bars analyzed')}</span><strong>{detail.barsAnalyzed ?? '—'}</strong></div><div><span>{t('Risk distance')}</span><strong>{Number.isFinite(entry.riskDistance) ? `$${money(entry.riskDistance)}` : '—'}</strong></div>
        <div><span>{t('Risk model')}</span><strong>{entry.planMethod || '—'}</strong></div></div><p className="journal-detail-caption">{entry.source === 'LIVE' ? t('Snapshot from Exness MT5 bars at signal time.') : t('Snapshot from generated sample bars; not market history.')}{entry.status === 'ambiguous' ? ` ${t('The candle touched both levels, so the order inside that candle cannot be determined from OHLC data.')}` : ''}</p></td></tr>}
      </Fragment>
    })}</tbody></table></div> : <div className="journal-full-empty"><div className="journal-full-empty-icon"><BookOpen size={23} /></div><h2>{t('No signals recorded yet')}</h2><p>{t('A directional signal is added automatically when the rules produce BUY or SELL and a risk plan can be calculated.')}</p><button className="primary-action" onClick={onOpenSetups}>{t('Open setups')} <ArrowRight size={16} /></button></div>}</section>
    {entries.length > 0 && <div className="journal-footnote"><CircleHelp size={15} /><span>{t('Win rate = TP divided by TP + SL, calculated separately for live and demo signals. Pending and same-bar ambiguous outcomes are excluded. These are signal plans, not executed trades or verified account fills.')}</span></div>}
  </div>
}
