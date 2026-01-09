import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'

export async function DELETE(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    const collection = db.collection('users')

    const result = await collection.deleteMany({})

    return NextResponse.json({
      success: true,
      message: 'All users deleted',
      deletedCount: result.deletedCount,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
