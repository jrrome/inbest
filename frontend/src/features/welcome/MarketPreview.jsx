import { useMemo } from 'react'
import { useApiData } from '../../api/useApiData'
import { DataState } from '../../components'
import { cx } from '../../lib/cx'
import { formatPrice } from '../../lib/format'
import styles from './MarketPreview.module.css'

const ASSETS_PATH = '/api/assets?size=100'
const SPARK_WIDTH = 88
const SPARK_HEIGHT = 28

const percent = new Intl.NumberFormat('es-ES', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

/*
 * Variación y línea de las últimas 24 horas a partir de las velas horarias. Solo hay velas en las horas con
 * trades, así que la variación va de la apertura de la primera al cierre de la última
 */
function summarize(candles) {
  if (!candles?.length) return null
  const open = candles[0].open
  const closes = [open, ...candles.map((candle) => candle.close)]
  const high = Math.max(...closes)
  const low = Math.min(...closes)
  const range = high - low || 1
  const x = (i) => (i * SPARK_WIDTH) / (closes.length - 1)
  // Deja 2 px arriba y abajo para que el trazo no se corte
  const y = (price) => SPARK_HEIGHT - 2 - ((price - low) / range) * (SPARK_HEIGHT - 4)
  const line = closes.map((price, i) => `${x(i).toFixed(1)},${y(price).toFixed(1)}`).join(' ')
  return { change: open ? (closes.at(-1) - open) / open : 0, line }
}

function AssetRow({ asset }) {
  const prices = useApiData(`/api/assets/${asset.id}/prices?interval=HOUR&limit=24`, { refreshMs: 60_000 })
  const day = useMemo(() => summarize(prices.data), [prices.data])
  const trend = day && (day.change > 0 ? styles.up : day.change < 0 ? styles.down : styles.flat)

  return (
    <li className={styles.row}>
      <span className={styles.asset}>
        <span className={styles.symbol}>{asset.symbol}</span>
        <span className={styles.name}>{asset.name}</span>
      </span>
      {day && (
        <svg
          className={cx(styles.spark, trend)}
          viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
          width={SPARK_WIDTH}
          height={SPARK_HEIGHT}
          aria-hidden="true"
        >
          <polyline points={day.line} />
        </svg>
      )}
      <span className={styles.quote}>
        <span className={styles.price}>{formatPrice(asset.price)}</span>
        <span className={cx(styles.change, trend)}>
          {day ? `${percent.format(day.change)} en 24 h` : 'Sin operaciones en 24 h'}
        </span>
      </span>
    </li>
  )
}

/* Mercado en directo para quien todavía no ha entrado: los GET del mercado no piden token */
export default function MarketPreview() {
  const assets = useApiData(ASSETS_PATH, { refreshMs: 15_000 })
  const sorted = useMemo(
    () => [...(assets.data?.content ?? [])].sort((a, b) => a.symbol.localeCompare(b.symbol)),
    [assets.data],
  )

  return (
    <section aria-labelledby="mercado-titulo" className={styles.card}>
      <div className={styles.header}>
        <h2 id="mercado-titulo" className={styles.title}>
          El mercado, ahora
        </h2>
        <span className={styles.live}>En directo</span>
      </div>
      <DataState
        query={assets}
        loadingLabel="Cargando el mercado"
        errorText="No se ha podido cargar el mercado."
        isEmpty={(page) => page.content.length === 0}
        emptyText="Todavía no hay activos en el mercado."
      >
        {() => (
          <ul className={styles.list}>
            {sorted.map((asset) => (
              <AssetRow key={asset.id} asset={asset} />
            ))}
          </ul>
        )}
      </DataState>
    </section>
  )
}
