import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { Form } from 'react-aria-components'
import { Link } from 'react-router'
import { apiFetch } from '../../api/client'
import { useApiData } from '../../api/useApiData'
import { Button, Panel, SegmentedControl, showToast, TextField } from '../../components'
import { formatEur, formatPrice, formatTokens } from '../../lib/format'
import { decimalPlaces, normalizeDecimal, toBaseUnits } from '../../lib/units'
import styles from './OrderForm.module.css'

const SIDES = [
  { id: 'BUY', label: 'Comprar' },
  { id: 'SELL', label: 'Vender' },
]

/* Motivos de los 409 al crear una orden (docs/API.md) */
const REJECTIONS = {
  WALLET_REQUIRED: 'Necesitas una wallet para comprar o vender tokens.',
  INSUFFICIENT_CASH: 'No tienes suficiente efectivo disponible: la compra reserva el importe más la comisión.',
  INSUFFICIENT_TOKENS: 'No tienes tantos tokens disponibles para vender.',
  SELF_TRADE: 'La orden cruzaría con otra orden tuya que sigue abierta. Cancélala o cambia el precio.',
}

const PLACED = {
  FILLED: { title: 'Orden ejecutada', note: 'La liquidación on-chain se hace en unos segundos.' },
  PARTIALLY_FILLED: { title: 'Orden ejecutada en parte', note: 'El resto queda en el libro a tu precio.' },
  PENDING: { title: 'Orden en el libro', note: 'Se ejecutará cuando alguien acepte tu precio.' },
}

/* Precio tal y como se escribe en el campo: coma decimal, sin separador de miles y con los 8 decimales que admite */
const priceInput = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
  useGrouping: false,
})

/* Precio que propone el formulario: el mejor del lado contrario o, si no hay, el de referencia */
function suggestedPrice(asset, side) {
  const price = (side === 'BUY' ? asset.bestAsk : asset.bestBid) ?? asset.price
  return price == null ? '' : priceInput.format(price)
}

/* Órdenes abiertas del usuario en este activo, para avisar antes de que el backend rechace una por SELF_TRADE */
function useOwnOpenOrders(assetId, revision) {
  const pending = useApiData('/api/me/orders?status=PENDING&size=100', { refreshMs: 5_000, revision })
  const partial = useApiData('/api/me/orders?status=PARTIALLY_FILLED&size=100', { refreshMs: 5_000, revision })
  return [...(pending.data?.content ?? []), ...(partial.data?.content ?? [])].filter(
    (order) => order.assetId === assetId,
  )
}

/*
 * Qué pasará con la orden al enviarla. Primero, la misma comprobación que el backend: una compra no puede
 * llegar al precio de una venta propia abierta, ni una venta al de una compra propia. Si no, una compra se
 * ejecuta si llega a la mejor venta y una venta si llega a la mejor compra; si no llega, queda en el libro
 */
function predictOutcome(asset, side, price, ownOrders) {
  if (price === null) return null
  const isBuy = side === 'BUY'

  const ownCrossing = ownOrders
    .filter((order) => order.side !== side && (isBuy ? order.price <= Number(price) : order.price >= Number(price)))
    .sort((a, b) => (isBuy ? a.price - b.price : b.price - a.price))[0]
  if (ownCrossing) {
    return {
      blocked: true,
      text: `Cruzaría con tu orden de ${isBuy ? 'venta' : 'compra'} a ${formatPrice(ownCrossing.price)}, que sigue abierta. ${
        isBuy ? 'Baja' : 'Sube'
      } el precio o cancélala en Actividad.`,
    }
  }

  const best = isBuy ? asset.bestAsk : asset.bestBid
  const bestLabel = isBuy ? 'la mejor venta' : 'la mejor compra'

  if (best == null) {
    return {
      executes: false,
      text: `Ahora nadie ${isBuy ? 'vende' : 'compra'}: tu orden quedará en el libro.`,
    }
  }
  const crosses = isBuy ? Number(price) >= best : Number(price) <= best
  if (crosses) {
    return { executes: true, text: `Se ejecuta ahora, al menos en parte: ${bestLabel} está a ${formatPrice(best)}.` }
  }
  return {
    executes: false,
    best,
    text: `${isBuy ? 'Por debajo' : 'Por encima'} de ${bestLabel} (${formatPrice(best)}): quedará en el libro hasta que alguien ${
      isBuy ? 'venda' : 'compre'
    } a tu precio.`,
  }
}

function validatePrice(text) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe un precio en euros, por ejemplo 10,50.'
  if (Number(value) <= 0) return 'El precio tiene que ser mayor que cero.'
  if (decimalPlaces(value) > 8) return 'El precio admite como mucho 8 decimales.'
  if (value.split('.')[0].replace(/^0+/, '').length > 12) return 'El precio es demasiado alto.'
  return null
}

function validateQuantity(text, decimals) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe una cantidad, por ejemplo 1,5.'
  if (decimalPlaces(value) > decimals) return `La cantidad admite como mucho ${decimals} decimales.`
  if (toBaseUnits(value, decimals) <= 0n) return 'La cantidad tiene que ser mayor que cero.'
  return null
}

