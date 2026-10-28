// Auth utility functions without Refine dependency
import axios from 'axios'

const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
}

export const authUtils = {
  login: async (email: string, password: string): Promise<{ success: boolean; user?: AuthUser; error?: string }> => {
    try {
      const { data } = await axios.post(`${API_URL}/auth/admin/login/`, {
        email,
        password,
      })
      
      if (data.access_token) {
        localStorage.setItem('admin_token', data.access_token)
        localStorage.setItem('admin_user', JSON.stringify(data.user))
        
        // Store refresh token if provided
        if (data.refresh_token) {
          localStorage.setItem('admin_refresh_token', data.refresh_token)
        }
        
        return {
          success: true,
          user: data.user,
        }
      }
      
      return {
        success: false,
        error: 'نام کاربری یا رمز عبور اشتباه است',
      }
    } catch (error: any) {
      console.error('Login error:', error)
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data?.detail || 'خطا در ورود',
      }
    }
  },

  logout: () => {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_refresh_token')
    localStorage.removeItem('admin_user')
    return true
  },

  getToken: (): string | null => {
    return localStorage.getItem('admin_token')
  },

  getCurrentUser: (): AuthUser | null => {
    const userStr = localStorage.getItem('admin_user')
    return userStr ? JSON.parse(userStr) : null
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem('admin_token')
  }
}