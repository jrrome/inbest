import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import {
  Button,
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastRegion as AriaToastRegion,
} from 'react-aria-components'
import { cx } from '../../lib/cx'
import { toastQueue } from './toastQueue'
import styles from './Toast.module.css'

const ICONS = {
  success: CircleCheck,
  info: Info,
  error: CircleAlert,
}

/*
 * Se monta una sola vez en la raíz. Es un landmark: F6 lleva el foco a los avisos
 * y, al cerrarse el último, el foco vuelve a donde estaba.
 */
export default function ToastRegion() {
  return (
    <AriaToastRegion queue={toastQueue} className={styles.region}>
      {({ toast }) => {
        const { title, description, tone } = toast.content
        const Icon = ICONS[tone] ?? Info

        return (
          <Toast toast={toast} className={cx(styles.toast, styles[tone])}>
            <Icon className={styles.icon} aria-hidden="true" />
            <ToastContent className={styles.content}>
              <Text slot="title" className={styles.title}>
                {title}
              </Text>
              {description && (
                <Text slot="description" className={styles.description}>
                  {description}
                </Text>
              )}
            </ToastContent>
            <Button slot="close" className={styles.close}>
              <X aria-hidden="true" />
            </Button>
          </Toast>
        )
      }}
    </AriaToastRegion>
  )
}
