import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { setAuthToken, setRefreshToken, setUser, removeAuthToken, getUser, getAuthToken } from '@/lib/api/auth'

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
    (set, get) => ({
      user: getUser(),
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
          const updatedUser = { ...state.user, ...userData } as User
          setUser(updatedUser)
          return { user: updatedUser }
        })
      },
    }),
    {
      name: 'auth-storage',
    }
  )
)
