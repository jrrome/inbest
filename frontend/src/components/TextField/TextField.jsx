import { Input, TextField as AriaTextField } from 'react-aria-components'
import { cx } from '../../lib/cx'
import { FieldDescription, FieldError, FieldLabel } from '../Field'
import fieldStyles from '../Field/Field.module.css'

/*
 * Campo de texto con etiqueta siempre visible (salvo hideLabel), descripción opcional
 * y mensaje de error. startIcon y endAdornment se pintan dentro de la caja;
 * belowControl, justo debajo de ella (por ejemplo, un medidor).
 */
export default function TextField({
  label,
  hideLabel = false,
  description,
  errorMessage,
  placeholder,
  startIcon,
  endAdornment,
  belowControl,
  inputMode,
  className,
  ...props
}) {
  return (
    <AriaTextField {...props} className={cx(fieldStyles.field, className)}>
      <FieldLabel hidden={hideLabel}>{label}</FieldLabel>
      <div className={fieldStyles.control}>
        {startIcon}
        <Input className={fieldStyles.input} placeholder={placeholder} inputMode={inputMode} />
        {endAdornment && <span className={fieldStyles.endAdornment}>{endAdornment}</span>}
      </div>
      {belowControl}
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{errorMessage}</FieldError>
    </AriaTextField>
  )
}
