import { useCallback, useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { DataState } from '../../components'
import { formatPrice } from '../../lib/format'
import styles from './AssetDetail.module.css'
import OrderBook from './OrderBook'
import OrderForm from './OrderForm'
import PriceChart from './PriceChart'
import RecentTrades from './RecentTrades'

function AssetHeader({ asset, token }) {
  const stats = [
    { label: 'Mejor compra', value: asset.bestBid },
    { label: 'Mejor venta', value: asset.bestAsk },
    { label: 'Último trade', value: asset.lastTradePrice },
  ]

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <h2 className={styles.symbol}>{asset.symbol}</h2>
        <p className={styles.name}>{asset.name}</p>
        {token?.description && <p className={styles.description}>{token.description}</p>}
      </div>
      <dl className={styles.stats}>
        <div className={styles.reference}>
          <dt>Precio de referencia</dt>
          <dd>{formatPrice(asset.price)}</dd>
        </div>
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>{stat.value == null ? '—' : formatPrice(stat.value)}</dd>
          </div>
        ))}
      </dl>
    </header>
  )
}

/*
 * Detalle de un activo: cabecera con precios, gráfico, libro, últimos trades y formulario de orden.
 * Al enviar una orden sube revision, y todo lo que depende de ella se vuelve a pedir sin esperar al refresco.
 * Las cantidades necesitan los decimales del token, así que el resto espera a que llegue.
 */
export default function AssetDetail({ asset: listed }) {
  const [revision, setRevision] = useState(0)
  const live = useApiData(`/api/assets/${listed.id}`, { refreshMs: 5_000, revision })
  const token = useApiData(`/api/tokens/${listed.tokenId}`)
  const asset = live.data ?? listed
  const refresh = useCallback(() => setRevision((n) => n + 1), [])

  return (
    <div className={styles.detail}>
      <AssetHeader asset={asset} token={token.data} />
      <div className={styles.grid}>
        <DataState
          query={token}
          loadingLabel="Cargando los datos del token"
          errorText="No se han podido cargar los datos del token."
        >
          {({ decimals }) => (
            <>
              <PriceChart assetId={asset.id} symbol={asset.symbol} revision={revision} className={styles.chart} />
              <OrderForm
                asset={asset}
                decimals={decimals}
                revision={revision}
                onPlaced={refresh}
                className={styles.order}
              />
              <OrderBook
                assetId={asset.id}
                decimals={decimals}
                symbol={asset.symbol}
                revision={revision}
                className={styles.book}
              />
              <RecentTrades
                assetId={asset.id}
                decimals={decimals}
                symbol={asset.symbol}
                revision={revision}
                className={styles.trades}
              />
            </>
          )}
        </DataState>
      </div>
    </div>
  )
}
