import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
  createSeriesMarkers,
  LineSeries,
  LineStyle,
} from 'lightweight-charts'
import { ema } from '../lib/analysis.js'

function timeLabel(time, timeframe) {
  if (typeof time !== 'number') return ''
  const date = new Date(time * 1000)
  if (timeframe === '1d') return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  if (timeframe === '4h') return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit' })
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export default function TradingViewChart({ candles, analysis, timeframe, showEma, showZones, fitContentRevision = 0, live, stale, digits = 3 }) {
  const hostRef = useRef(null)
  const chartRef = useRef(null)
  const candleRef = useRef(null)
  const ema20Ref = useRef(null)
  const ema50Ref = useRef(null)
  const markersRef = useRef(null)
  const priceLinesRef = useRef([])
  const seriesMetaRef = useRef(null)
  const timeMapRef = useRef(new Map())
  const demoRef = useRef(!live && !stale)
  const timeframeRef = useRef(timeframe)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const chart = createChart(host, {
      width: Math.max(320, host.clientWidth),
      height: Math.max(210, host.clientHeight),
      layout: {
        background: { type: ColorType.Solid, color: '#10141a' },
        textColor: '#8590a0',
        fontFamily: "'DM Sans', Inter, sans-serif",
        fontSize: 10,
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: '#1d242d', style: LineStyle.Dotted },
        horzLines: { color: '#1d242d', style: LineStyle.Dotted },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#697485', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#313b49' },
        horzLine: { color: '#697485', width: 1, style: LineStyle.Dashed, labelBackgroundColor: '#313b49' },
      },
      rightPriceScale: { borderColor: '#252d38', minimumWidth: 74, scaleMargins: { top: 0.12, bottom: 0.12 } },
      timeScale: {
        borderColor: '#252d38',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 3,
        barSpacing: 8,
        tickMarkFormatter: (time) => {
          if (demoRef.current && typeof time === 'number') return `B${String(timeMapRef.current.get(time) ?? '').padStart(2, '0')}`
          return timeLabel(time, timeframeRef.current)
        },
      },
      localization: {
        priceFormatter: (price) => Number(price).toFixed(digits),
        timeFormatter: (time) => {
          if (demoRef.current && typeof time === 'number') return `Simulated sample bar ${timeMapRef.current.get(time) ?? ''}`
          return timeLabel(time, timeframeRef.current)
        },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true, axisDoubleClickReset: true },
    })
    const candlesSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#43c39c',
      downColor: '#e16c76',
      borderVisible: false,
      wickUpColor: '#43c39c',
      wickDownColor: '#e16c76',
      priceLineColor: '#50c6a0',
      priceLineStyle: LineStyle.Dashed,
      priceLineWidth: 1,
      lastValueVisible: true,
      priceFormat: { type: 'price', precision: digits, minMove: 10 ** -digits },
    })
    const ema20Series = chart.addSeries(LineSeries, { color: '#dbad57', lineWidth: 1, lineStyle: LineStyle.Solid, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
    const ema50Series = chart.addSeries(LineSeries, { color: '#9988e7', lineWidth: 1, lineStyle: LineStyle.Solid, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false })
    const markerApi = createSeriesMarkers(candlesSeries, [])
    chartRef.current = chart
    candleRef.current = candlesSeries
    ema20Ref.current = ema20Series
    ema50Ref.current = ema50Series
    markersRef.current = markerApi

    const resizeObserver = new ResizeObserver((entries) => {
      const width = Math.floor(entries[0]?.contentRect.width || host.clientWidth)
      const height = Math.floor(entries[0]?.contentRect.height || host.clientHeight)
      if (width > 0 && height > 0) chart.applyOptions({ width, height })
    })
    resizeObserver.observe(host)
    return () => {
      resizeObserver.disconnect()
      priceLinesRef.current = []
      chart.remove()
      chartRef.current = null
      candleRef.current = null
      ema20Ref.current = null
      ema50Ref.current = null
      markersRef.current = null
    }
  }, [digits])

  useEffect(() => {
    const chart = chartRef.current
    const candleSeries = candleRef.current
    const ema20Series = ema20Ref.current
    const ema50Series = ema50Ref.current
    if (!chart || !candleSeries || !ema20Series || !ema50Series || !candles.length) return

    const chartData = candles
      .filter((bar) => Number.isFinite(bar.time) && Number.isFinite(bar.open) && Number.isFinite(bar.high) && Number.isFinite(bar.low) && Number.isFinite(bar.close))
      .map((bar) => ({ time: Math.floor(bar.time), open: bar.open, high: bar.high, low: bar.low, close: bar.close }))
    if (!chartData.length) return
    const previousMeta = seriesMetaRef.current
    const timeframeChanged = timeframeRef.current !== timeframe
    const fitRequested = previousMeta && previousMeta.fitContentRevision !== fitContentRevision
    const historyChanged = !previousMeta || timeframeChanged || previousMeta.firstTime !== chartData[0].time || previousMeta.count !== chartData.length
    demoRef.current = !live && !stale
    timeMapRef.current = new Map(chartData.map((bar, index) => [bar.time, index + 1]))

    if (historyChanged) candleSeries.setData(chartData)
    else candleSeries.update(chartData.at(-1))
    const closes = candles.slice(-chartData.length).map((bar) => bar.close)
    const ema20 = ema(closes, 20)
    const ema50 = ema(closes, 50)
    const emaData20 = chartData.map((bar, index) => ({ time: bar.time, value: ema20[index] }))
    const emaData50 = chartData.map((bar, index) => ({ time: bar.time, value: ema50[index] }))
    if (showEma) {
      if (historyChanged || !previousMeta?.showEma) {
        ema20Series.setData(emaData20)
        ema50Series.setData(emaData50)
      } else {
        ema20Series.update(emaData20.at(-1))
        ema50Series.update(emaData50.at(-1))
      }
    } else if (previousMeta?.showEma) {
      ema20Series.setData([])
      ema50Series.setData([])
    }
    markersRef.current?.setMarkers(analysis.direction === 'WAIT' ? [] : [{
      time: chartData.at(-1).time,
      position: analysis.direction === 'BUY' ? 'belowBar' : 'aboveBar',
      color: analysis.direction === 'BUY' ? '#43c39c' : '#e16c76',
      shape: analysis.direction === 'BUY' ? 'arrowUp' : 'arrowDown',
      text: `${analysis.direction} · rules`,
      size: 1,
    }])

    for (const line of priceLinesRef.current) candleSeries.removePriceLine(line)
    priceLinesRef.current = []
    if (showZones) {
      priceLinesRef.current.push(candleSeries.createPriceLine({ price: analysis.resistance, color: 'rgba(225,108,118,.72)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'Potential resistance' }))
      priceLinesRef.current.push(candleSeries.createPriceLine({ price: analysis.support, color: 'rgba(67,195,156,.72)', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: 'Potential support' }))
    }
    if (fitRequested || (historyChanged && (timeframeChanged || !previousMeta))) chart.timeScale().fitContent()
    if (chart.timeScale().getVisibleLogicalRange() === null) chart.timeScale().fitContent()
    timeframeRef.current = timeframe
    seriesMetaRef.current = { firstTime: chartData[0].time, count: chartData.length, showEma, fitContentRevision }
  }, [analysis, candles, timeframe, showEma, showZones, fitContentRevision, live, stale])

  return <div className="tradingview-canvas" ref={hostRef} role="img" aria-label={`${timeframe} XAUUSD candlestick chart powered by TradingView Lightweight Charts`} />
}
