import { useCallback, useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { formatEur } from '../../lib/format'
import AccountPanel from './AccountPanel'
import CashPanel from './CashPanel'
import styles from './PortfolioPage.module.css'
import PositionsPanel from './PositionsPanel'
import WalletPanel from './WalletPanel'

/* El valor de las posiciones cambia con el precio de referencia, y el backend no avisa */
const REFRESH_MS = 15_000

function Summary({ cash, positions }) {
  const cashTotal = cash ? Number(cash.availableCash) + Number(cash.reservedCash) + Number(cash.pendingCash) : null
  const tokensTotal = positions ? positions.reduce((sum, position) => sum + Number(position.value), 0) : null
  const total = cashTotal !== null && tokensTotal !== null ? cashTotal + tokensTotal : null
  const show = (value) => (value === null ? '—' : formatEur(value))

  return (
    <dl className={styles.summary}>
      <div className={styles.total}>
        <dt>Valor total</dt>
        <dd>{show(total)}</dd>
      </div>
      <div>
        <dt>Efectivo</dt>
        <dd>{show(cashTotal)}</dd>
      </div>
      <div>
        <dt>Tokens</dt>
        <dd>{show(tokensTotal)}</dd>
      </div>
    </dl>
  )
}

/*
 * Mi cartera: valor total, posiciones, efectivo, wallet y cuenta. El efectivo y las posiciones se piden aquí
 * porque el resumen también los usa. Tras un ingreso o al crear la wallet sube revision y se vuelve a pedir todo
 */
export default function PortfolioPage() {
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((n) => n + 1), [])
  const cash = useApiData('/api/me/cash', { refreshMs: REFRESH_MS, revision })
  const positions = useApiData('/api/me/positions', { refreshMs: REFRESH_MS, revision })

  return (
    <div className={styles.page}>
      <title>inbest · Mi cartera</title>
      <div className={styles.header}>
        <h1 className={styles.title}>Mi cartera</h1>
        <Summary cash={cash.data} positions={positions.data} />
      </div>

      <div className={styles.layout}>
        <PositionsPanel positions={positions} />
        <div className={styles.side}>
          <CashPanel cash={cash} onDeposited={refresh} />
          <WalletPanel revision={revision} onCreated={refresh} />
          <AccountPanel />
        </div>
      </div>
    </div>
  )
}
