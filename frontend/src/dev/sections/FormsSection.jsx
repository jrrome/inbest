import { ArrowRight, Mail } from 'lucide-react'
import { Form } from 'react-aria-components'
import { Button, Checkbox, PasswordField, SearchField, showToast, TextField } from '../../components'
import { Section, Specimen } from '../Specimen'
import styles from '../ComponentsPage.module.css'

export default function FormsSection() {
  const handleSubmit = (event) => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    showToast({ tone: 'success', title: 'Cuenta creada', description: `Hola, ${data.name}.` })
  }

  return (
    <Section id="formularios" title="Formularios">
      <Specimen
        title="Formulario completo"
        note="Envíalo vacío: los errores aparecen bajo cada campo y el foco va al primero inválido."
        column
      >
        <Form onSubmit={handleSubmit} className={styles.form}>
          <TextField name="name" label="Nombre completo" autoComplete="name" isRequired />
          <TextField
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            startIcon={<Mail aria-hidden="true" />}
            isRequired
          />
          <PasswordField
            name="password"
            label="Contraseña"
            autoComplete="new-password"
            description="Al menos 12 caracteres, con mayúsculas, números y símbolos."
            minLength={12}
            showStrength
            isRequired
          />
          <Checkbox name="terms" isRequired errorMessage="Tienes que aceptar los términos para crear la cuenta.">
            Acepto los términos y la política de privacidad
          </Checkbox>
          <Button type="submit" size="lg" fullWidth>
            Continuar <ArrowRight />
          </Button>
        </Form>
      </Specimen>

      <Specimen title="TextField: estados" column>
        <div className={styles.grid}>
          <TextField label="Con descripción" description="Se muestra siempre bajo el campo." />
          <TextField label="Con placeholder" placeholder="Ej.: Lucía Martínez" />
          <TextField label="Inválido" defaultValue="lucia@" isInvalid errorMessage="Introduce un email válido." />
          <TextField label="Desactivado" defaultValue="No editable" isDisabled />
        </div>
      </Specimen>

      <Specimen title="SearchField" note="Enter o la lupa buscan; Escape o la X vacían.">
        <SearchField
          label="Buscar activo"
          placeholder="Buscar activo"
          onSubmit={(value) => showToast({ title: 'Búsqueda', description: value || 'Sin texto' })}
        />
      </Specimen>

      <Specimen title="Checkbox">
        <Checkbox defaultSelected>Seleccionado</Checkbox>
        <Checkbox>Sin seleccionar</Checkbox>
        <Checkbox isIndeterminate>Indeterminado</Checkbox>
        <Checkbox isDisabled>Desactivado</Checkbox>
      </Specimen>
    </Section>
  )
}