function Available({ side, assetId, symbol, decimals, revision }) {
  const cash = useApiData(side === 'BUY' ? '/api/me/cash' : null, { revision })
  const positions = useApiData(side === 'SELL' ? '/api/me/positions' : null, { revision })

  let text = null
  if (side === 'BUY' && cash.data) {
    text = formatEur(cash.data.availableCash)
  } else if (side === 'SELL' && positions.data) {
    const position = positions.data.find((item) => item.assetId === assetId)
    text = `${formatTokens(position?.availableQuantity ?? '0', decimals)} ${symbol}`
  }

  return (
    <p className={styles.available}>
      Disponible: <span className={styles.availableValue}>{text ?? '—'}</span>
    </p>
  )
}

/*
 * Orden límite: se ejecuta a este precio o a uno mejor, y lo que no se ejecuta queda en el libro.
 * El precio va en euros por token entero y la cantidad en tokens; aquí se pasa a unidades mínimas.
 */
export default function OrderForm({ asset, decimals, revision, onPlaced, className }) {
  const [side, setSide] = useState('BUY')
  // null mientras el usuario no escribe su precio: entonces el campo sigue al mercado en cada refresco
  const [customPrice, setCustomPrice] = useState(null)
  const price = customPrice ?? suggestedPrice(asset, side)
  const [quantity, setQuantity] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rejection, setRejection] = useState(null)
  const [isCreatingWallet, setIsCreatingWallet] = useState(false)

  const changeSide = (next) => {
    setSide(next)
    setCustomPrice(null)
    setRejection(null)
  }

  const normalizedPrice = normalizeDecimal(price)
  const normalizedQuantity = normalizeDecimal(quantity)
  const amount =
    normalizedPrice && normalizedQuantity ? Number(normalizedPrice) * Number(normalizedQuantity) : null
  const ownOrders = useOwnOpenOrders(asset.id, revision)
  const outcome = predictOutcome(asset, side, validatePrice(price) ? null : normalizedPrice, ownOrders)

  const submit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setRejection(null)
    try {
      const order = await apiFetch('/api/me/orders', {
        method: 'POST',
        body: {
          assetId: asset.id,
          side,
          quantity: toBaseUnits(normalizedQuantity, decimals).toString(),
          price: Number(normalizedPrice),
        },
      })
      const placed = PLACED[order.status] ?? PLACED.PENDING
      showToast({
        tone: 'success',
        title: placed.title,
        description: `${side === 'BUY' ? 'Compra' : 'Venta'} de ${formatTokens(order.quantity, decimals)} ${
          asset.symbol
        } a ${formatPrice(order.price)}. ${placed.note}`,
      })
      setQuantity('')
      setCustomPrice(null)
      onPlaced()
    } catch (error) {
      setRejection({
        code: error.code,
        message: REJECTIONS[error.code] ?? error.detail ?? 'No se ha podido enviar la orden. Inténtalo de nuevo.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const createWallet = async () => {
    setIsCreatingWallet(true)
    try {
      await apiFetch('/api/me/wallet', { method: 'POST' })
      setRejection(null)
      showToast({ tone: 'success', title: 'Wallet creada', description: 'Ya puedes enviar la orden.' })
    } catch (error) {
      setRejection({ message: error.detail ?? 'No se ha podido crear la wallet. Inténtalo de nuevo.' })
    } finally {
      setIsCreatingWallet(false)
    }
  }

  const action = side === 'BUY' ? 'Comprar' : 'Vender'

  return (
    <Panel title="Nueva orden" className={className}>
      <Form onSubmit={submit} className={styles.form}>
        <SegmentedControl label="Tipo de orden" items={SIDES} value={side} onChange={changeSide} />

        <TextField
          name="price"
          label="Precio por token"
          inputMode="decimal"
          autoComplete="off"
          value={price}
          onChange={setCustomPrice}
          validate={validatePrice}
          endAdornment={<span className={styles.unit}>€</span>}
        />
        <TextField
          name="quantity"
          label="Cantidad"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={quantity}
          onChange={setQuantity}
          validate={(text) => validateQuantity(text, decimals)}
          endAdornment={<span className={styles.unit}>{asset.symbol}</span>}
        />

        <dl className={styles.summary}>
          <div>
            <dt>Importe</dt>
            <dd>{amount === null ? '—' : formatEur(amount)}</dd>
          </div>
        </dl>
        <Available side={side} assetId={asset.id} symbol={asset.symbol} decimals={decimals} revision={revision} />

        {outcome && (
          <div className={outcome.blocked ? styles.blocked : outcome.executes ? styles.executes : styles.rests}>
            <p>{outcome.text}</p>
            {outcome.blocked && <Link to="/actividad?vista=ordenes">Ver mis órdenes</Link>}
            {customPrice !== null && outcome.best != null && (
              <Button variant="secondary" size="sm" onPress={() => setCustomPrice(null)}>
                Usar {formatPrice(outcome.best)}
              </Button>
            )}
          </div>
        )}

        {rejection && (
          <div className={styles.rejection} role="alert">
            <p>{rejection.message}</p>
            {rejection.code === 'WALLET_REQUIRED' && (
              <Button
                variant="secondary"
                size="sm"
                onPress={createWallet}
                isPending={isCreatingWallet}
                pendingLabel="Creando la wallet"
              >
                <Wallet aria-hidden="true" />
                Crear wallet
              </Button>
            )}
          </div>
        )}

        <Button type="submit" size="lg" fullWidth isPending={isSubmitting} pendingLabel="Enviando la orden">
          {action} {asset.symbol}
        </Button>
        <p className={styles.note}>
          Es una orden límite: se ejecuta a tu precio o a uno mejor. Cada orden paga una comisión fija que cubre el gas
          de la liquidación on-chain.
        </p>
      </Form>
    </Panel>
  )
}
