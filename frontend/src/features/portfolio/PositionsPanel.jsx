import { Link } from 'react-router'
import { useApiData } from '../../api/useApiData'
import { DataState, Panel } from '../../components'
import { formatEur, formatPrice, formatTokens } from '../../lib/format'
import styles from './PositionsPanel.module.css'

/* Los activos son pocos: se piden todos de una vez para sacar el símbolo, el nombre y el precio de cada posición */
const ASSETS_PATH = '/api/assets?size=100'

const totalQuantity = (position) => BigInt(position.availableQuantity) + BigInt(position.reservedQuantity)

/* Las cantidades necesitan los decimales del token, que solo vienen en /api/tokens/{id} */
function PositionRow({ position, asset }) {
  const token = useApiData(asset ? `/api/tokens/${asset.tokenId}` : null)
  const decimals = token.data?.decimals
  const reserved = BigInt(position.reservedQuantity)

  return (
    <tr>
      <th scope="row">
        <span className={styles.symbol}>{asset?.symbol ?? `Activo ${position.assetId}`}</span>
        {asset && <span className={styles.name}>{asset.name}</span>}
      </th>
      <td>
        {decimals === undefined ? (
          '—'
        ) : (
          <>
            <span>{formatTokens(totalQuantity(position), decimals)}</span>
            {reserved > 0n && (
              <span className={styles.note}>{formatTokens(reserved, decimals)} en órdenes de venta</span>
            )}
          </>
        )}
      </td>
      <td>{asset ? formatPrice(asset.price) : '—'}</td>
      <td className={styles.value}>{formatEur(position.value)}</td>
    </tr>
  )
}

/*
 * Tokens que tiene el usuario, de más a menos valor. La cantidad incluye lo reservado en órdenes de venta
 * abiertas, y el valor es esa cantidad al precio de referencia
 */
export default function PositionsPanel({ positions }) {
  const assets = useApiData(ASSETS_PATH, { refreshMs: 15_000 })
  const assetsById = new Map((assets.data?.content ?? []).map((asset) => [asset.id, asset]))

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
          <div className={styles.scroll}>
            <table className={styles.table}>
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
                    <PositionRow key={position.id} position={position} asset={assetsById.get(position.assetId)} />
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </DataState>
    </Panel>
  )
}
