'use client'

import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import clsx from 'clsx'
import { useHydrated } from '@/lib/use-hydrated'

export function FormCard({ title, description, children, className = '' }: { title?: string; description?: string; children: ReactNode; className?: string }) {
  return <section className={clsx('rounded-store border border-line bg-white p-5 shadow-sm md:p-6', className)}>{(title || description) && <div className="mb-5">{title && <h2 className="text-xl font-black text-ink">{title}</h2>}{description && <p className="mt-2 text-sm leading-7 text-ink-muted">{description}</p>}</div>}{children}</section>
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string; wrapperClassName?: string }

export function FormField({ label, hint, error, wrapperClassName, id: providedId, className, ...props }: FieldProps) {
  const hydrated = useHydrated()
  const generatedId = useId()
  const id = providedId || generatedId
  return <label htmlFor={id} className={clsx('block text-xs font-bold text-ink-soft', wrapperClassName)}>{label}<input id={id} className={clsx('mt-2 w-full rounded-xl border border-line bg-cream-50 px-3 py-3 text-sm font-normal text-ink outline-none transition focus:border-primary-500 focus:bg-white disabled:bg-stone-100 disabled:text-ink-muted', className)} {...props} disabled={!hydrated || props.disabled} />{error ? <span className="mt-1 block text-[11px] text-red-600">{error}</span> : hint ? <span className="mt-1 block text-[11px] font-normal text-ink-muted">{hint}</span> : null}</label>
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string; wrapperClassName?: string }

export function TextAreaField({ label, hint, error, wrapperClassName, id: providedId, className, ...props }: TextAreaProps) {
  const hydrated = useHydrated()
  const generatedId = useId()
  const id = providedId || generatedId
  return <label htmlFor={id} className={clsx('block text-xs font-bold text-ink-soft', wrapperClassName)}>{label}<textarea id={id} className={clsx('mt-2 w-full resize-y rounded-xl border border-line bg-cream-50 px-3 py-3 text-sm font-normal leading-7 text-ink outline-none transition focus:border-primary-500 focus:bg-white', className)} {...props} disabled={!hydrated || props.disabled} />{error ? <span className="mt-1 block text-[11px] text-red-600">{error}</span> : hint ? <span className="mt-1 block text-[11px] font-normal text-ink-muted">{hint}</span> : null}</label>
}

export function SubmitButton({ children, pending = false, disabled, className = '', ...props }: { children: ReactNode; pending?: boolean } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  const hydrated = useHydrated()
  return <button type="submit" disabled={!hydrated || pending || disabled} className={clsx('rounded-xl bg-primary-600 px-5 py-3 text-sm font-black text-white transition hover:bg-primary-500 disabled:cursor-not-allowed disabled:bg-stone-300', className)} {...props}>{children}</button>
}
