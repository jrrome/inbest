import { Check, Minus } from 'lucide-react'
import { CheckboxButton, CheckboxField } from 'react-aria-components'
import { cx } from '../../lib/cx'
import { FieldDescription, FieldError } from '../Field'
import styles from './Checkbox.module.css'

/* Toda la fila (caja y texto) es clicable; descripción y error quedan asociados al input */
export default function Checkbox({ description, errorMessage, className, children, ...props }) {
  return (
    <CheckboxField {...props} className={cx(styles.field, className)}>
      <CheckboxButton className={styles.checkbox}>
        {({ isSelected, isIndeterminate }) => (
          <>
            <span className={styles.box} aria-hidden="true">
              {isIndeterminate ? <Minus /> : isSelected ? <Check /> : null}
            </span>
            <span className={styles.label}>{children}</span>
          </>
        )}
      </CheckboxButton>
      {description && <FieldDescription className={styles.indented}>{description}</FieldDescription>}
      <FieldError className={styles.indented}>{errorMessage}</FieldError>
    </CheckboxField>
  )
}
