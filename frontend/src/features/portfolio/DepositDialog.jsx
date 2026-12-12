import { useState } from 'react'
import { Form } from 'react-aria-components'
import { apiFetch } from '../../api/client'
import { Button, Dialog, DialogFooter, showToast, TextField } from '../../components'
import { formatEur } from '../../lib/format'
import { decimalPlaces, normalizeDecimal } from '../../lib/units'
import details from './Details.module.css'

/* Límite de un ingreso en el backend (CreateDepositRequest) */
const MAX_DEPOSIT = 100_000

function validateAmount(text) {
  const value = normalizeDecimal(text)
  if (value === null) return 'Escribe un importe en euros, por ejemplo 250 o 99,90.'
  if (Number(value) <= 0) return 'El importe tiene que ser mayor que cero.'
  if (decimalPlaces(value) > 2) return 'El importe admite como mucho 2 decimales.'
  if (Number(value) > MAX_DEPOSIT) return `Puedes ingresar como mucho ${formatEur(MAX_DEPOSIT)} cada vez.`
  return null
}

/* El formulario solo existe mientras el diálogo está abierto, así que cada vez empieza vacío */
function DepositForm({ close, onDeposited }) {
  const [amount, setAmount] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const submit = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      const deposit = await apiFetch('/api/me/cash/deposits', {
        method: 'POST',
        body: { amount: Number(normalizeDecimal(amount)) },
      })
      showToast({
        tone: 'success',
        title: 'Ingreso hecho',
        description: `Ya tienes ${formatEur(deposit.amount)} más disponibles para comprar.`,
      })
      onDeposited()
      close()
    } catch (failure) {
      setError(failure.detail ?? 'No se ha podido hacer el ingreso. Inténtalo de nuevo.')
      setIsSubmitting(false)
    }
  }

  return (
    <Form onSubmit={submit} className={details.form}>
      <TextField
        name="amount"
        label="Importe"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0,00"
        value={amount}
        onChange={setAmount}
        validate={validateAmount}
        description={`El efectivo es simulado. Hasta ${formatEur(MAX_DEPOSIT)} por ingreso.`}
        endAdornment="€"
      />
      {error && (
        <p className={details.error} role="alert">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button variant="secondary" onPress={close} isDisabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" isPending={isSubmitting} pendingLabel="Haciendo el ingreso">
          Ingresar
        </Button>
      </DialogFooter>
    </Form>
  )
}

export default function DepositDialog({ isOpen, onOpenChange, onDeposited }) {
  return (
    <Dialog title="Ingresar dinero" size="sm" isOpen={isOpen} onOpenChange={onOpenChange}>
      {({ close }) => <DepositForm close={close} onDeposited={onDeposited} />}
    </Dialog>
  )
}
