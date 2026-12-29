const TIMEFRAME_SEEDS = { '5m': 17, '15m': 31, '1h': 47, '4h': 71, '1d': 97 }

function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function createDemoCandles(timeframe = '15m', count = 240) {
  const random = seeded(TIMEFRAME_SEEDS[timeframe] ?? 31)
  const interval = { '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400 }[timeframe] ?? 900
  const sampleBaseTime = 1_700_000_000
  const candles = []
  let previous = 2638.4
  for (let i = 0; i < count; i += 1) {
    const wave = Math.sin(i / 8.1) * 0.66 + Math.sin(i / 19) * 0.5
    const drift = i > 58 ? -0.045 : 0.018
    const open = previous
    const close = open + (random() - 0.49) * 3.65 + wave + drift
    const high = Math.max(open, close) + random() * 1.55 + 0.3
    const low = Math.min(open, close) - random() * 1.45 - 0.28
    candles.push({ time: sampleBaseTime + i * interval, open, high, low, close })
    previous = close
  }
  return candles
}

export function ema(values, period) {
  const k = 2 / (period + 1)
  const result = []
  let current = values[0] ?? 0
  values.forEach((value, index) => {
    current = index === 0 ? value : value * k + current * (1 - k)
    result.push(current)
  })
  return result
}

export function rsi(values, period = 14) {
  if (values.length <= period) return 50
  let gains = 0
  let losses = 0
  for (let i = values.length - period; i < values.length; i += 1) {
    const difference = values[i] - values[i - 1]
    if (difference >= 0) gains += difference
    else losses -= difference
  }
  if (losses === 0) return 100
  const relativeStrength = gains / losses
  return 100 - 100 / (1 + relativeStrength)
}

export function analyzeDemoMarket(candles) {
  const closes = candles.map((candle) => candle.close)
  const last = candles.at(-1)
  const shortEma = ema(closes, 20).at(-1)
  const mediumEma = ema(closes, 50).at(-1)
  const historyReady = closes.length >= 200
  const longEma = historyReady ? ema(closes, 200).at(-1) : null
  const currentRsi = rsi(closes)
  const fastMacd = ema(closes, 12)
  const slowMacd = ema(closes, 26)
  const macdSeries = fastMacd.map((value, index) => value - slowMacd[index])
  const macdLine = macdSeries.at(-1)
  const macdSignal = ema(macdSeries, 9).at(-1)
  const ranges = candles.slice(-14).map((candle, index) => {
    const previousClose = candles.at(-15 + index)?.close ?? candle.open
    return Math.max(candle.high - candle.low, Math.abs(candle.high - previousClose), Math.abs(candle.low - previousClose))
  })
  const atr = ranges.reduce((sum, range) => sum + range, 0) / ranges.length
  const bullish = Number(last.close > shortEma) + Number(shortEma > mediumEma) + Number(historyReady && mediumEma > longEma) + Number(currentRsi > 52)
  const bearish = Number(last.close < shortEma) + Number(shortEma < mediumEma) + Number(historyReady && mediumEma < longEma) + Number(currentRsi < 48)
  const direction = !historyReady ? 'WAIT' : bullish >= 3 ? 'BUY' : bearish >= 3 ? 'SELL' : 'WAIT'
  const confidence = historyReady ? Math.round(47 + Math.max(bullish, bearish) * 9 + Math.abs(currentRsi - 50) * 0.25) : 0
  const high = Math.max(...candles.slice(-24).map((candle) => candle.high))
  const low = Math.min(...candles.slice(-24).map((candle) => candle.low))
  const structure = last.close > mediumEma ? 'Mild bullish structure' : last.close < mediumEma ? 'Mild bearish structure' : 'Balanced structure'

  return {
    price: last.close,
    direction,
    confidence: Math.min(confidence, 78),
    rsi: currentRsi,
    atr,
    ema20: shortEma,
    ema50: mediumEma,
    ema200: longEma,
    historyReady,
    barsAnalyzed: candles.length,
    macd: macdLine,
    macdSignal,
    support: low,
    resistance: high,
    structure,
    bullish,
    bearish,
    last,
  }
}

export function createTradePlan(analysis, candles, options = {}) {
  const { ratio = 2, entryPrice, tickSize, digits = 3, source = 'DEMO', stale = false } = options
  if (!analysis || !candles?.length || !['BUY', 'SELL'].includes(analysis.direction) || stale) return null
  if (!Number.isFinite(entryPrice) || !Number.isFinite(analysis.atr) || analysis.atr <= 0) return null

  const isBuy = analysis.direction === 'BUY'
  const recent = candles.slice(-12)
  const safeTick = Number.isFinite(tickSize) && tickSize > 0 ? tickSize : 10 ** -digits
  const swingLow = Math.min(...recent.map((bar) => bar.low))
  const swingHigh = Math.max(...recent.map((bar) => bar.high))
  const volatilityStop = isBuy ? entryPrice - analysis.atr * 1.5 : entryPrice + analysis.atr * 1.5
  const structuralStop = isBuy ? swingLow - safeTick : swingHigh + safeTick
  const rawStop = isBuy ? Math.min(volatilityStop, structuralStop) : Math.max(volatilityStop, structuralStop)
  const roundToTick = (value, direction) => {
    const units = value / safeTick
    const roundedUnits = direction === 'down' ? Math.floor(units + 1e-9) : Math.ceil(units - 1e-9)
    return Number((roundedUnits * safeTick).toFixed(digits))
  }
  const entry = Number(entryPrice.toFixed(digits))
  const stopLoss = roundToTick(rawStop, isBuy ? 'down' : 'up')
  const riskDistance = Math.abs(entry - stopLoss)
  if (!Number.isFinite(riskDistance) || riskDistance < safeTick) return null
  const targetPrice = isBuy ? entry + riskDistance * ratio : entry - riskDistance * ratio
  const takeProfit = roundToTick(targetPrice, isBuy ? 'up' : 'down')

  return {
    direction: analysis.direction,
    entry,
    stopLoss,
    takeProfit,
    riskDistance: Number(riskDistance.toFixed(digits)),
    rewardRatio: ratio,
    source,
    method: 'ATR(14) × 1.5 and 12-bar swing structure',
  }
}
