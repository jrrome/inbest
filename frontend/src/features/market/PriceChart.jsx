import { useId, useMemo, useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { SegmentedControl } from '../../components'
import { formatDateTime, formatPrice } from '../../lib/format'
import DataState from './DataState'
import Panel from './Panel'
import styles from './PriceChart.module.css'

const INTERVAL_MS = {
  MINUTE: 60_000,
  HOUR: 3_600_000,
  DAY: 86_400_000,
}

/* Cada periodo del Figma es un intervalo de vela y cuántas velas se miran hacia atrás (máximo 500) */
const RANGES = [
  { id: '1H', label: '1H', interval: 'MINUTE', limit: 60, name: 'la última hora' },
  { id: '1D', label: '1D', interval: 'HOUR', limit: 24, name: 'el último día' },
  { id: '1S', label: '1S', interval: 'HOUR', limit: 168, name: 'la última semana' },
  { id: '1M', label: '1M', interval: 'DAY', limit: 30, name: 'el último mes' },
  { id: '1A', label: '1A', interval: 'DAY', limit: 365, name: 'el último año' },
]

const WIDTH = 600
const HEIGHT = 200

/*
 * Línea del precio a partir de las velas, que solo existen en los intervalos con trades. Empieza en la apertura
 * de la primera vela, pasa por el cierre de cada una y sigue plana hasta ahora, porque el precio no cambia
 * hasta el siguiente trade. El eje X es el tiempo, así que los huecos sin trades se ven como tramos rectos.
 * Si el primer trade es posterior al inicio del periodo, el eje empieza en él: antes no hay precio que pintar
 */
function buildChart(candles, range) {
  const to = Date.now()
  const duration = INTERVAL_MS[range.interval]

  const points = [{ time: Date.parse(candles[0].start), price: candles[0].open }]
  candles.forEach((candle) => {
    points.push({ time: Math.min(Date.parse(candle.start) + duration, to), price: candle.close })
  })
  points.push({ time: to, price: candles.at(-1).close })
  const from = Math.max(to - range.limit * duration, points[0].time)
  const span = Math.max(to - from, 1)

  const high = Math.max(...candles.map((candle) => candle.high))
  const low = Math.min(...candles.map((candle) => candle.low))
  const padding = (high - low) * 0.1 || high * 0.01 || 1
  const top = high + padding
  const bottom = Math.max(low - padding, 0)

  const x = (time) => (Math.min(Math.max(time - from, 0), span) / span) * WIDTH
  const y = (price) => HEIGHT - ((price - bottom) / (top - bottom)) * HEIGHT
  const line = points.map((point, i) => `${i === 0 ? 'M' : 'L'}${x(point.time).toFixed(1)},${y(point.price).toFixed(1)}`)

  return {
    from,
    high,
    low,
    open: candles[0].open,
    close: candles.at(-1).close,
    line: line.join(' '),
    area: `${line.join(' ')} L${x(to).toFixed(1)},${HEIGHT} L${x(points[0].time).toFixed(1)},${HEIGHT} Z`,
  }
}

function Chart({ candles, range, symbol }) {
  const gradientId = `price-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const chart = useMemo(() => buildChart(candles, range), [candles, range])
  const summary =
    `Precio de ${symbol} en ${range.name}: empieza en ${formatPrice(chart.open)} y va por ${formatPrice(chart.close)}, ` +
    `con un máximo de ${formatPrice(chart.high)} y un mínimo de ${formatPrice(chart.low)}.`

  return (
    <figure className={styles.figure}>
      <div className={styles.plot}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={summary}
          className={styles.svg}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className={styles.stopTop} />
              <stop offset="1" className={styles.stopBottom} />
            </linearGradient>
          </defs>
          <path d={chart.area} fill={`url(#${gradientId})`} />
          <path d={chart.line} className={styles.line} />
        </svg>
        <div className={styles.yAxis} aria-hidden="true">
          <span>{formatPrice(chart.high)}</span>
          <span>{formatPrice(chart.low)}</span>
        </div>
      </div>
      <figcaption className={styles.xAxis} aria-hidden="true">
        <span>{formatDateTime(chart.from)}</span>
        <span>Ahora</span>
      </figcaption>
    </figure>
  )
}

export default function PriceChart({ assetId, symbol, revision, className }) {
  const [rangeId, setRangeId] = useState('1D')
  const range = RANGES.find((item) => item.id === rangeId)
  const prices = useApiData(`/api/assets/${assetId}/prices?interval=${range.interval}&limit=${range.limit}`, {
    refreshMs: 15_000,
    revision,
  })

  return (
    <Panel
      title="Precio"
      className={className}
      actions={
        <SegmentedControl label="Periodo del gráfico" items={RANGES} value={rangeId} onChange={setRangeId} size="sm" />
      }
    >
      <DataState
        query={prices}
        loadingLabel="Cargando el histórico de precios"
        errorText="No se ha podido cargar el histórico de precios."
        isEmpty={(candles) => candles.length === 0}
        emptyText={`No ha habido trades en ${range.name}.`}
      >
        {(candles) => <Chart candles={candles} range={range} symbol={symbol} />}
      </DataState>
    </Panel>
  )
}
