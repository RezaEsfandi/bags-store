// Django REST API Authentication Provider
// Handles JWT authentication with token refresh and proper error handling

import { apiClient } from './api'

export interface AuthProvider {
  login: (params: any) => Promise<any>
  logout: () => Promise<any>
  checkAuth: () => Promise<any>
  checkError: (error: any) => Promise<any>
  getIdentity: () => Promise<any>
  getPermissions: () => Promise<any>
}

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  is_staff: boolean
  is_superuser: boolean
  permissions: string[]
}

export const djangoAuthProvider: AuthProvider = {
  // Login with email/password
  login: async ({ email, password }) => {
    try {
      const response = await apiClient.post('/auth/admin/login/', {
        email,
        password
      })
      
      if (response.data.access_token) {
        // Store tokens
        localStorage.setItem('admin_token', response.data.access_token)
        if (response.data.refresh_token) {
          localStorage.setItem('admin_refresh_token', response.data.refresh_token)
        }
        
        // Store user data
        if (response.data.user) {
          localStorage.setItem('admin_user', JSON.stringify(response.data.user))
        }
        
        return Promise.resolve()
      }
      
      return Promise.reject(new Error('Invalid credentials'))
    } catch (error: any) {
      const message = error.response?.data?.detail || 
                    error.response?.data?.message || 
                    'خطا در ورود به سیستم'
      
      return Promise.reject(new Error(message))
    }
  },

  // Logout
  logout: async () => {
    const refreshToken = localStorage.getItem('admin_refresh_token')
    
    try {
      // Logout on server side if refresh token exists
      if (refreshToken) {
        await apiClient.post('/auth/logout/', {
          refresh_token: refreshToken
        })
      }
    } catch (error) {
      console.warn('Server logout failed:', error)
    } finally {
      // Clear local storage regardless of server response
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_refresh_token')  
      localStorage.removeItem('admin_user')
    }
    
    return Promise.resolve()
  },

  // Check if user is authenticated
  checkAuth: async () => {
    const token = localStorage.getItem('admin_token')
    
    if (!token) {
      return Promise.reject(new Error('No token found'))
    }
    
    try {
      // Verify token with backend
      const response = await apiClient.get('/auth/verify/')
      
      if (response.data.valid) {
        return Promise.resolve()
      }
      
      return Promise.reject(new Error('Token invalid'))
    } catch (error: any) {
      // Token might be expired, try to refresh
      const refreshToken = localStorage.getItem('admin_refresh_token')
      
      if (refreshToken && error.response?.status === 401) {
        try {
          const refreshResponse = await apiClient.post('/auth/refresh/', {
            refresh: refreshToken
          })
          
          if (refreshResponse.data.access) {
            localStorage.setItem('admin_token', refreshResponse.data.access)
            return Promise.resolve()
          }
        } catch (refreshError) {
          localStorage.removeItem('admin_token')
          localStorage.removeItem('admin_refresh_token')
          localStorage.removeItem('admin_user')
          return Promise.reject(new Error('Token refresh failed'))
        }
      }
      
      return Promise.reject(error)
    }
  },

  // Handle authentication errors
  checkError: async (error: any) => {
    if (error.status === 401 || error.status === 403) {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_refresh_token')
      localStorage.removeItem('admin_user')
      return Promise.reject(error)
    }
    
    return Promise.resolve()
  },

  // Get current user identity
  getIdentity: async (): Promise<User> => {
    const userStr = localStorage.getItem('admin_user')
    
    if (userStr) {
      const user = JSON.parse(userStr)
      return Promise.resolve(user)
    }
    
    try {
      // Fetch user from server
      const response = await apiClient.get('/auth/user/')
      const user = response.data
      
      localStorage.setItem('admin_user', JSON.stringify(user))
      return Promise.resolve(user)
    } catch (error) {
      return Promise.reject(new Error('User not found'))
    }
  },

  // Get user permissions
  getPermissions: async (): Promise<string[]> => {
    try {
      const user = await djangoAuthProvider.getIdentity()
      
      // If superuser, return all permissions
      if (user.is_superuser) {
        return Promise.resolve(['*'])
      }
      
      // Return specific permissions
      return Promise.resolve(user.permissions || ['read'])
    } catch (error) {
      return Promise.resolve([])
    }
  }
}

// Helper functions for authentication
export const authHelpers = {
  // Check if user has specific permission
  hasPermission: (permission: string, userPermissions: string[]): boolean => {
    return userPermissions.includes('*') || userPermissions.includes(permission)
  },

  // Check if user is admin
  isAdmin: async (): Promise<boolean> => {
    try {
      const user = await djangoAuthProvider.getIdentity()
      return user.is_staff || user.is_superuser
    } catch (error) {
      return false
    }
  },

  // Check if user is superuser
  isSuperuser: async (): Promise<boolean> => {
    try {
      const user = await djangoAuthProvider.getIdentity()
      return user.is_superuser
    } catch (error) {
      return false
    }
  },

  // Get user's display name
  getDisplayName: (user: User): string => {
    if (user.first_name || user.last_name) {
      return `${user.first_name} ${user.last_name}`.trim()
    }
    return user.email
  },

  // Refresh access token
  refreshToken: async (): Promise<boolean> => {
    const refreshToken = localStorage.getItem('admin_refresh_token')
    
    if (!refreshToken) {
      return false
    }
    
    try {
      const response = await apiClient.post('/auth/refresh/', {
        refresh: refreshToken
      })
      
      if (response.data.access) {
        localStorage.setItem('admin_token', response.data.access)
        return true
      }
      
      return false
    } catch (error) {
      console.error('Token refresh failed:', error)
      return false
    }
  }
}

export default djangoAuthProvider