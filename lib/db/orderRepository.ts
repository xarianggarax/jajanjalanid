import { v4 as uuidv4 } from 'uuid'
import clientPromise from '@/lib/mongodb'
import { OrderModel, OrderDocument, OrderItemModel, OrderItemDocument } from '@/models/Order'
import { Order, OrderItem, CreateOrderInput, OrderStatus } from '@/types/order'

export class OrderRepository {
  private static async getCollection() {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    return OrderModel.getCollection(db)
  }

  private static async getItemsCollection() {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    return OrderItemModel.getCollection(db)
  }

  static async create(input: CreateOrderInput): Promise<Order> {
    const collection = await this.getCollection()
    const itemsCollection = await this.getItemsCollection()

    const orderId = uuidv4()

    const orderDocument: OrderDocument = {
      id: orderId,
      customer_user_id: null,
      customer_name: input.customer_name,
      warung_id: input.warung_id,
      note: input.note || '',
      delivery_method: input.delivery_method,
      delivery_address: input.delivery_address || '',
      pickup_time: input.pickup_time || '',
      status: OrderStatus.PENDING,
      order_date: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    }

    OrderModel.validateOrder(orderDocument)
    await collection.insertOne(orderDocument)

    // Insert order items
    const orderItems: OrderItemDocument[] = input.items.map((item: any) => ({
      id: uuidv4(),
      order_id: orderId,
      menu_id: item.menu_id,
      menu_name: item.menu_name,
      qty: item.qty,
      price: item.price,
    }))

    if (orderItems.length > 0) {
      await itemsCollection.insertMany(orderItems)
    }

    const { _id, ...order } = orderDocument as any
    return order as Order
  }

  static async findById(id: string): Promise<Order | null> {
    const collection = await this.getCollection()
    const orderDoc = await collection.findOne({ id })

    if (!orderDoc) {
      return null
    }

    const { _id, ...order } = orderDoc as any
    return order as Order
  }

  static async findByWarungId(warungId: string): Promise<Order[]> {
    const collection = await this.getCollection()
    const orders = await collection.find({ warung_id: warungId }).sort({ created_at: -1 }).toArray()

    return orders.map(({ _id, ...order }) => order as Order)
  }

  static async findByWarungIdWithItems(warungId: string): Promise<any[]> {
    const collection = await this.getCollection()
    const itemsCollection = await this.getItemsCollection()
    
    const orders = await collection.find({ warung_id: warungId }).sort({ created_at: -1 }).toArray()
    
    const ordersWithItems = await Promise.all(
      orders.map(async (order) => {
        const items = await itemsCollection.find({ order_id: order.id }).toArray()
        const { _id, ...orderData } = order as any
        return {
          ...orderData,
          items: items.map(({ _id, ...item }) => item)
        }
      })
    )

    return ordersWithItems
  }

  static async updateStatus(id: string, status: OrderStatus): Promise<boolean> {
    const collection = await this.getCollection()

    const result = await collection.updateOne(
      { id },
      { 
        $set: { 
          status,
          updated_at: new Date() 
        } 
      }
    )

    return result.modifiedCount > 0
  }

  static async getOrderItems(orderId: string): Promise<OrderItem[]> {
    const itemsCollection = await this.getItemsCollection()
    const items = await itemsCollection.find({ order_id: orderId }).toArray()

    return items.map(({ _id, ...item }) => item as OrderItem)
  }
}
