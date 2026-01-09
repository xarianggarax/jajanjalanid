import { ObjectId } from 'mongodb'
import { WarungCategory } from '@/types/warung'

export interface WarungDocument {
  _id?: ObjectId
  id: string
  owner_user_id: string
  name: string
  category?: WarungCategory
  description?: string
  address?: string
  village?: string
  lat?: number
  lng?: number
  open_hours?: string
  whatsapp_number?: string
  logo_url?: string
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export class WarungModel {
  private static COLLECTION_NAME = 'warungs'

  static async createIndexes(db: any) {
    const collection = db.collection(this.COLLECTION_NAME)
    
    // Create unique index for id
    await collection.createIndex({ id: 1 }, { unique: true })
    
    // Create index for owner_user_id
    await collection.createIndex({ owner_user_id: 1 })
    
    // Create index for is_active
    await collection.createIndex({ is_active: 1 })
  }

  static getCollection(db: any) {
    return db.collection(this.COLLECTION_NAME)
  }
}
