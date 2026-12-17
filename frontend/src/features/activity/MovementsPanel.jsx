import { useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { DataState, Panel } from '../../components'
import { formatDateTime, formatEur } from '../../lib/format'
import table from '../../styles/table.module.css'
import styles from './MovementsPanel.module.css'
import Pagination from './Pagination'

const PAGE_SIZE = 20

/* El importe siempre llega en positivo: el tipo dice si entra o sale de la cuenta */
const TYPES = {
  DEPOSIT: { label: 'Ingreso', sign: 1 },
  WITHDRAWAL: { label: 'Retirada', sign: -1 },
  BUY: { label: 'Compra', sign: -1 },
  SELL: { label: 'Venta', sign: 1 },
  FEE: { label: 'Comisión', sign: -1 },
  FEE_INCOME: { label: 'Comisión cobrada', sign: 1 },
  REFUND: { label: 'Devolución por trade fallido', sign: 1 },
  REVERSAL: { label: 'Anulación por trade fallido', sign: -1 },
}

const signed = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', signDisplay: 'always' })

function MovementRow({ movement }) {
  const type = TYPES[movement.type] ?? { label: movement.type, sign: 1 }

  return (
    <tr>
      <td>
        <time dateTime={movement.createdAt}>{formatDateTime(movement.createdAt)}</time>
      </td>
      <th scope="row" className={table.start}>
        {type.label}
        {movement.tradeId && <span className={table.sub}>Trade {movement.tradeId}</span>}
      </th>
      <td className={type.sign > 0 ? styles.in : styles.out}>{signed.format(type.sign * Number(movement.amount))}</td>
    </tr>
  )
}

/* Movimientos de la cuenta de efectivo: ingresos, compras, ventas y comisiones, del más reciente al más antiguo */
export default function MovementsPanel({ revision }) {
  const [page, setPage] = useState(0)
  const movements = useApiData(`/api/me/cash/transactions?page=${page}&size=${PAGE_SIZE}`, {
    refreshMs: 5_000,
    revision,
  })
  const cash = useApiData('/api/me/cash', { refreshMs: 5_000, revision })

  return (
    <Panel
      title="Movimientos del efectivo"
      level={2}
      actions={
        cash.data && (
          <p className={styles.balance}>
            Disponible: <span className={table.strong}>{formatEur(cash.data.availableCash)}</span>
          </p>
        )
      }
    >
      <DataState
        query={movements}
        loadingLabel="Cargando tus movimientos"
        errorText="No se han podido cargar tus movimientos."
        isEmpty={(result) => result.content.length === 0}
        emptyText="Todavía no hay movimientos. Puedes ingresar dinero desde Mi cartera."
      >
        {(result) => (
          <>
            <div className={table.scroll}>
              <table className={table.table}>
                <thead>
                  <tr>
                    <th scope="col">Fecha</th>
                    <th scope="col" className={table.start}>
                      Concepto
                    </th>
                    <th scope="col">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((movement) => (
                    <MovementRow key={movement.id} movement={movement} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result} onChange={setPage} label="Páginas de movimientos" />
          </>
        )}
      </DataState>
    </Panel>
  )
}
