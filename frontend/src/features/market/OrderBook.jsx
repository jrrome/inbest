import { useApiData } from '../../api/useApiData'
import { cx } from '../../lib/cx'
import { formatPrice, formatTokens } from '../../lib/format'
import DataState from './DataState'
import styles from './OrderBook.module.css'
import tableStyles from './MarketTable.module.css'
import Panel from './Panel'

const DEPTH = 10

/*
 * Ancho de la barra de profundidad de cada nivel, relativo al mayor de los dos lados.
 * La precisión de un number basta para una proporción.
 */
function depthOf(level, max) {
  return max > 0 ? `${(Number(level.quantity) / max) * 100}%` : '0%'
}

function Levels({ title, side, levels, max, decimals }) {
  return (
    <tbody>
      <tr className={tableStyles.group}>
        <th scope="rowgroup" colSpan={2}>
          {title}
        </th>
      </tr>
      {levels.length === 0 ? (
        <tr className={tableStyles.empty}>
          <td colSpan={2}>Sin órdenes</td>
        </tr>
      ) : (
        levels.map((level) => (
          <tr key={level.price} className={cx(styles.level, styles[side])} style={{ '--depth': depthOf(level, max) }}>
            <td className={styles.price}>{formatPrice(level.price)}</td>
            <td>{formatTokens(level.quantity, decimals)}</td>
          </tr>
        ))
      )}
    </tbody>
  )
}

/*
 * Libro agrupado por precio. Las ventas van arriba, de la más cara a la más barata, y las compras debajo,
 * de la más cara a la más barata: los dos mejores precios quedan juntos en el centro, separados por el diferencial
 */
function Book({ book, decimals, symbol }) {
  const asks = [...book.asks].reverse()
  const max = Math.max(0, ...[...book.asks, ...book.bids].map((level) => Number(level.quantity)))
  const spread = book.asks.length > 0 && book.bids.length > 0 ? book.asks[0].price - book.bids[0].price : null

  return (
    <table className={tableStyles.table}>
      <thead>
        <tr>
          <th scope="col">Precio</th>
          <th scope="col">Cantidad ({symbol})</th>
        </tr>
      </thead>
      <Levels title="Ventas" side="ask" levels={asks} max={max} decimals={decimals} />
      <Levels title="Compras" side="bid" levels={book.bids} max={max} decimals={decimals} />
      {spread !== null && (
        <tfoot>
          <tr className={styles.spread}>
            <th scope="row">Diferencial</th>
            <td>{formatPrice(spread)}</td>
          </tr>
        </tfoot>
      )}
    </table>
  )
}

export default function OrderBook({ assetId, decimals, symbol, revision, className }) {
  const book = useApiData(`/api/assets/${assetId}/book?depth=${DEPTH}`, { refreshMs: 3_000, revision })

  return (
    <Panel title="Libro de órdenes" className={className}>
      <DataState
        query={book}
        loadingLabel="Cargando el libro de órdenes"
        errorText="No se ha podido cargar el libro de órdenes."
      >
        {(data) => <Book book={data} decimals={decimals} symbol={symbol} />}
      </DataState>
    </Panel>
  )
}
