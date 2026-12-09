export const STRENGTH_LABELS = ['Muy débil', 'Débil', 'Aceptable', 'Segura', 'Muy segura']

/* Puntuación de 0 a 4: longitud, mezcla de mayúsculas y minúsculas, números y símbolos */
export function passwordStrength(password) {
  if (!password) {
    return 0
  }

  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++

  return password.length < 8 ? Math.min(score, 1) : score
}
