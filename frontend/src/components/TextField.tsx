/**
 * Champ de formulaire de la maquette (« Input Component ») : libellé, champ, message d'erreur.
 * Accessible : le libellé est relié au champ, et l'erreur est annoncée aux lecteurs d'écran.
 */
import { useId, type InputHTMLAttributes } from 'react'

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

/** Affiche un libellé, un champ de saisie et, s'il y en a une, l'erreur du champ. */
export default function TextField({ label, error, ...inputProps }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor={id} className="leading-[1.4] text-[#1e1e1e]">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-lg border bg-white px-4 py-3 leading-4 placeholder:text-[#b3b3b3] focus:outline-2 focus:outline-ds-orange ${
          error ? 'border-ds-error' : 'border-ds-input'
        }`}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-ds-error">
          {error}
        </p>
      )}
    </div>
  )
}
