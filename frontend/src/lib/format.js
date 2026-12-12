import { fromBaseUnits } from './units'

const LOCALE = 'es-ES'

const euros = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR' })
/* Los precios llegan con hasta 8 decimales; se enseñan 4 como mucho */
const prices = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
})
/* format() recibe la cantidad como cadena decimal, así que no pasa por un number */
const tokens = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 })
const time = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const date = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatEur(value) {
  return euros.format(value)
}

export function formatPrice(value) {
  return prices.format(value)
}

export function formatTokens(baseUnits, decimals) {
  return tokens.format(fromBaseUnits(baseUnits, decimals))
}

export function formatDate(value) {
  return date.format(new Date(value))
}

export function formatDateTime(date) {
  return dateTime.format(new Date(date))
}

/* Solo la hora si es de hoy; si no, también el día */
export function formatTradeTime(date) {
  const value = new Date(date)
  return value.toDateString() === new Date().toDateString() ? time.format(value) : dateTime.format(value)
}
