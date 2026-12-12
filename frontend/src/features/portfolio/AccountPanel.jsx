import { ExternalLink } from 'lucide-react'
import { useApiData } from '../../api/useApiData'
import { useAuth } from '../../auth'
import { Badge, DataState, Panel } from '../../components'
import { formatDate } from '../../lib/format'
import details from './Details.module.css'
import styles from './AccountPanel.module.css'

/* Perfil del usuario en inbest. La contraseña y el nombre se cambian en la consola de cuenta de Keycloak */
export default function AccountPanel() {
  const profile = useApiData('/api/me')
  const { user, accountUrl } = useAuth()
  const isAdmin = user.roles.includes('ADMIN')

  return (
    <Panel title="Tu cuenta" level={2} actions={isAdmin && <Badge tone="info">Administrador</Badge>}>
      <DataState query={profile} loadingLabel="Cargando tu cuenta" errorText="No se ha podido cargar tu cuenta.">
        {(me) => (
          <dl className={details.list}>
            <div>
              <dt>Usuario</dt>
              <dd>{me.username}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{me.email}</dd>
            </div>
            <div>
              <dt>En inbest desde</dt>
              <dd>
                <time dateTime={me.createdAt}>{formatDate(me.createdAt)}</time>
              </dd>
            </div>
          </dl>
        )}
      </DataState>
      <a href={accountUrl()} className={styles.manage}>
        Cambiar la contraseña o el nombre
        <ExternalLink aria-hidden="true" />
      </a>
    </Panel>
  )
}
