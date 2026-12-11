/*
 * Las cantidades de tokens viajan en unidades mínimas y como cadena (1 token = 10^decimals),
 * porque no caben en un number. Aquí se pasan a tokens enteros y al revés con BigInt, sin perder precisión.
 */

/* Número escrito por el usuario, con coma o punto decimal y sin separador de miles. Devuelve '12.5' o null */
export function normalizeDecimal(text) {
  const value = text.trim().replace(',', '.')
  return /^\d+(\.\d+)?$/.test(value) ? value : null
}

export function decimalPlaces(normalized) {
  return normalized.split('.')[1]?.length ?? 0
}

/* '1.5' con 18 decimales -> 1500000000000000000n. normalized no puede tener más de decimals decimales */
export function toBaseUnits(normalized, decimals) {
  const [whole, fraction = ''] = normalized.split('.')
  return BigInt(whole + fraction.padEnd(decimals, '0'))
}

/* '1500000000000000000' con 18 decimales -> '1.5' */
export function fromBaseUnits(baseUnits, decimals) {
  const digits = BigInt(baseUnits).toString().padStart(decimals + 1, '0')
  const whole = digits.slice(0, digits.length - decimals)
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, '')
  return fraction ? `${whole}.${fraction}` : whole
}
