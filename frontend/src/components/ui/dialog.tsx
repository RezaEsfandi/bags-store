'use client'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useRef } from 'react'
import { cn } from '@/lib/lila/utils'

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  drawer = false,
  className,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  drawer?: boolean
  className?: string
}) {
  const opener = useRef<HTMLElement | null>(null)
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="dialog-overlay" />
        <DialogPrimitive.Content
          dir="rtl"
          onOpenAutoFocus={(event) => {
            opener.current = document.activeElement as HTMLElement | null
            const input = (event.target as HTMLElement).querySelector<HTMLElement>('[data-autofocus]')
            if (input) { event.preventDefault(); input.focus() }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (
              opener.current?.isConnected &&
              opener.current !== document.body &&
              opener.current !== document.documentElement
            )
              opener.current.focus({ preventScroll: true })
            else
              document
                .getElementById('lila-cart-trigger')
                ?.focus({ preventScroll: true })
          }}
          className={cn(
            'dialog-content',
            drawer ? 'dialog-drawer' : 'dialog-modal',
            className,
          )}
        >
          <div className="dialog-heading">
            <div>
              <DialogPrimitive.Title className="dialog-title">
                {title}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description
                className={description ? 'dialog-description' : 'sr-only'}
              >
                {description || title}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              className="icon-button"
              aria-label="بستن پنجره"
            >
              <X size={21} />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
