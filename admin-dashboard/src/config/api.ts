// Django REST API Configuration
// Central configuration for connecting to Django backend

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  
  // API endpoints mapping to Django URLs
  ENDPOINTS: {
    // Authentication
    AUTH: {
      LOGIN: '/auth/admin/login/',
      LOGOUT: '/auth/logout/',
      REFRESH: '/auth/refresh/',
      VERIFY: '/auth/verify/',
      USER: '/auth/user/',
    },
    
    // Resources
    ORDERS: '/orders/',
    PRODUCTS: '/products/',
    CATEGORIES: '/categories/',
    USERS: '/users/',
    PAYMENTS: '/payments/',
    
    // Analytics & Dashboard
    DASHBOARD: {
      STATS: '/dashboard/stats/',
      SALES_CHART: '/dashboard/sales-chart/',
      ANALYTICS: '/dashboard/analytics/',
    },
    
    // ZarinPal Payment Gateway
    ZARINPAL: {
      VERIFY: '/payments/zarinpal/verify/',
      REQUEST: '/payments/zarinpal/request/',
    }
  },
  
  // Request timeouts
  TIMEOUT: {
    DEFAULT: 15000, // 15 seconds
    UPLOAD: 60000,  // 1 minute for file uploads
  },
  
  // Pagination defaults
  PAGINATION: {
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
  },
  
  // Authentication settings
  AUTH: {
    TOKEN_KEY: 'admin_token',
    REFRESH_TOKEN_KEY: 'admin_refresh_token',
    USER_KEY: 'admin_user',
    TOKEN_PREFIX: 'Bearer',
  },
  
  // Error codes that trigger logout
  AUTH_ERROR_CODES: [401, 403],
  
  // Features enabled
  FEATURES: {
    TOKEN_REFRESH: true,
    REAL_TIME_UPDATES: false, // Can be enabled later with WebSockets
    FILE_UPLOAD: true,
    BULK_OPERATIONS: true,
  }
}

// Vite injects VITE_API_URL at build time. Keep a single source of truth.
export const getApiConfig = () => API_CONFIG

// Resource configuration for different Django models
export const RESOURCE_CONFIG = {
  orders: {
    endpoint: 'orders',
    sortField: 'created_at',
    sortOrder: 'DESC',
    filters: ['status', 'customer', 'date_range'],
    searchFields: ['order_number', 'shipping_full_name', 'customer__email'],
    statusChoices: [
      { value: 'pending', label: 'در انتظار پرداخت' },
      { value: 'paid', label: 'پرداخت شده' },
      { value: 'processing', label: 'در حال پردازش' },
      { value: 'shipped', label: 'ارسال شده' },
      { value: 'delivered', label: 'تحویل شده' },
      { value: 'cancelled', label: 'لغو شده' },
      { value: 'refunded', label: 'بازگشت وجه' },
    ]
  },
  
  products: {
    endpoint: 'products',
    sortField: 'created_at',
    sortOrder: 'DESC',
    filters: ['category', 'brand', 'is_active', 'stock_status'],
    searchFields: ['name', 'sku', 'description'],
    stockStatuses: [
      { value: 'in_stock', label: 'موجود' },
      { value: 'low_stock', label: 'کم موجود' },
      { value: 'out_of_stock', label: 'ناموجود' },
    ]
  },
  
  categories: {
    endpoint: 'categories',
    sortField: 'name',
    sortOrder: 'ASC',
    filters: ['parent', 'is_active'],
    searchFields: ['name', 'slug'],
  },
  
  users: {
    endpoint: 'users',
    sortField: 'date_joined',
    sortOrder: 'DESC',
    filters: ['is_active', 'is_staff'],
    searchFields: ['email', 'first_name', 'last_name', 'mobile'],
  },
  
  payments: {
    endpoint: 'payments',
    sortField: 'created_at',
    sortOrder: 'DESC',
    filters: ['status', 'payment_method', 'order'],
    searchFields: ['transaction_id', 'order__order_number'],
    statusChoices: [
      { value: 'pending', label: 'در انتظار' },
      { value: 'completed', label: 'موفق' },
      { value: 'failed', label: 'ناموفق' },
      { value: 'cancelled', label: 'لغو شده' },
      { value: 'refunded', label: 'بازگشت وجه' },
    ]
  }
}

// Notification settings for real-time updates
export const NOTIFICATION_CONFIG = {
  ENABLED: false, // Enable when WebSocket is implemented
  RECONNECT_INTERVAL: 5000,
  MAX_RECONNECT_ATTEMPTS: 5,
  EVENTS: {
    NEW_ORDER: 'new_order',
    ORDER_STATUS_CHANGE: 'order_status_change',
    PAYMENT_RECEIVED: 'payment_received',
    LOW_STOCK_ALERT: 'low_stock_alert',
  }
}

export default API_CONFIG