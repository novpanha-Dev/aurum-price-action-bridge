const STORAGE_KEY = 'aurum.xauusd.journal.v1'

export function readJournal() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function writeJournal(entries) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    return true
  } catch {
    return false
  }
}

export function makeJournalEntry({ analysis, timeframe, price, ratio, source, symbol, tradePlan, signalKey, signalBarTime }) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    symbol,
    timeframe,
    direction: analysis.direction,
    signalKey: signalKey || null,
    signalBarTime: Number.isFinite(signalBarTime) ? signalBarTime : null,
    entryReference: tradePlan?.entry ?? price,
    stopLoss: tradePlan?.stopLoss ?? null,
    takeProfit: tradePlan?.takeProfit ?? null,
    riskDistance: tradePlan?.riskDistance ?? null,
    planMethod: tradePlan?.method ?? null,
    targetR: ratio,
    status: 'watching',
    source,
    confidence: analysis.confidence,
    structure: analysis.structure,
    rsi: Number(analysis.rsi.toFixed(1)),
    analysisSnapshot: {
      atr: analysis.atr,
      ema20: analysis.ema20,
      ema50: analysis.ema50,
      ema200: analysis.ema200,
      macd: analysis.macd,
      macdSignal: analysis.macdSignal,
      support: analysis.support,
      resistance: analysis.resistance,
      bullish: analysis.bullish,
      bearish: analysis.bearish,
      barsAnalyzed: analysis.barsAnalyzed,
    },
    notes: '',
  }
}

export function resolveJournalOutcomes(entries, { symbol, timeframe, source, candles }) {
  if (!Array.isArray(candles) || !candles.length) return entries
  let changed = false
  const next = entries.map((entry) => {
    if (entry.status !== 'watching' || entry.symbol !== symbol || entry.timeframe !== timeframe || entry.source !== source) return entry
    if (!Number.isFinite(entry.signalBarTime) || !Number.isFinite(entry.stopLoss) || !Number.isFinite(entry.takeProfit)) return entry
    const laterBars = candles.filter((bar) => Number.isFinite(bar.time) && bar.time > entry.signalBarTime)
    for (const bar of laterBars) {
      const hitTarget = entry.direction === 'BUY' ? bar.high >= entry.takeProfit : bar.low <= entry.takeProfit
      const hitStop = entry.direction === 'BUY' ? bar.low <= entry.stopLoss : bar.high >= entry.stopLoss
      if (!hitTarget && !hitStop) continue
      changed = true
      if (hitTarget && hitStop) {
        return { ...entry, status: 'ambiguous', resolutionSource: 'auto', resolutionBarTime: bar.time, resolvedAt: new Date().toISOString() }
      }
      return {
        ...entry,
        status: hitTarget ? 'target' : 'stopped',
        resolutionSource: 'auto',
        resolutionBarTime: bar.time,
        resolvedAt: new Date().toISOString(),
      }
    }
    return entry
  })
  return changed ? next : entries
}
