import { useState } from 'react'
import { Form } from 'react-aria-components'
import { apiFetch } from '../../api/client'
import { Button, Dialog, DialogFooter, showToast, TextField } from '../../components'
import { formatPrice } from '../../lib/format'
import { decimalPlaces, normalizeDecimal } from '../../lib/units'
import styles from './CreateAssetDialog.module.css'

/* Límites de CreateAssetRequest en el backend */
const TOKEN_DECIMALS = 18
const PRICE_DECIMALS = 8
const PRICE_DIGITS = 12

const integerDigits = (value) => value.split('.')[0].replace(/^0+/, '').length

function validateText(text, max, what) {
  if (!text.trim()) return `Escribe ${what}.`
  if (text.trim().length > max) return `Como mucho ${max} caracteres.`
  return null
}

function validateTokens(text) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe una cantidad de tokens, por ejemplo 100000.'
  if (Number(value) <= 0) return 'Tiene que ser mayor que cero.'
  if (decimalPlaces(value) > TOKEN_DECIMALS) return `Admite como mucho ${TOKEN_DECIMALS} decimales.`
  return null
}

function validatePrice(text) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe un precio en euros, por ejemplo 10,00.'
  if (Number(value) <= 0) return 'El precio tiene que ser mayor que cero.'
  if (decimalPlaces(value) > PRICE_DECIMALS) return `El precio admite como mucho ${PRICE_DECIMALS} decimales.`
  if (integerDigits(value) > PRICE_DIGITS) return 'El precio es demasiado alto.'
  return null
}

/* Porcentaje con 2 decimales como mucho, que en el backend es una fracción con 4 */
function validatePercent(text, { allowZero, max }) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe un porcentaje, por ejemplo 2 o 0,5.'
  if (allowZero ? Number(value) < 0 : Number(value) <= 0) {
    return allowZero ? 'No puede ser negativo.' : 'Tiene que ser mayor que cero.'
  }
  if (Number(value) >= max) return `Tiene que ser menor que ${max} %.`
  if (decimalPlaces(value) > 2) return 'Admite como mucho 2 decimales.'
  return null
}

/* '2.5' % -> '0.025', sin pasar por un number para no arrastrar errores de coma flotante */
function percentToFraction(normalized) {
  const [whole, fraction = ''] = normalized.split('.')
  const digits = (whole + fraction.padEnd(2, '0')).replace(/^0+/, '').padStart(5, '0')
  return `${digits.slice(0, -4)}.${digits.slice(-4)}`
}

/* Precios a los que la plataforma pondrá sus primeras órdenes: ±spread/2 del precio de emisión */
function FirstQuotes({ price, spread }) {
  const normalizedPrice = normalizeDecimal(price)
  const normalizedSpread = normalizeDecimal(spread)
  if (validatePrice(price) || validatePercent(spread, { max: 100 })) return null

  const half = Number(normalizedSpread) / 200
  const bid = Number(normalizedPrice) * (1 - half)
  const ask = Number(normalizedPrice) * (1 + half)

  return (
    <p className={styles.quotes}>
      La plataforma comprará a <strong>{formatPrice(bid)}</strong> y venderá a <strong>{formatPrice(ask)}</strong>.
    </p>
  )
}

