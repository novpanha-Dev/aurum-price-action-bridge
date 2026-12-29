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

export function makeJournalEntry({ analysis, timeframe, price, ratio, source, symbol, tradePlan }) {
  return {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    symbol,
    timeframe,
    direction: analysis.direction,
    entryReference: tradePlan?.entry ?? price,
    stopLoss: tradePlan?.stopLoss ?? null,
    takeProfit: tradePlan?.takeProfit ?? null,
    riskDistance: tradePlan?.riskDistance ?? null,
    targetR: ratio,
    status: 'watching',
    source,
    confidence: analysis.confidence,
    structure: analysis.structure,
    rsi: Number(analysis.rsi.toFixed(1)),
    notes: '',
  }
}
