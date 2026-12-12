import { useState } from 'react'
import { Link } from 'react-router'
import { apiFetch } from '../../api/client'
import { useApiData } from '../../api/useApiData'
import { Button, ConfirmDialog, DataState, Panel, Select, showToast, StatusBadge } from '../../components'
import { formatPrice, formatTokens, formatTradeTime } from '../../lib/format'
import table from '../../styles/table.module.css'
import Pagination from './Pagination'

const PAGE_SIZE = 20

const STATUS_FILTERS = [
  { id: 'ALL', label: 'Todos los estados' },
  { id: 'PENDING', label: 'Pendientes' },
  { id: 'PARTIALLY_FILLED', label: 'Parciales' },
  { id: 'FILLED', label: 'Confirmadas' },
  { id: 'CANCELLED', label: 'Canceladas' },
]

const SIDE_LABEL = { BUY: 'Compra', SELL: 'Venta' }

const isOpen = (order) => order.status === 'PENDING' || order.status === 'PARTIALLY_FILLED'

function describe(order, asset, decimals) {
  const quantity = decimals === undefined ? '' : `${formatTokens(order.quantity, decimals)} `
  return `${SIDE_LABEL[order.side]} de ${quantity}${asset?.symbol ?? 'tokens'} a ${formatPrice(order.price)}`
}

function OrderRow({ order, asset, decimals, onCancel }) {
  const filled = BigInt(order.filledQuantity)
  const isPartial = filled > 0n && filled < BigInt(order.quantity)

  return (
    <tr>
      <td>
        <time dateTime={order.createdAt}>{formatTradeTime(order.createdAt)}</time>
      </td>
      <th scope="row" className={table.start}>
        <span className={table.strong}>{asset?.symbol ?? `Activo ${order.assetId}`}</span>
      </th>
      <td className={table.start}>
        <span className={order.side === 'BUY' ? table.buy : table.sell}>{SIDE_LABEL[order.side]}</span>
      </td>
      <td>{formatPrice(order.price)}</td>
      <td>
        {decimals === undefined ? '—' : formatTokens(order.quantity, decimals)}
        {isPartial && decimals !== undefined && (
          <span className={table.sub}>{formatTokens(filled, decimals)} ejecutados</span>
        )}
      </td>
      <td className={table.start}>
        <StatusBadge type="order" status={order.status} size="sm" />
      </td>
      <td>
        {isOpen(order) && (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => onCancel(order)}
            aria-label={`Cancelar la orden: ${describe(order, asset, decimals)}`}
          >
            Cancelar
          </Button>
        )}
      </td>
    </tr>
  )
}

/*
 * Órdenes del usuario, de la más reciente a la más antigua, con filtro por estado. Las abiertas se pueden
 * cancelar: lo que queda sin ejecutar sale del libro y se libera lo reservado
 */
export default function OrdersPanel({ catalog, revision, onChanged }) {
  const [status, setStatus] = useState('ALL')
  const [page, setPage] = useState(0)
  const [cancelling, setCancelling] = useState(null)

  const filter = status === 'ALL' ? '' : `&status=${status}`
  const orders = useApiData(`/api/me/orders?page=${page}&size=${PAGE_SIZE}${filter}`, { refreshMs: 5_000, revision })

  const changeStatus = (next) => {
    setStatus(next)
    setPage(0)
  }

  const cancel = async () => {
    try {
      await apiFetch(`/api/me/orders/${cancelling.id}`, { method: 'DELETE' })
      showToast({ tone: 'success', title: 'Orden cancelada', description: 'Ya tienes disponible lo que reservaba.' })
      onChanged()
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'No se ha podido cancelar la orden',
        description: error.detail ?? 'Puede que ya se haya ejecutado. Inténtalo de nuevo.',
      })
      onChanged()
      throw error
    }
  }

  const cancellingAsset = cancelling && catalog.byId.get(cancelling.assetId)

  return (
    <Panel
      title="Órdenes"
      level={2}
      actions={
        <Select
          label="Estado de las órdenes"
          hideLabel
          variant="pill"
          items={STATUS_FILTERS}
          selectedKey={status}
          onSelectionChange={changeStatus}
        />
      }
    >
      <DataState
        query={orders}
        loadingLabel="Cargando tus órdenes"
        errorText="No se han podido cargar tus órdenes."
        isEmpty={(result) => result.content.length === 0}
        emptyText={
          status === 'ALL' ? (
            <span>
              Todavía no has enviado ninguna orden. <Link to="/mercado">Compra o vende en Explorar</Link>.
            </span>
          ) : (
            'No tienes órdenes con este estado.'
          )
        }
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
                    <th scope="col" className={table.start}>
                      Estado
                    </th>
                    <th scope="col">
                      <span className="visually-hidden">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((order) => (
                    <OrderRow
                      key={order.id}
                      order={order}
                      asset={catalog.byId.get(order.assetId)}
                      decimals={catalog.decimalsFor(order.assetId)}
                      onCancel={setCancelling}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result} onChange={setPage} label="Páginas de órdenes" />
          </>
        )}
      </DataState>

      <ConfirmDialog
        title="¿Cancelar la orden?"
        tone="danger"
        confirmLabel="Cancelar la orden"
        pendingLabel="Cancelando la orden"
        isOpen={cancelling !== null}
        onOpenChange={(open) => !open && setCancelling(null)}
        onConfirm={cancel}
      >
        {cancelling && (
          <p>
            {describe(cancelling, cancellingAsset, catalog.decimalsFor(cancelling.assetId))}. Lo que queda sin ejecutar
            sale del libro y se libera lo que tenías reservado. Lo ya ejecutado no cambia.
          </p>
        )}
      </ConfirmDialog>
    </Panel>
  )
}
