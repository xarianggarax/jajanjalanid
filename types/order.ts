export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PREPARING = 'preparing',
  READY = 'ready',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface Order {
  id: string
  customer_user_id: string | null
  customer_name: string
  warung_id: string
  note: string
  delivery_method: 'diantar' | 'diambil'
  delivery_address: string
  pickup_time: string
  status: OrderStatus
  order_date: Date
  created_at: Date
  updated_at: Date
}

export interface OrderItem {
  id?: string
  order_id: string
  menu_id: string
  menu_name: string
  qty: number
  price: number
}

export interface CreateOrderInput {
  customer_name: string
  warung_id: string
  note?: string
  delivery_method: 'diantar' | 'diambil'
  delivery_address?: string
  pickup_time?: string
  items: {
    menu_id: string
    menu_name: string
    qty: number
    price: number
  }[]
}

export interface OrderWithItems extends Order {
  items: OrderItem[]
}
