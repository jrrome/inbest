import { Copy } from 'lucide-react'
import { useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { DataState, IconButton, Panel, showToast, StatusBadge } from '../../components'
import { formatEur, formatPrice, formatTokens, formatTradeTime } from '../../lib/format'
import { fromBaseUnits } from '../../lib/units'
import table from '../../styles/table.module.css'
import Pagination from './Pagination'
import styles from './TradesPanel.module.css'

const PAGE_SIZE = 20

const SIDE_LABEL = { BUY: 'Compra', SELL: 'Venta' }

/* 0x1234…abcd: el hash entero no cabe en la tabla, y se copia con el botón */
const shortHash = (hash) => `${hash.slice(0, 6)}…${hash.slice(-4)}`

function TxHash({ hash }) {
  if (!hash) return '—'

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(hash)
      showToast({ tone: 'success', title: 'Hash de la transacción copiado' })
    } catch {
      showToast({ tone: 'error', title: 'No se ha podido copiar el hash' })
    }
  }

  return (
    <span className={styles.hash}>
      <code title={hash}>{shortHash(hash)}</code>
      <IconButton label="Copiar el hash de la transacción" variant="ghost" size="sm" onPress={copy}>
        <Copy />
      </IconButton>
    </span>
  )
}

function TradeRow({ trade, asset, decimals }) {
  const amount = decimals === undefined ? null : Number(fromBaseUnits(trade.quantity, decimals)) * Number(trade.price)

  return (
    <tr>
      <td>
        <time dateTime={trade.executedAt}>{formatTradeTime(trade.executedAt)}</time>
      </td>
      <th scope="row" className={table.start}>
        <span className={table.strong}>{asset?.symbol ?? `Activo ${trade.assetId}`}</span>
      </th>
      <td className={table.start}>
        <span className={trade.side === 'BUY' ? table.buy : table.sell}>{SIDE_LABEL[trade.side]}</span>
      </td>
      <td>{formatPrice(trade.price)}</td>
      <td>{decimals === undefined ? '—' : formatTokens(trade.quantity, decimals)}</td>
      <td className={table.strong}>{amount === null ? '—' : formatEur(amount)}</td>
      <td className={table.start}>
        <StatusBadge type="settlement" status={trade.settlementStatus} size="sm" />
      </td>
      <td className={table.start}>
        <TxHash hash={trade.txHash} />
      </td>
    </tr>
  )
}

/*
 * Trades en los que el usuario compró o vendió. Cada trade se liquida después en la blockchain, en orden:
 * Pendiente hasta que se envía la transacción, Enviada hasta que se confirma, y Confirmada o Fallida
 */
export default function TradesPanel({ catalog, revision }) {
  const [page, setPage] = useState(0)
  const trades = useApiData(`/api/me/trades?page=${page}&size=${PAGE_SIZE}`, { refreshMs: 3_000, revision })

  return (
    <Panel title="Trades" level={2}>
      <DataState
        query={trades}
        loadingLabel="Cargando tus trades"
        errorText="No se han podido cargar tus trades."
        isEmpty={(result) => result.content.length === 0}
        emptyText="Todavía no tienes trades. Aparecen cuando una de tus órdenes se ejecuta."
      >
        {(result) => (
          <>
            <div className={table.scroll}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col" className={table.start}>
                      Activo
                    </th>
                    <th scope="col" className={table.start}>
                      Tipo
                    </th>
                    <th scope="col">Precio</th>
                    <th scope="col">Cantidad</th>
                    <th scope="col">Importe</th>
                    <th scope="col" className={table.start}>
                      Liquidación
                    </th>
                    <th scope="col" className={table.start}>
                      Transacción
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((trade) => (
                    <TradeRow
                      key={trade.id}
                      trade={trade}
                      asset={catalog.byId.get(trade.assetId)}
                      decimals={catalog.decimalsFor(trade.assetId)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result} onChange={setPage} label="Páginas de trades" />
          </>
        )}
      </DataState>
    </Panel>
  )
}
