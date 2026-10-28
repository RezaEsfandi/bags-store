import apiClient from './client'

export const authAPI = {
  sendOTP: (mobile: string) => apiClient.post('/auth/send-otp/', { mobile }),
  verifyOTP: (mobile: string, code: string) => apiClient.post('/auth/verify-otp/', { mobile, code }),
  getProfile: () => apiClient.get('/auth/profile/'),
  updateProfile: (data: unknown) => apiClient.patch('/auth/profile/', data),
  logout: (refresh: string, access?: string | null) => apiClient.post('/auth/logout/', { refresh }, access ? { headers: { Authorization: `Bearer ${access}` } } : undefined),
}

export const categoryAPI = {
  list: () => apiClient.get('/categories/'),
  get: (slug: string) => apiClient.get(`/categories/${slug}/`),
}

export const colorAPI = {
  list: () => apiClient.get('/colors/'),
}

export const sizeAPI = {
  list: () => apiClient.get('/sizes/'),
}

export const brandAPI = {
  list: () => apiClient.get('/brands/'),
  get: (slug: string) => apiClient.get(`/brands/${slug}/`),
}

export const productAPI = {
  list: (params?: Record<string, unknown>) => apiClient.get('/products/', { params }),
  get: (slug: string) => apiClient.get(`/products/${slug}/`),
  featured: () => apiClient.get('/products/featured/'),
  bestSellers: () => apiClient.get('/products/best_sellers/'),
  newArrivals: () => apiClient.get('/products/new_arrivals/'),
  similar: (slug: string) => apiClient.get(`/products/${slug}/similar/`),
}

export const cartAPI = {
  get: () => apiClient.get('/cart/'),
  addItem: (variantId: number, quantity: number) =>
    apiClient.post('/cart/', { variant_id: variantId, quantity }),
  updateItem: (itemId: number, quantity: number) =>
    apiClient.patch('/cart/update_item/', { item_id: itemId, quantity }),
  removeItem: (itemId: number) =>
    apiClient.delete('/cart/remove_item/', { params: { item_id: itemId } }),
  clear: () => apiClient.delete('/cart/clear/'),
}

export const addressAPI = {
  list: () => apiClient.get('/auth/addresses/'),
  create: (data: unknown) => apiClient.post('/auth/addresses/', data),
  update: (id: number, data: unknown) => apiClient.patch(`/auth/addresses/${id}/`, data),
  delete: (id: number) => apiClient.delete(`/auth/addresses/${id}/`),
}

export const orderAPI = {
  list: () => apiClient.get('/orders/'),
  get: (id: number) => apiClient.get(`/orders/${id}/`),
  create: (
    addressId: number,
    notes = '',
    options?: { couponCode?: string; shippingMethodId?: number | null },
  ) =>
    apiClient.post('/orders/create_order/', {
      address_id: addressId,
      notes,
      coupon_code: options?.couponCode || '',
      shipping_method_id: options?.shippingMethodId || null,
    }),
  cancel: (id: number) => apiClient.post(`/orders/${id}/cancel/`),
  updateAddress: (id: number, addressId: number) =>
    apiClient.patch(`/orders/${id}/update_address/`, { address_id: addressId }),
}

export const wishlistAPI = {
  list: () => apiClient.get('/wishlist/'),
  add: (productId: number) => apiClient.post('/wishlist/', { product_id: productId }),
  remove: (id: number) => apiClient.delete(`/wishlist/${id}/`),
}

export const couponAPI = {
  validate: (code: string, subtotal: number) =>
    apiClient.post('/coupons/validate/', { code, subtotal }),
}

export const shippingAPI = {
  list: () => apiClient.get('/shipping-methods/'),
}

export const publicSiteAPI = {
  subscribeNewsletter: (email: string) => apiClient.post('/auth/newsletter/', { email }),
  contact: (data: Record<string, unknown>) => apiClient.post('/auth/contact/', data),
}

export const reviewAPI = {
  list: (params?: Record<string, unknown>) => apiClient.get('/reviews/', { params }),
  myReviews: () => apiClient.get('/reviews/my_reviews/'),
  statistics: (productId: number) => apiClient.get('/reviews/statistics/', { params: { product: productId } }),
  create: (data: FormData | Record<string, unknown>) => apiClient.post('/reviews/', data),
  remove: (id: number) => apiClient.delete(`/reviews/${id}/`),
  markHelpful: (id: number) => apiClient.post(`/reviews/${id}/mark_helpful/`),
}

export const paymentAPI = {
  demoDetails: (authority: string) => apiClient.get('/payments/demo/', { params: { authority } }),
  demoConfirm: (authority: string, outcome: 'approved' | 'failed' | 'cancelled') =>
    apiClient.post('/payments/demo/', { authority, outcome }),
  initiate: (orderId: number, callbackUrl: string) =>
    apiClient.post('/payments/initiate/', { order_id: orderId, callback_url: callbackUrl }),
  verify: (authority: string) =>
    apiClient.post('/payments/verify/', { authority }),
}

export default apiClient
