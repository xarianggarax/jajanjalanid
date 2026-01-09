import { ObjectId } from 'mongodb'
import clientPromise from '@/lib/mongodb'
import { UserDocument, UserModel } from '@/models/User'
import { CreateUserInput, UpdateUserInput, UserStatus } from '@/types/user'
import { v4 as uuidv4 } from 'uuid'

export class UserRepository {
  private static async getCollection() {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    return UserModel.getCollection(db)
  }

  static async findById(id: string): Promise<UserDocument | null> {
    const collection = await this.getCollection()
    return await collection.findOne({ id })
  }

  static async findByEmail(email: string): Promise<UserDocument | null> {
    const collection = await this.getCollection()
    return await collection.findOne({ email })
  }

  static async findAll(filter: Partial<UserDocument> = {}): Promise<UserDocument[]> {
    const collection = await this.getCollection()
    return await collection.find(filter).toArray()
  }

  static async create(input: CreateUserInput): Promise<UserDocument> {
    const collection = await this.getCollection()

    // Check if email already exists
    const existingUser = await this.findByEmail(input.email)
    if (existingUser) {
      throw new Error('Email already exists')
    }

    const now = new Date()
    const userDoc: UserDocument = {
      id: uuidv4(),
      name: input.name,
      email: input.email,
      phone: input.phone,
      Password: input.password, // Password should already be hashed
      role: input.role,
      status: input.status || UserStatus.ACTIVE,
      created_at: now,
      updated_at: now,
    }

    UserModel.validateUser(userDoc)

    const result = await collection.insertOne(userDoc)
    return { ...userDoc, _id: result.insertedId }
  }

  static async update(id: string, input: UpdateUserInput): Promise<UserDocument | null> {
    const collection = await this.getCollection()

    // If email is being updated, check if it already exists
    if (input.email) {
      const existingUser = await this.findByEmail(input.email)
      if (existingUser && existingUser.id !== id) {
        throw new Error('Email already exists')
      }
    }

    const updateData: any = {
      ...input,
      updated_at: new Date(),
    }

    // If password is provided, hash it (in real app)
    if (input.password) {
      updateData.Password = input.password
      delete updateData.password
    }

    UserModel.validateUser(updateData)

    const result = await collection.findOneAndUpdate(
      { id },
      { $set: updateData },
      { returnDocument: 'after' }
    )

    return result
  }

  static async delete(id: string): Promise<boolean> {
    const collection = await this.getCollection()
    const result = await collection.deleteOne({ id })
    return result.deletedCount > 0
  }

  static async updateStatus(id: string, status: UserStatus): Promise<UserDocument | null> {
    return await this.update(id, { status })
  }

  static async countByRole(role: string): Promise<number> {
    const collection = await this.getCollection()
    return await collection.countDocuments({ role })
  }

  static async countByStatus(status: string): Promise<number> {
    const collection = await this.getCollection()
    return await collection.countDocuments({ status })
  }
}
