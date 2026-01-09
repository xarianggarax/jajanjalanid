import { Db, Collection } from 'mongodb'

export interface MenuDocument {
  id: string
  warung_id: string
  name: string
  description: string
  price: number
  image_url: string
  stock: number
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export class MenuModel {
  static collectionName = 'menus'

  static getCollection(db: Db): Collection<MenuDocument> {
    return db.collection<MenuDocument>(this.collectionName)
  }

  static validateMenu(menu: Partial<MenuDocument>): void {
    if (menu.name && menu.name.length < 3) {
      throw new Error('Menu name must be at least 3 characters long')
    }

    if (menu.price !== undefined && menu.price < 0) {
      throw new Error('Price cannot be negative')
    }

    if (menu.stock !== undefined && menu.stock < 0) {
      throw new Error('Stock cannot be negative')
    }
  }
}
