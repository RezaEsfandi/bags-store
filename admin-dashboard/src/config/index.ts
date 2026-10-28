// Main Configuration for Django REST API Integration
// This file configures the admin dashboard to work with your Django backend

import { djangoDataProvider } from '../utils/dataProvider'
import { djangoAuthProvider } from '../utils/authProvider'
import { apiClient, apiUtils } from '../utils/api'
import { API_CONFIG, RESOURCE_CONFIG } from './api'

// Export configured providers for use throughout the app
export { djangoDataProvider as dataProvider }
export { djangoAuthProvider as authProvider }
export { apiClient, apiUtils }

// Configuration object for the entire admin dashboard
export const adminConfig = {
  // API Configuration
  api: API_CONFIG,
  
  // Resource Configuration
  resources: RESOURCE_CONFIG,
  
  // Data Provider - handles all CRUD operations
  dataProvider: djangoDataProvider,
  
  // Auth Provider - handles authentication and authorization
  authProvider: djangoAuthProvider,
  
  // Theme and UI Configuration
  theme: {
    primaryColor: '#3B82F6',
    direction: 'rtl', // Right-to-left for Persian
    locale: 'fa',
  },
  
  // Dashboard Configuration
  dashboard: {
    title: 'پنل مدیریت فروشگاه',
    subtitle: 'سیستم مدیریت جامع فروشگاه آنلاین',
    refreshInterval: 30000, // Refresh dashboard every 30 seconds
    
    // Widgets configuration
    widgets: {
      stats: {
        enabled: true,
        autoRefresh: true,
      },
      recentOrders: {
        enabled: true,
        limit: 5,
      },
      salesChart: {
        enabled: true,
        days: 7,
      },
      lowStockAlert: {
        enabled: true,
        threshold: 10,
      }
    }
  },
  
  // Feature flags
  features: {
    realTimeUpdates: false, // Enable when WebSocket is implemented
    bulkOperations: true,
    exportData: true,
    importData: true,
    advancedFilters: true,
    notifications: false, // Enable when notification system is ready
  },
  
  // Permissions configuration
  permissions: {
    orders: {
      list: ['staff', 'admin'],
      create: ['admin'],
      update: ['staff', 'admin'],
      delete: ['admin'],
    },
    products: {
      list: ['staff', 'admin'],
      create: ['staff', 'admin'],
      update: ['staff', 'admin'],
      delete: ['admin'],
    },
    categories: {
      list: ['staff', 'admin'],
      create: ['admin'],
      update: ['admin'],
      delete: ['admin'],
    },
    users: {
      list: ['admin'],
      create: ['admin'],
      update: ['admin'],
      delete: ['admin'],
    },
    reports: {
      list: ['staff', 'admin'],
      export: ['admin'],
    }
  }
}

// Helper functions for working with the configuration
export const configHelpers = {
  // Get resource configuration
  getResourceConfig: (resource: string) => {
    return RESOURCE_CONFIG[resource as keyof typeof RESOURCE_CONFIG] || null
  },
  
  // Check if feature is enabled
  isFeatureEnabled: (feature: string): boolean => {
    return adminConfig.features[feature as keyof typeof adminConfig.features] || false
  },
  
  // Get API endpoint for resource
  getEndpoint: (resource: string): string => {
    const config = configHelpers.getResourceConfig(resource)
    return config ? `/${config.endpoint}/` : `/${resource}/`
  },
  
  // Get status choices for resource
  getStatusChoices: (resource: string) => {
    const config = configHelpers.getResourceConfig(resource)
    if (!config) return []
    
    // Type-safe access to status choices
    if ('statusChoices' in config) {
      return config.statusChoices
    }
    if ('stockStatuses' in config) {
      return config.stockStatuses
    }
    return []
  },
  
  // Check user permission for resource action
  hasPermission: (resource: string, action: string, userRole: string): boolean => {
    const permissions = adminConfig.permissions[resource as keyof typeof adminConfig.permissions]
    if (!permissions) return false
    
    const actionPermissions = permissions[action as keyof typeof permissions]
    return Array.isArray(actionPermissions) ? actionPermissions.includes(userRole) : false
  },
  
  // Format money values for display
  formatMoney: (amount: number): string => {
    return new Intl.NumberFormat('fa-IR', {
      style: 'currency',
      currency: 'IRR',
      minimumFractionDigits: 0,
    }).format(amount)
  },
  
  // Format date for display
  formatDate: (date: string | Date): string => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(date))
  },
  
  // Format datetime for display
  formatDateTime: (date: string | Date): string => {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date))
  }
}

// Initialize the admin dashboard
export const initializeAdmin = async () => {
  try {
    
    // Check authentication
    await djangoAuthProvider.checkAuth()
    
    // Test API connection
    await apiClient.get('/products/?page=1&page_size=1')
    return true
  } catch (error) {
    console.error('❌ Failed to initialize Admin Dashboard:', error)
    return false
  }
}

// Export everything needed for the admin dashboard
export default adminConfig

// Export types for TypeScript
export type ResourceType = keyof typeof RESOURCE_CONFIG
export type PermissionAction = 'list' | 'create' | 'update' | 'delete'
export type UserRole = 'staff' | 'admin'