/* El formulario solo existe mientras el diálogo está abierto, así que cada vez empieza vacío */
function CreateAssetForm({ close, onCreated }) {
  const [values, setValues] = useState({
    name: '',
    symbol: '',
    description: '',
    initialSupply: '',
    price: '',
    spread: '2',
    priceImpact: '50',
    maxQuoteSize: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const field = (name) => ({
    name,
    value: values[name],
    onChange: (value) => setValues((current) => ({ ...current, [name]: value })),
  })

  const submit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    const symbol = values.symbol.trim()
    try {
      // Las cantidades van como texto para que lleguen al BigDecimal del backend sin redondeos
      const asset = await apiFetch('/api/assets', {
        method: 'POST',
        body: {
          name: values.name.trim(),
          symbol,
          description: values.description.trim() || null,
          initialSupply: normalizeDecimal(values.initialSupply),
          price: normalizeDecimal(values.price),
          spread: percentToFraction(normalizeDecimal(values.spread)),
          priceImpact: percentToFraction(normalizeDecimal(values.priceImpact)),
          maxQuoteSize: normalizeDecimal(values.maxQuoteSize),
        },
      })
      showToast({
        tone: 'success',
        title: 'Activo creado',
        description: `${asset.symbol} ya está en el mercado, con las primeras órdenes de la plataforma.`,
      })
      onCreated(asset)
      close()
    } catch (failure) {
      if (failure.code === 'SYMBOL_ALREADY_EXISTS') {
        setError(`Ya hay un token con el símbolo ${symbol}. Elige otro.`)
      } else if (failure.status === 403) {
        setError('Solo un administrador puede crear activos.')
      } else {
        setError(failure.detail ?? 'No se ha podido crear el activo. Inténtalo de nuevo.')
      }
      setIsSubmitting(false)
    }
  }

  return (
    <Form onSubmit={submit} className={styles.form}>
      <div className={styles.row}>
        <TextField
          {...field('name')}
          label="Nombre"
          placeholder="Parque Solar Lugo"
          autoComplete="off"
          validate={(text) => validateText(text, 100, 'el nombre del activo')}
          className={styles.wide}
        />
        <TextField
          {...field('symbol')}
          onChange={(value) => setValues((current) => ({ ...current, symbol: value.toUpperCase() }))}
          label="Símbolo"
          placeholder="SOLR"
          autoComplete="off"
          validate={(text) => validateText(text, 20, 'el símbolo')}
        />
      </div>
      <TextField
        {...field('description')}
        label="Descripción"
        description="Opcional. Se ve en la ficha del activo."
        autoComplete="off"
      />

      <div className={styles.row}>
        <TextField
          {...field('initialSupply')}
          label="Emisión inicial"
          inputMode="decimal"
          autoComplete="off"
          placeholder="100000"
          description="Se mintea entera para la plataforma."
          validate={validateTokens}
          endAdornment={<span className={styles.unit}>tokens</span>}
        />
        <TextField
          {...field('price')}
          label="Precio de emisión"
          inputMode="decimal"
          autoComplete="off"
          placeholder="10,00"
          description="Precio de referencia inicial."
          validate={validatePrice}
          endAdornment={<span className={styles.unit}>€</span>}
        />
      </div>

      <div className={styles.row}>
        <TextField
          {...field('spread')}
          label="Spread"
          inputMode="decimal"
          autoComplete="off"
          description="Distancia entre la compra y la venta de la plataforma."
          validate={(text) => validatePercent(text, { max: 100 })}
          endAdornment={<span className={styles.unit}>%</span>}
        />
        <TextField
          {...field('priceImpact')}
          label="Impacto en el precio"
          inputMode="decimal"
          autoComplete="off"
          description="Cuánto se mueve el precio si la plataforma negocia toda la emisión."
          validate={(text) => validatePercent(text, { allowZero: true, max: 10_000 })}
          endAdornment={<span className={styles.unit}>%</span>}
        />
      </div>

      <TextField
        {...field('maxQuoteSize')}
        label="Tamaño máximo de cada orden de la plataforma"
        inputMode="decimal"
        autoComplete="off"
        placeholder="1000"
        validate={validateTokens}
        endAdornment={<span className={styles.unit}>tokens</span>}
      />

      <FirstQuotes price={values.price} spread={values.spread} />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button variant="secondary" onPress={close} isDisabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" isPending={isSubmitting} pendingLabel="Desplegando el token">
          Crear activo
        </Button>
      </DialogFooter>
    </Form>
  )
}

/*
 * Alta de un activo, solo para administradores. El backend despliega el token, da toda la emisión a la
 * plataforma y coloca sus primeras órdenes; tarda lo que tarde en confirmarse el despliegue
 */
export default function CreateAssetDialog({ isOpen, onOpenChange, onCreated }) {
  return (
    <Dialog title="Nuevo activo" size="md" isOpen={isOpen} onOpenChange={onOpenChange}>
      {({ close }) => <CreateAssetForm close={close} onCreated={onCreated} />}
    </Dialog>
  )
}
