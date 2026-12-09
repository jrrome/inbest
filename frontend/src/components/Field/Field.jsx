import { CircleAlert } from 'lucide-react'
import { FieldError as AriaFieldError, Label, Text } from 'react-aria-components'
import { cx } from '../../lib/cx'
import styles from './Field.module.css'

export function FieldLabel({ hidden = false, className, children, ...props }) {
  return (
    <Label {...props} className={cx(hidden ? 'visually-hidden' : styles.label, className)}>
      {children}
    </Label>
  )
}

export function FieldDescription({ className, children }) {
  return (
    <Text slot="description" className={cx(styles.description, className)}>
      {children}
    </Text>
  )
}

/* Sin children muestra el mensaje de validación nativo, ya traducido por el navegador */
export function FieldError({ className, children }) {
  return (
    <AriaFieldError className={cx(styles.error, className)}>
      {(validation) => (
        <>
          <CircleAlert className={styles.errorIcon} />
          <span>{children ?? validation.validationErrors.join(' ')}</span>
        </>
      )}
    </AriaFieldError>
  )
}
