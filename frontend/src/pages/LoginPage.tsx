/**
 * Page « Connexion » (US04) : email + mot de passe, puis JWT reçu de l'API.
 */
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import TextField from '../components/TextField'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../services/api'

type Errors = { email?: string; password?: string }

/** Vérifie les champs avant d'appeler l'API (validation côté client). */
function validate(email: string, password: string): Errors {
  const errors: Errors = {}
  if (!email.trim()) errors.email = "L'email est obligatoire."
  else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "L'email n'est pas valide."
  if (!password) errors.password = 'Le mot de passe est obligatoire.'
  return errors
}

/** Formulaire de connexion. */
export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Message passé par la page d'inscription après la création du compte (caché dès le premier envoi)
  const [showSuccess, setShowSuccess] = useState(
    Boolean((location.state as { registered?: boolean } | null)?.registered),
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  /** Valide, appelle l'API, puis redirige vers l'accueil si la connexion réussit. */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setShowSuccess(false)
    const clientErrors = validate(email, password)
    setErrors(clientErrors)
    if (Object.keys(clientErrors).length > 0) return

    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('Email ou mot de passe incorrect.')
      } else if (error instanceof ApiError) {
        setFormError(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Connexion">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {showSuccess && (
          <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">
            Compte créé ! Tu peux maintenant te connecter.
          </p>
        )}
        {formError && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-ds-error">
            {formError}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="Saisissez votre email..."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
          />
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="current-password"
            placeholder="Saisissez votre mot de passe..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Link to="/register" className="p-3 text-center leading-4 text-ds-orange hover:underline">
            Créer un compte
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg border border-[#cd5e1480] bg-[#ff812d21] p-3 leading-4 text-ds-brown hover:bg-[#ff812d40] disabled:opacity-60"
          >
            {loading ? 'Connexion…' : 'Connexion'}
          </button>
        </div>
      </form>
    </AuthCard>
  )
}
