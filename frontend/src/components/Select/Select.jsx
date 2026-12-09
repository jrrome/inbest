import { Check, ChevronDown } from 'lucide-react'
import {
  Select as AriaSelect,
  Button,
  ListBox,
  ListBoxItem,
  Popover,
  SelectValue,
} from 'react-aria-components'
import { cx } from '../../lib/cx'
import { FieldDescription, FieldError, FieldLabel } from '../Field'
import fieldStyles from '../Field/Field.module.css'
import styles from './Select.module.css'

/*
 * items: [{ id, label, description? }]
 * variant: field (caja de formulario) | pill (barra de herramientas)
 * En la variante pill la etiqueta suele ir oculta con hideLabel, pero sigue siendo obligatoria.
 */
export default function Select({
  label,
  hideLabel = false,
  description,
  errorMessage,
  items,
  placeholder = 'Selecciona una opción',
  variant = 'field',
  className,
  ...props
}) {
  return (
    <AriaSelect {...props} placeholder={placeholder} className={cx(fieldStyles.field, styles.select, variant === 'pill' && styles.pillRoot, className)}>
      <FieldLabel hidden={hideLabel}>{label}</FieldLabel>
      <Button className={cx(styles.trigger, styles[variant])}>
        <SelectValue className={styles.value} />
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </Button>
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
      <Popover className={styles.popover} offset={8}>
        <ListBox items={items} className={styles.listBox}>
          {(item) => (
            <ListBoxItem id={item.id} textValue={item.label} className={styles.option}>
              {({ isSelected }) => (
                <>
                  <span className={styles.optionText}>
                    <span className={styles.optionLabel}>{item.label}</span>
                    {item.description && <span className={styles.optionDescription}>{item.description}</span>}
                  </span>
                  {isSelected && <Check className={styles.check} aria-hidden="true" />}
                </>
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </AriaSelect>
  )
}
