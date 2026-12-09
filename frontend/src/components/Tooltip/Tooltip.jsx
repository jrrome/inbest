import { Keyboard, Tooltip as AriaTooltip, TooltipTrigger } from 'react-aria-components'
import styles from './Tooltip.module.css'

/*
 * Envuelve un único hijo enfocable (Button, ToggleButton...).
 * Se abre al pasar el ratón o al enfocar con teclado y se cierra con Escape.
 * No debe contener información que no esté también en el nombre accesible del hijo.
 */
export default function Tooltip({ content, shortcut, placement = 'top', delay = 500, children }) {
  return (
    <TooltipTrigger delay={delay} closeDelay={100}>
      {children}
      <AriaTooltip placement={placement} offset={10} className={styles.tooltip}>
        <span>{content}</span>
        {shortcut && <Keyboard className={styles.shortcut}>{shortcut}</Keyboard>}
      </AriaTooltip>
    </TooltipTrigger>
  )
}
