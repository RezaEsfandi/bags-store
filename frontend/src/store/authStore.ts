import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setAuthToken, setRefreshToken, setUser, removeAuthToken, getUser, getAuthToken, subscribeSessionChanges } from '@/lib/api/auth'

interface User {
  id: number
  mobile: string
  full_name: string
  email: string
  avatar?: string
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  login: (accessToken: string, refreshToken: string, user: User) => void
  logout: () => void
  updateUser: (user: Partial<User>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: getUser<User>(),
      isAuthenticated: !!getAuthToken() && !!getUser(),
      
      login: (accessToken, refreshToken, user) => {
        setAuthToken(accessToken)
        setRefreshToken(refreshToken)
        setUser(user)
        set({ user, isAuthenticated: true })
      },
      
      logout: () => {
        removeAuthToken()
        set({ user: null, isAuthenticated: false })
      },
      
      updateUser: (userData) => {
        set((state) => {
          if (!state.user || !state.isAuthenticated) return state
          const updatedUser = { ...state.user, ...userData } as User
          setUser(updatedUser)
          return { user: updatedUser }
        })
      },
    }),
    {
      name: 'auth-storage',
      // Token storage is authoritative; persisted booleans cannot revive a logged-out session.
      merge: (_persisted, current) => {
        const user = getUser<User>()
        return { ...current, user: getAuthToken() ? user : null, isAuthenticated: !!getAuthToken() && !!user }
      },
    }
  )
)

subscribeSessionChanges(() => {
  const user = getAuthToken() ? getUser<User>() : null
  useAuthStore.setState({ user, isAuthenticated: !!user })
})
