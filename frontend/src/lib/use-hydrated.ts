'use client'

import { useEffect, useState } from 'react'

// Controlled fields must not accept input before React can retain it.
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  return hydrated
}
