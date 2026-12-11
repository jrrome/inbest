import { useApiData } from '../../api/useApiData'
import { formatPrice, formatTokens, formatTradeTime } from '../../lib/format'
import DataState from './DataState'
import tableStyles from './MarketTable.module.css'
import Panel from './Panel'

const SIZE = 15

/* Últimos trades del activo, del más reciente al más antiguo, sin decir quién compra ni quién vende */
export default function RecentTrades({ assetId, decimals, symbol, revision, className }) {
  const trades = useApiData(`/api/assets/${assetId}/trades?size=${SIZE}`, { refreshMs: 3_000, revision })

  return (
    <Panel title="Últimos trades" className={className}>
      <DataState
        query={trades}
        loadingLabel="Cargando los últimos trades"
        errorText="No se han podido cargar los últimos trades."
        isEmpty={(page) => page.content.length === 0}
        emptyText="Todavía no hay trades de este activo."
      >
        {(page) => (
          <table className={tableStyles.table}>
            <thead>
              <tr>
                <th scope="col">Hora</th>
                <th scope="col">Precio</th>
                <th scope="col">Cantidad ({symbol})</th>
              </tr>
            </thead>
            <tbody>
              {page.content.map((trade) => (
                <tr key={trade.id}>
                  <td>
                    <time dateTime={trade.executedAt}>{formatTradeTime(trade.executedAt)}</time>
                  </td>
                  <td>{formatPrice(trade.price)}</td>
                  <td>{formatTokens(trade.quantity, decimals)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataState>
    </Panel>
  )
}
