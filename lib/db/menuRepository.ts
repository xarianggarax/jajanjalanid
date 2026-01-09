import { v4 as uuidv4 } from 'uuid'
import clientPromise from '@/lib/mongodb'
import { MenuModel, MenuDocument } from '@/models/Menu'
import { Menu, CreateMenuInput, UpdateMenuInput } from '@/types/menu'

export class MenuRepository {
  private static async getCollection() {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    return MenuModel.getCollection(db)
  }

  static async create(input: CreateMenuInput): Promise<Menu> {
    const collection = await this.getCollection()

    const menuDocument: MenuDocument = {
      id: uuidv4(),
      warung_id: input.warung_id,
      name: input.name,
      description: input.description,
      price: input.price,
      image_url: input.image_url || '',
      stock: input.stock ?? 0,
      is_active: input.is_active ?? true,
      created_at: new Date(),
      updated_at: new Date(),
    }

    MenuModel.validateMenu(menuDocument)
    await collection.insertOne(menuDocument)

    const { _id, ...menu } = menuDocument as any
    return menu as Menu
  }

  static async findById(id: string): Promise<Menu | null> {
    const collection = await this.getCollection()
    const menuDoc = await collection.findOne({ id })

    if (!menuDoc) {
      return null
    }

    const { _id, ...menu } = menuDoc as any
    return menu as Menu
  }

  static async findByWarungId(warungId: string, filter: { is_active?: boolean } = {}): Promise<Menu[]> {
    const collection = await this.getCollection()
    const query: any = { warung_id: warungId }
    
    if (filter.is_active !== undefined) {
      query.is_active = filter.is_active
    }

    const menus = await collection.find(query).sort({ created_at: -1 }).toArray()

    return menus.map(({ _id, ...menu }) => menu as Menu)
  }

  static async update(id: string, input: UpdateMenuInput): Promise<boolean> {
    const collection = await this.getCollection()

    const updateData: any = {
      ...input,
      updated_at: new Date(),
    }

    MenuModel.validateMenu(updateData)

    const result = await collection.updateOne(
      { id },
      { $set: updateData }
    )

    return result.modifiedCount > 0
  }

  static async delete(id: string): Promise<boolean> {
    const collection = await this.getCollection()
    const result = await collection.deleteOne({ id })
    return result.deletedCount > 0
  }

  static async findAll(filter: { is_active?: boolean } = {}): Promise<Menu[]> {
    const collection = await this.getCollection()
    const query: any = {}
    
    if (filter.is_active !== undefined) {
      query.is_active = filter.is_active
    }

    const menus = await collection.find(query).sort({ created_at: -1 }).toArray()

    return menus.map(({ _id, ...menu }) => menu as Menu)
  }

  static async deleteByWarungId(warungId: string): Promise<number> {
    const collection = await this.getCollection()
    const result = await collection.deleteMany({ warung_id: warungId })
    return result.deletedCount || 0
  }
}
