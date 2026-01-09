import { NextRequest, NextResponse } from 'next/server'
import { UserRepository } from '@/lib/db/userRepository'
import clientPromise from '@/lib/mongodb'

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    if (!role) {
      return NextResponse.json({ error: 'Role parameter is required' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db('JajanJalanId')
    const collection = db.collection('users')

    const result = await collection.deleteMany({ role })

    return NextResponse.json({
      message: `Users with role '${role}' deleted successfully`,
      deletedCount: result.deletedCount,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
