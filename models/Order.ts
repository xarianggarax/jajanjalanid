import { Db, Collection } from 'mongodb'
import { OrderStatus } from '@/types/order'

export interface OrderDocument {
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

export class OrderModel {
  static collectionName = 'orders'

  static getCollection(db: Db): Collection<OrderDocument> {
    return db.collection<OrderDocument>(this.collectionName)
  }

  static validateOrder(order: Partial<OrderDocument>): void {
    if (order.customer_name && order.customer_name.length < 2) {
      throw new Error('Customer name must be at least 2 characters long')
    }

    if (order.delivery_method === 'diantar' && !order.delivery_address) {
      throw new Error('Delivery address is required for delivery orders')
    }

    if (order.delivery_method === 'diambil' && !order.pickup_time) {
      throw new Error('Pickup time is required for pickup orders')
    }
  }
}

export interface OrderItemDocument {
  id: string
  order_id: string
  menu_id: string
  menu_name: string
  qty: number
  price: number
}

export class OrderItemModel {
  static collectionName = 'order_items'

  static getCollection(db: Db): Collection<OrderItemDocument> {
    return db.collection<OrderItemDocument>(this.collectionName)
  }

  static validateOrderItem(item: Partial<OrderItemDocument>): void {
    if (item.qty !== undefined && item.qty <= 0) {
      throw new Error('Quantity must be greater than 0')
    }

    if (item.price !== undefined && item.price < 0) {
      throw new Error('Price cannot be negative')
    }
  }
}
