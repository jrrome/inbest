import { Button as AriaButton } from 'react-aria-components'
import { cx } from '../../lib/cx'
import Tooltip from '../Tooltip'
import styles from './IconButton.module.css'

/*
 * Botón con solo un icono. label es obligatorio: es el nombre accesible y,
 * salvo que se pase showTooltip={false}, también el tooltip visible.
 * variant: glass | raised | ghost | primary
 * size: sm | md | lg
 */
export default function IconButton({
  label,
  shortcut,
  variant = 'glass',
  size = 'md',
  showTooltip = true,
  tooltipPlacement,
  className,
  children,
  ...props
}) {
  const button = (
    <AriaButton
      {...props}
      aria-label={label}
      className={cx(styles.iconButton, styles[variant], styles[size], className)}
    >
      {children}
    </AriaButton>
  )

  if (!showTooltip) {
    return button
  }

  return (
    <Tooltip content={label} shortcut={shortcut} placement={tooltipPlacement}>
      {button}
    </Tooltip>
  )
}
