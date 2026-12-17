import { Link } from 'react-router'
import { useAssetCatalog } from '../../api/useAssetCatalog'
import { DataState, Panel } from '../../components'
import { formatEur, formatPrice, formatTokens } from '../../lib/format'
import table from '../../styles/table.module.css'

const totalQuantity = (position) =>
  BigInt(position.availableQuantity) + BigInt(position.reservedQuantity) + BigInt(position.pendingQuantity)

function PositionRow({ position, asset, decimals }) {
  const reserved = BigInt(position.reservedQuantity)
  const pending = BigInt(position.pendingQuantity)

  return (
    <tr>
      <th scope="row">
        <span className={table.strong}>{asset?.symbol ?? `Activo ${position.assetId}`}</span>
        {asset && <span className={table.sub}>{asset.name}</span>}
      </th>
      <td>
        {decimals === undefined ? (
          '—'
        ) : (
          <>
            {formatTokens(totalQuantity(position), decimals)}
            {reserved > 0n && <span className={table.sub}>{formatTokens(reserved, decimals)} en órdenes de venta</span>}
            {pending > 0n && <span className={table.sub}>{formatTokens(pending, decimals)} pendientes de liquidar</span>}
          </>
        )}
      </td>
      <td>{asset ? formatPrice(asset.price) : '—'}</td>
      <td className={table.strong}>{formatEur(position.value)}</td>
    </tr>
  )
}

/*
 * Tokens que tiene el usuario, de más a menos valor. La cantidad incluye lo reservado en órdenes de venta
 * abiertas y lo comprado que aún no se ha confirmado en la blockchain, y el valor es esa cantidad al precio de referencia
 */
export default function PositionsPanel({ positions }) {
  const catalog = useAssetCatalog({ refreshMs: 15_000 })

  return (
    <Panel title="Posiciones" level={2}>
      <DataState
        query={positions}
        loadingLabel="Cargando tus posiciones"
        errorText="No se han podido cargar tus posiciones."
        isEmpty={(list) => list.every((position) => totalQuantity(position) === 0n)}
        emptyText={
          <span>
            Todavía no tienes tokens. <Link to="/mercado">Compra tu primer activo en Explorar</Link>.
          </span>
        }
      >
        {(list) => (
          <div className={table.scroll}>
            <table className={table.table}>
              <thead>
                <tr>
                  <th scope="col">Activo</th>
                  <th scope="col">Cantidad</th>
                  <th scope="col">Precio</th>
                  <th scope="col">Valor</th>
                </tr>
              </thead>
              <tbody>
                {list
                  .filter((position) => totalQuantity(position) > 0n)
                  .sort((a, b) => Number(b.value) - Number(a.value))
                  .map((position) => (
                    <PositionRow
                      key={position.id}
                      position={position}
                      asset={catalog.byId.get(position.assetId)}
                      decimals={catalog.decimalsFor(position.assetId)}
                    />
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
    </Panel>
  )
}
