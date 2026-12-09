import { CircleArrowOutUpRight, CircleCheck, CircleMinus, CircleX, Clock, Contrast } from 'lucide-react'

/* Aspecto visual de cada estado del Figma */
export const TONES = {
  pending: { label: 'Pendiente', Icon: Clock },
  partial: { label: 'Parcial', Icon: Contrast },
  submitted: { label: 'Enviada', Icon: CircleArrowOutUpRight },
  confirmed: { label: 'Confirmada', Icon: CircleCheck },
  failed: { label: 'Fallida', Icon: CircleX },
  cancelled: { label: 'Cancelada', Icon: CircleMinus },
}

/* OrderStatus del backend. FILLED se muestra como Confirmada */
export const ORDER_STATUS_TONE = {
  PENDING: 'pending',
  PARTIALLY_FILLED: 'partial',
  FILLED: 'confirmed',
  CANCELLED: 'cancelled',
}

/* SettlementStatus del backend (liquidación on-chain de un trade) */
export const SETTLEMENT_STATUS_TONE = {
  PENDING: 'pending',
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
}

export const STATUS_TONES_BY_TYPE = {
  order: ORDER_STATUS_TONE,
  settlement: SETTLEMENT_STATUS_TONE,
}
