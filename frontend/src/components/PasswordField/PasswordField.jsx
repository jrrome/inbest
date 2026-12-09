import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { Meter } from 'react-aria-components'
import { cx } from '../../lib/cx'
import { passwordStrength, STRENGTH_LABELS } from '../../lib/passwordStrength'
import IconButton from '../IconButton'
import TextField from '../TextField'
import styles from './PasswordField.module.css'

const SEGMENTS = [1, 2, 3, 4]

function StrengthMeter({ value }) {
  const score = passwordStrength(value)
  const level = score <= 1 ? 'weak' : score === 2 ? 'fair' : 'strong'

  return (
    <Meter
      value={score}
      minValue={0}
      maxValue={4}
      valueLabel={value ? STRENGTH_LABELS[score] : 'Sin contraseña'}
      aria-label="Seguridad de la contraseña"
      className={cx(styles.meter, styles[level])}
    >
      {({ valueText }) => (
        <>
          <span className={styles.segments} aria-hidden="true">
            {SEGMENTS.map((segment) => (
              <span key={segment} className={styles.segment} data-filled={segment <= score || undefined} />
            ))}
          </span>
          <span className={styles.valueText}>{value ? valueText : ''}</span>
        </>
      )}
    </Meter>
  )
}

/* Admite uso controlado (value + onChange) o no controlado (defaultValue) */
export default function PasswordField({ showStrength = false, value, defaultValue = '', onChange, ...props }) {
  const [isVisible, setIsVisible] = useState(false)
  const [internalValue, setInternalValue] = useState(defaultValue)
  const currentValue = value ?? internalValue

  const handleChange = (next) => {
    setInternalValue(next)
    onChange?.(next)
  }

  const toggleLabel = isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'

  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      value={currentValue}
      onChange={handleChange}
      endAdornment={
        <IconButton label={toggleLabel} variant="ghost" size="sm" onPress={() => setIsVisible((v) => !v)}>
          {isVisible ? <EyeOff /> : <Eye />}
        </IconButton>
      }
      belowControl={showStrength && <StrengthMeter value={currentValue} />}
    />
  )
}
