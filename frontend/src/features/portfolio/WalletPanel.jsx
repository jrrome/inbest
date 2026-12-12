import { Copy, Wallet } from 'lucide-react'
import { useState } from 'react'
import { apiFetch } from '../../api/client'
import { useApiData } from '../../api/useApiData'
import { Button, DataState, IconButton, Panel, showToast } from '../../components'
import { formatDate } from '../../lib/format'
import details from './Details.module.css'
import styles from './WalletPanel.module.css'

function NoWallet({ onCreated }) {
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState(null)

  const create = async () => {
    setIsCreating(true)
    setError(null)
    try {
      await apiFetch('/api/me/wallet', { method: 'POST' })
      showToast({ tone: 'success', title: 'Wallet creada', description: 'Ya puedes comprar y vender tokens.' })
      onCreated()
    } catch (failure) {
      // 409: ya la tenía, por ejemplo creada desde otra pestaña
      if (failure.status === 409) {
        onCreated()
      } else {
        setError(failure.detail ?? 'No se ha podido crear la wallet. Inténtalo de nuevo.')
      }
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className={styles.empty}>
      <p className={details.note}>
        Todavía no tienes wallet. La necesitas para comprar y vender tokens; para ver el mercado o ingresar dinero, no.
      </p>
      {error && (
        <p className={details.error} role="alert">
          {error}
        </p>
      )}
      <Button variant="secondary" onPress={create} isPending={isCreating} pendingLabel="Creando la wallet">
        <Wallet aria-hidden="true" />
        Crear wallet
      </Button>
    </div>
  )
}

function WalletDetails({ wallet }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(wallet.address)
      showToast({ tone: 'success', title: 'Dirección copiada' })
    } catch {
      showToast({ tone: 'error', title: 'No se ha podido copiar la dirección' })
    }
  }

  return (
    <dl className={details.list}>
      {wallet.name && (
        <div>
          <dt>Nombre</dt>
          <dd>{wallet.name}</dd>
        </div>
      )}
      <div>
        <dt>Dirección</dt>
        <dd className={styles.address}>
          <code>{wallet.address}</code>
          <IconButton label="Copiar dirección" variant="ghost" size="sm" onPress={copy}>
            <Copy />
          </IconButton>
        </dd>
      </div>
      <div>
        <dt>Red</dt>
        <dd>Chain ID {wallet.chainId}</dd>
      </div>
      <div>
        <dt>Creada el</dt>
        <dd>
          <time dateTime={wallet.createdAt}>{formatDate(wallet.createdAt)}</time>
        </dd>
      </div>
    </dl>
  )
}

/* Wallet del usuario en la blockchain, donde están sus tokens. Es opcional: si no la tiene, la API responde 404 */
export default function WalletPanel({ revision, onCreated }) {
  const wallet = useApiData('/api/me/wallet', { revision })

  return (
    <Panel title="Wallet" level={2}>
      {wallet.error?.status === 404 ? (
        <NoWallet onCreated={onCreated} />
      ) : (
        <DataState query={wallet} loadingLabel="Cargando tu wallet" errorText="No se ha podido cargar tu wallet.">
          {(data) => <WalletDetails wallet={data} />}
        </DataState>
      )}
    </Panel>
  )
}
