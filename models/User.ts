import { ObjectId } from 'mongodb'
import { UserRole, UserStatus } from '@/types/user'

export interface UserDocument {
  _id?: ObjectId
  id: string
  name: string
  email: string
  phone?: string
  Password: string
  role: UserRole
  status: UserStatus
  warung_id?: string
  created_at: Date
  updated_at: Date
}

export class UserModel {
  private static COLLECTION_NAME = 'users'

  static async createIndexes(db: any) {
    const collection = db.collection(this.COLLECTION_NAME)
    
    // Create unique index for email
    await collection.createIndex({ email: 1 }, { unique: true })
    
    // Create index for id
    await collection.createIndex({ id: 1 }, { unique: true })
    
    // Create index for role
    await collection.createIndex({ role: 1 })
    
    // Create index for status
    await collection.createIndex({ status: 1 })
  }

  static getCollection(db: any) {
    return db.collection(this.COLLECTION_NAME)
  }

  static validateUser(user: Partial<UserDocument>): boolean {
    if (user.email && !this.isValidEmail(user.email)) {
      throw new Error('Invalid email format')
    }

    if (user.role && !Object.values(UserRole).includes(user.role)) {
      throw new Error('Invalid user role')
    }

    if (user.status && !Object.values(UserStatus).includes(user.status)) {
      throw new Error('Invalid user status')
    }

    return true
  }

  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }
}
