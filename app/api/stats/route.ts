import { NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'

export async function GET() {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')

    // Count UMKM (warungs) - count all warungs
    const umkmCount = await db.collection('warungs').countDocuments()

    // Count total orders
    const ordersCount = await db.collection('orders').countDocuments()

    // Count laporan jalan - for now return 0 as requested (nanti dulu)
    const laporanCount = 0

    return NextResponse.json({
      success: true,
      data: {
        umkm: umkmCount,
        orders: ordersCount,
        laporanJalan: laporanCount
      }
    })
  } catch (error: any) {
    console.error('Error fetching stats:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch statistics'
      },
      { status: 500 }
    )
  }
}
