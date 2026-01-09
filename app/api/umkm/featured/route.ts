import { NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')

    // Get active warungs, limit to 4 for featured section
    const warungs = await db.collection('warungs')
      .find({ is_active: true })
      .limit(4)
      .toArray()

    // Transform data for frontend
    const featuredUmkm = warungs.map((warung: any) => ({
      id: warung.id,
      name: warung.name,
      category: warung.category || 'Lainnya',
      image: warung.logo_url || '/placeholder.svg'
    }))

    return NextResponse.json({
      success: true,
      data: featuredUmkm
    })
  } catch (error: any) {
    console.error('Error fetching featured UMKM:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch featured UMKM'
      },
      { status: 500 }
    )
  }
}
