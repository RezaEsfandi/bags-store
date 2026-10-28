// Django REST API Data Provider
// This provides a standardized interface for managing data from Django backend

import { apiClient } from './api'

export interface DataProvider {
  getList: (resource: string, params: any) => Promise<any>
  getOne: (resource: string, params: any) => Promise<any>
  getMany: (resource: string, params: any) => Promise<any>
  create: (resource: string, params: any) => Promise<any>
  update: (resource: string, params: any) => Promise<any>
  updateMany: (resource: string, params: any) => Promise<any>
  delete: (resource: string, params: any) => Promise<any>
  deleteMany: (resource: string, params: any) => Promise<any>
}

export const djangoDataProvider: DataProvider = {
  // Get paginated list of resources
  getList: async (resource: string, params: any) => {
    const { page, perPage, sort, order, filter } = params
    
    const queryParams: any = {
      page: page || 1,
      page_size: perPage || 10,
    }
    
    // Handle sorting
    if (sort) {
      queryParams.ordering = order === 'DESC' ? `-${sort}` : sort
    }
    
    // Handle filters
    if (filter) {
      Object.keys(filter).forEach(key => {
        if (filter[key] !== undefined && filter[key] !== '') {
          queryParams[key] = filter[key]
        }
      })
    }
    
    const response = await apiClient.get(`/${resource}/`, { params: queryParams })
    
    return {
      data: response.data.results || response.data,
      total: response.data.count || response.data.length || 0,
    }
  },

  // Get single resource
  getOne: async (resource: string, params: any) => {
    const response = await apiClient.get(`/${resource}/${params.id}/`)
    return { data: response.data }
  },

  // Get multiple resources by IDs
  getMany: async (resource: string, params: any) => {
    const { ids } = params
    const promises = ids.map((id: number) => apiClient.get(`/${resource}/${id}/`))
    const responses = await Promise.all(promises)
    return { data: responses.map(response => response.data) }
  },

  // Create new resource
  create: async (resource: string, params: any) => {
    const response = await apiClient.post(`/${resource}/`, params.data)
    return { data: response.data }
  },

  // Update single resource
  update: async (resource: string, params: any) => {
    const response = await apiClient.put(`/${resource}/${params.id}/`, params.data)
    return { data: response.data }
  },

  // Update multiple resources
  updateMany: async (resource: string, params: any) => {
    const { ids, data } = params
    const promises = ids.map((id: number) => 
      apiClient.put(`/${resource}/${id}/`, data)
    )
    const responses = await Promise.all(promises)
    return { data: responses.map(response => response.data) }
  },

  // Delete single resource
  delete: async (resource: string, params: any) => {
    await apiClient.delete(`/${resource}/${params.id}/`)
    return { data: params.previousData }
  },

  // Delete multiple resources
  deleteMany: async (resource: string, params: any) => {
    const { ids } = params
    const promises = ids.map((id: number) => apiClient.delete(`/${resource}/${id}/`))
    await Promise.all(promises)
    return { data: ids }
  },
}

// Resource-specific data providers with Django model awareness
export const resourceProviders = {
  // Products with inventory management
  products: {
    ...djangoDataProvider,
    
    // Get product with variants
    getWithVariants: async (id: number) => {
      const [product, variants] = await Promise.all([
        apiClient.get(`/products/${id}/`),
        apiClient.get(`/products/${id}/variants/`)
      ])
      
      return {
        ...product.data,
        variants: variants.data
      }
    },
    
    // Update inventory for specific variant
    updateInventory: async (productId: number, variantId: number, inventory: any) => {
      const response = await apiClient.patch(`/products/${productId}/variants/${variantId}/`, {
        stock: inventory.stock,
        size: inventory.size,
        color: inventory.color
      })
      return response.data
    },
    
    // Get low stock products
    getLowStock: async (threshold: number = 10) => {
      const response = await apiClient.get(`/products/?stock_lt=${threshold}`)
      return {
        data: response.data.results || [],
        total: response.data.count || 0
      }
    }
  },

  // Orders with status management
  orders: {
    ...djangoDataProvider,
    
    // Update order status
    updateStatus: async (orderId: number, status: string, trackingCode?: string) => {
      const updateData: any = { status }
      if (trackingCode) {
        updateData.tracking_code = trackingCode
      }
      
      const response = await apiClient.patch(`/orders/${orderId}/`, updateData)
      return response.data
    },
    
    // Get orders by status
    getByStatus: async (status: string, page: number = 1, pageSize: number = 20) => {
      const response = await apiClient.get(`/orders/`, {
        params: {
          status,
          page,
          page_size: pageSize,
          ordering: '-created_at'
        }
      })
      
      return {
        data: response.data.results || [],
        total: response.data.count || 0
      }
    },
    
    // Get order analytics
    getAnalytics: async (startDate?: string, endDate?: string) => {
      const params: any = {}
      if (startDate) params.start_date = startDate
      if (endDate) params.end_date = endDate
      
      const response = await apiClient.get('/orders/analytics/', { params })
      return response.data
    }
  },

  // Payments with ZarinPal integration
  payments: {
    ...djangoDataProvider,
    
    // Verify ZarinPal payment
    verifyZarinPal: async (authority: string, orderId: number) => {
      const response = await apiClient.post('/payments/zarinpal/verify/', {
        authority,
        order_id: orderId
      })
      return response.data
    },
    
    // Get payment analytics
    getAnalytics: async (startDate?: string, endDate?: string) => {
      const params: any = {}
      if (startDate) params.start_date = startDate
      if (endDate) params.end_date = endDate
      
      const response = await apiClient.get('/payments/analytics/', { params })
      return response.data
    }
  }
}

export default djangoDataProvider