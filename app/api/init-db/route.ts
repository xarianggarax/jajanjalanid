import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { UserModel } from '@/models/User'
import { WarungModel } from '@/models/Warung'

export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')

    // Create indexes for users collection
    await UserModel.createIndexes(db)
    
    // Create indexes for warungs collection
    await WarungModel.createIndexes(db)

    return NextResponse.json({ 
      message: 'Database initialized successfully',
      collections: ['users', 'warungs']
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
