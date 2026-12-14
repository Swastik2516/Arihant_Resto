export interface CustomerData {
  _id: string;
  name: string;
  email: string;
  phone: string;
}

interface ApiError { error: string }

async function memberFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...options.headers,
    },
  });
  const text = await res.text();
  let data: T | ApiError;
  try { data = JSON.parse(text) as T | ApiError; }
  catch { throw new Error(`Server error (HTTP ${res.status})`); }
  if (!res.ok) throw new Error((data as ApiError).error ?? 'Request failed');
  return data as T;
}

export async function customerRegister(payload: {
  name: string; email: string; phone: string; password: string; confirmPassword: string;
}): Promise<CustomerData> {
  const d = await memberFetch<{ data: CustomerData }>('/api/public/auth/register', {
    method: 'POST', body: JSON.stringify(payload),
  });
  return d.data;
}

export async function customerLogin(email: string, password: string): Promise<CustomerData> {
  const d = await memberFetch<{ data: CustomerData }>('/api/public/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  });
  return d.data;
}

export async function customerLogout(): Promise<void> {
  await memberFetch('/api/public/auth/logout', { method: 'POST' });
}

export async function customerMe(): Promise<CustomerData> {
  const d = await memberFetch<{ data: CustomerData }>('/api/public/auth/me');
  return d.data;
}

export async function customerUpdateProfile(payload: { name?: string; phone?: string }): Promise<CustomerData> {
  const d = await memberFetch<{ data: CustomerData }>('/api/public/auth/profile', {
    method: 'PUT', body: JSON.stringify(payload),
  });
  return d.data;
}

export async function customerChangePassword(currentPassword: string, newPassword: string): Promise<void> {
  await memberFetch('/api/public/auth/change-password', {
    method: 'POST', body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function customerForgotPassword(email: string): Promise<{ message: string; resetToken?: string }> {
  const d = await memberFetch<{ data: { message: string; resetToken?: string } }>('/api/public/auth/forgot-password', {
    method: 'POST', body: JSON.stringify({ email }),
  });
  return d.data;
}

export async function customerResetPassword(token: string, newPassword: string): Promise<void> {
  await memberFetch('/api/public/auth/reset-password', {
    method: 'POST', body: JSON.stringify({ token, newPassword }),
  });
}

export async function customerDeleteAccount(password: string): Promise<void> {
  await memberFetch('/api/public/auth/account', {
    method: 'DELETE', body: JSON.stringify({ password }),
  });
}

export async function getPublicMenu(): Promise<{ categories: Category[]; items: MenuItem[] }> {
  const d = await memberFetch<{ data: { categories: Category[]; items: MenuItem[] } }>('/api/public/menu');
  return d.data;
}

export async function getRestaurantInfo(): Promise<RestaurantInfo> {
  const d = await memberFetch<{ data: RestaurantInfo }>('/api/public/restaurant');
  return d.data;
}

export async function getDeliveryQuote(latitude: number, longitude: number, subtotalPaise = 0): Promise<DeliveryQuote> {
  const d = await memberFetch<{ data: DeliveryQuote }>('/api/public/delivery/quote', {
    method: 'POST', body: JSON.stringify({ latitude, longitude, subtotalPaise }),
  });
  return d.data;
}

export async function getMyOrders(): Promise<OnlineOrder[]> {
  const d = await memberFetch<{ data: OnlineOrder[] }>('/api/public/orders/my');
  return d.data;
}

export async function getOrderById(id: string): Promise<OnlineOrder> {
  const d = await memberFetch<{ data: OnlineOrder }>(`/api/public/orders/${id}`);
  return d.data;
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<{ orderNumber: string; grandTotalPaise: number; _id: string }> {
  const d = await memberFetch<{ data: { orderNumber: string; grandTotalPaise: number; _id: string } }>('/api/public/orders', {
    method: 'POST', body: JSON.stringify(payload),
  });
  return d.data;
}

export async function cancelOrder(id: string, reason?: string): Promise<void> {
  await memberFetch(`/api/public/orders/${id}/cancel`, {
    method: 'POST', body: JSON.stringify({ reason }),
  });
}

export async function getAddresses(): Promise<DeliveryAddress[]> {
  const d = await memberFetch<{ data: DeliveryAddress[] }>('/api/public/addresses');
  return d.data;
}

export async function saveAddress(payload: Omit<DeliveryAddress, '_id' | 'customerId' | 'isActive' | 'createdAt' | 'updatedAt'>): Promise<DeliveryAddress> {
  const d = await memberFetch<{ data: DeliveryAddress }>('/api/public/addresses', {
    method: 'POST', body: JSON.stringify(payload),
  });
  return d.data;
}

export async function updateAddress(id: string, payload: Partial<DeliveryAddress>): Promise<DeliveryAddress> {
  const d = await memberFetch<{ data: DeliveryAddress }>(`/api/public/addresses/${id}`, {
    method: 'PUT', body: JSON.stringify(payload),
  });
  return d.data;
}

export async function deleteAddress(id: string): Promise<void> {
  await memberFetch(`/api/public/addresses/${id}`, { method: 'DELETE' });
}

export async function getNotifications(): Promise<Notification[]> {
  const d = await memberFetch<{ data: Notification[] }>('/api/public/notifications');
  return d.data;
}

export async function markNotificationsRead(): Promise<void> {
  await memberFetch('/api/public/notifications/read', { method: 'POST' });
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface Category { _id: string; name: string; displayOrder: number }
export interface MenuItem {
  _id: string; name: string; itemCode: string; pricePaise: number;
  halfPricePaise?: number; imageUrl?: string; isVegetarian: boolean;
  category: { _id: string; name: string };
  variants: { name: string; pricePaise: number }[];
  hasVariants: boolean;
}
export interface RestaurantInfo {
  restaurantName: string; tagline?: string; address?: string;
  phone1?: string; phone2?: string; logoUrl?: string;
  onlineOrderingEnabled: boolean; deliveryEnabled: boolean;
  takeawayEnabled: boolean; dineInOnlineEnabled: boolean;
  deliveryChargePaise: number; freeDeliveryAbovePaise: number;
  minimumOrderPaise: number;
  paymentMethodCOD: boolean; paymentMethodPayAtRestaurant: boolean; paymentMethodUPIOnDelivery: boolean;
}
export interface DeliveryAddress {
  _id: string; customerId: string; label?: string;
  recipientName: string; contactNumber: string; flatHouseNo: string;
  streetArea: string; landmark?: string; villageCity: string;
  district: string; state: string; pinCode: string;
  additionalInstructions?: string; latitude?: number; longitude?: number;
  googleMapsLink?: string; isDefault: boolean; isActive: boolean;
  createdAt: string; updatedAt: string;
}
export interface OnlineOrderItem {
  foodItemId: string; name: string; itemCode: string;
  variant: string; unitPricePaise: number; quantity: number; totalPaise: number;
}
export interface OnlineOrder {
  _id: string; orderNumber: string; customerId: string;
  customerName: string; customerPhone: string; orderType: string;
  items: OnlineOrderItem[]; deliveryAddress?: Partial<DeliveryAddress>;
  subtotalPaise: number; discountPaise: number; deliveryChargePaise: number;
  taxPaise: number; grandTotalPaise: number;
  paymentMethod: string; paymentStatus: string; status: string;
  rejectionReason?: string; cancellationReason?: string;
  placedAt: string; createdAt: string; updatedAt: string;
}
export interface PlaceOrderPayload {
  orderType: 'HOME_DELIVERY' | 'TAKEAWAY' | 'DINE_IN';
  paymentMethod: 'CASH_ON_DELIVERY' | 'PAY_AT_RESTAURANT' | 'UPI_ON_DELIVERY';
  items: { foodItemId: string; variant: string; quantity: number }[];
  deliveryAddress?: Omit<DeliveryAddress, '_id' | 'customerId' | 'isActive' | 'isDefault' | 'createdAt' | 'updatedAt'>;
}
export interface Notification {
  _id: string; customerId: string; onlineOrderId: string;
  orderNumber: string; type: string; title: string; message: string;
  isRead: boolean; createdAt: string;
}
export interface DeliveryQuote {
  distanceKm: number;
  durationMinutes: number;
  deliveryChargePaise: number;
  isFree: boolean;
  isOutOfRange: boolean;
  routingSource: string;
  pricingModel: string;
  error?: string;
}
