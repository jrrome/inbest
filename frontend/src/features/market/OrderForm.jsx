import { Wallet } from 'lucide-react'
import { useState } from 'react'
import { Form } from 'react-aria-components'
import { apiFetch } from '../../api/client'
import { useApiData } from '../../api/useApiData'
import { Button, SegmentedControl, showToast, TextField } from '../../components'
import { formatEur, formatPrice, formatTokens } from '../../lib/format'
import { decimalPlaces, normalizeDecimal, toBaseUnits } from '../../lib/units'
import styles from './OrderForm.module.css'
import Panel from './Panel'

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

/* Precio que se propone al abrir el formulario o cambiar de lado: el mejor del lado contrario o, si no hay, el de referencia */
function suggestedPrice(asset, side) {
  const price = (side === 'BUY' ? asset.bestAsk : asset.bestBid) ?? asset.price
  return price == null ? '' : priceInput.format(price)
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
  const [price, setPrice] = useState(() => suggestedPrice(asset, 'BUY'))
  const [quantity, setQuantity] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [rejection, setRejection] = useState(null)
  const [isCreatingWallet, setIsCreatingWallet] = useState(false)

  const changeSide = (next) => {
    setSide(next)
    setPrice(suggestedPrice(asset, next))
    setRejection(null)
  }

  const normalizedPrice = normalizeDecimal(price)
  const normalizedQuantity = normalizeDecimal(quantity)
  const amount =
    normalizedPrice && normalizedQuantity ? Number(normalizedPrice) * Number(normalizedQuantity) : null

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
          onChange={setPrice}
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
