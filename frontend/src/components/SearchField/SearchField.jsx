import { Search, X } from 'lucide-react'
import { useState } from 'react'
import { Button, Input, SearchField as AriaSearchField } from 'react-aria-components'
import { cx } from '../../lib/cx'
import { FieldLabel } from '../Field'
import IconButton from '../IconButton'
import styles from './SearchField.module.css'

/*
 * Busca al pulsar Enter o el botón de la lupa; Escape o la X vacían el campo.
 * La etiqueta es invisible pero la leen los lectores de pantalla.
 * El botón de buscar queda fuera del SearchField de React Aria porque dentro
 * todos los Button se comportan como el botón de borrar.
 */
export default function SearchField({
  label,
  placeholder,
  value,
  defaultValue = '',
  onChange,
  onSubmit,
  className,
  ...props
}) {
  const [internalValue, setInternalValue] = useState(defaultValue)
  const currentValue = value ?? internalValue

  const handleChange = (next) => {
    setInternalValue(next)
    onChange?.(next)
  }

  return (
    <div className={cx(styles.root, className)}>
      <AriaSearchField
        {...props}
        value={currentValue}
        onChange={handleChange}
        onSubmit={onSubmit}
        className={styles.field}
      >
        <FieldLabel hidden>{label}</FieldLabel>
        <Input className={styles.input} placeholder={placeholder} />
        <Button className={styles.clear}>
          <X aria-hidden="true" />
        </Button>
      </AriaSearchField>
      {onSubmit && (
        <IconButton label="Buscar" onPress={() => onSubmit(currentValue)}>
          <Search />
        </IconButton>
      )}
    </div>
  )
}
