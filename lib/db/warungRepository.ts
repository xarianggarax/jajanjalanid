import { v4 as uuidv4 } from 'uuid'
import clientPromise from '@/lib/mongodb'
import { WarungModel, WarungDocument } from '@/models/Warung'
import { Warung, CreateWarungInput, UpdateWarungInput } from '@/types/warung'

export class WarungRepository {
  private static async getCollection() {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    return WarungModel.getCollection(db)
  }

  static async create(input: CreateWarungInput): Promise<Warung> {
    const collection = await this.getCollection()

    const warungDocument: WarungDocument = {
      id: uuidv4(),
      owner_user_id: input.owner_user_id,
      name: input.name,
      category: input.category,
      description: input.description,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      open_hours: input.open_hours,
      whatsapp_number: input.whatsapp_number,
      logo_url: input.logo_url,
      is_active: input.is_active ?? true,
      created_at: new Date(),
      updated_at: new Date(),
    }

    await collection.insertOne(warungDocument)

    const { _id, ...warung } = warungDocument
    return warung as Warung
  }

  static async findById(id: string): Promise<Warung | null> {
    const collection = await this.getCollection()
    const warungDoc = await collection.findOne({ id })

    if (!warungDoc) {
      return null
    }

    const { _id, ...warung } = warungDoc
    return warung as Warung
  }

  static async findByOwnerId(ownerId: string): Promise<Warung | null> {
    const collection = await this.getCollection()
    const warungDoc = await collection.findOne({ owner_user_id: ownerId })

    if (!warungDoc) {
      return null
    }

    const { _id, ...warung } = warungDoc
    return warung as Warung
  }

  static async update(id: string, input: UpdateWarungInput): Promise<boolean> {
    const collection = await this.getCollection()

    const updateData: any = {
      ...input,
      updated_at: new Date(),
    }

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

  static async findAll(filter: { is_active?: boolean } = {}): Promise<Warung[]> {
    const collection = await this.getCollection()
    const warungs = await collection.find(filter).toArray()

    return warungs.map(({ _id, ...warung }: any) => warung as Warung)
  }
}
