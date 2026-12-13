/**
 * Page « Créer un compte » (US03) : prénom, nom, email, mot de passe et vérification.
 * Le prénom et le nom ne sont pas sur la maquette : ajoutés sur décision du mentor.
 */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import TextField from '../components/TextField'
import { ApiError } from '../services/api'
import { register, type RegisterData } from '../services/auth'

type Field = keyof RegisterData
type Errors = Partial<Record<Field, string>>

const EMPTY_FORM: RegisterData = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  password_confirmation: '',
}

/** Vérifie les champs avant d'appeler l'API (mêmes règles que la validation Laravel). */
function validate(form: RegisterData): Errors {
  const errors: Errors = {}
  if (!form.first_name.trim()) errors.first_name = 'Le prénom est obligatoire.'
  if (!form.last_name.trim()) errors.last_name = 'Le nom est obligatoire.'
  if (!form.email.trim()) errors.email = "L'email est obligatoire."
  else if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = "L'email n'est pas valide."
  if (form.password.length < 8) errors.password = 'Le mot de passe doit contenir au moins 8 caractères.'
  if (form.password_confirmation !== form.password) {
    errors.password_confirmation = 'Les deux mots de passe ne sont pas identiques.'
  }
  return errors
}

/**
 * Traduit en français les erreurs renvoyées par l'API (422) :
 * on garde un message par champ, le premier.
 */
function translateApiErrors(fieldErrors: Record<string, string[]>): Errors {
  const errors: Errors = {}
  for (const [field, messages] of Object.entries(fieldErrors)) {
    const message = messages[0] ?? ''
    errors[field as Field] = message.includes('already been taken')
      ? 'Cet email est déjà utilisé.'
      : message
  }
  return errors
}

/** Formulaire d'inscription. */
export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<RegisterData>(EMPTY_FORM)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  /** Met à jour un champ du formulaire. */
  function update(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  /** Valide, crée le compte via l'API, puis envoie vers la page de connexion. */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const clientErrors = validate(form)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setLoading(true)
    try {
      await register(form)
      navigate('/login', { state: { registered: true } })
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        setErrors(translateApiErrors(error.fieldErrors))
      } else if (error instanceof ApiError) {
        setFormError(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Créer un compte">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-ds-error">
            {formError}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <TextField
              label="Prénom"
              autoComplete="given-name"
              placeholder="Saisissez votre prénom..."
              value={form.first_name}
              onChange={(e) => update('first_name', e.target.value)}
              error={errors.first_name}
            />
            <TextField
              label="Nom"
              autoComplete="family-name"
              placeholder="Saisissez votre nom..."
              value={form.last_name}
              onChange={(e) => update('last_name', e.target.value)}
              error={errors.last_name}
            />
          </div>
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="Saisissez votre email..."
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            error={errors.email}
          />
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="Saisissez votre mot de passe..."
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            error={errors.password}
          />
          <TextField
            label="Vérification du mot de passe"
            type="password"
            autoComplete="new-password"
            placeholder="Saisissez-le à nouveau"
            value={form.password_confirmation}
            onChange={(e) => update('password_confirmation', e.target.value)}
            error={errors.password_confirmation}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Link to="/login" className="p-3 text-center leading-4 text-ds-orange hover:underline">
            J'ai déjà un compte
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg border border-[#cd5e1480] bg-[#ff812d21] p-3 leading-4 text-ds-brown hover:bg-[#ff812d40] disabled:opacity-60"
          >
            {loading ? 'Création…' : 'Créer mon compte'}
          </button>
        </div>
      </form>
    </AuthCard>
  )
}
