import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button, DataState, Panel } from '../../components'
import { formatEur } from '../../lib/format'
import DepositDialog from './DepositDialog'
import details from './Details.module.css'

/*
 * Saldo de la cuenta de efectivo. Lo reservado es lo que bloquean las órdenes de compra abiertas, comisión incluida,
 * y lo pendiente es lo cobrado en ventas que todavía no se han confirmado en la blockchain
 */
export default function CashPanel({ cash, onDeposited }) {
  const [isDepositing, setIsDepositing] = useState(false)

  return (
    <Panel
      title="Efectivo"
      level={2}
      actions={
        <Button variant="secondary" size="sm" onPress={() => setIsDepositing(true)}>
          <Plus aria-hidden="true" />
          Ingresar
        </Button>
      }
    >
      <DataState query={cash} loadingLabel="Cargando tu efectivo" errorText="No se ha podido cargar tu efectivo.">
        {(account) => (
          <dl className={details.list}>
            <div className={details.highlight}>
              <dt>Disponible</dt>
              <dd>{formatEur(account.availableCash)}</dd>
            </div>
            <div>
              <dt>Reservado en órdenes de compra</dt>
              <dd>{formatEur(account.reservedCash)}</dd>
            </div>
            {Number(account.pendingCash) > 0 && (
              <div>
                <dt>Pendiente de liquidar</dt>
                <dd>{formatEur(account.pendingCash)}</dd>
              </div>
            )}
          </dl>
        )}
      </DataState>
      <DepositDialog isOpen={isDepositing} onOpenChange={setIsDepositing} onDeposited={onDeposited} />
    </Panel>
  )
}
