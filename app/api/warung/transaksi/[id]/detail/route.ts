import { NextRequest, NextResponse } from 'next/server'
import { OrderRepository } from '@/lib/db/orderRepository'
import { JWTService } from '@/lib/services/jwt'
import { WarungRepository } from '@/lib/db/warungRepository'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const token = authHeader.split(' ')[1]
    const decoded = JWTService.verifyAccessToken(token)

    if (!decoded || decoded.role !== 'warung') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      )
    }

    // Get order detail
    const order = await OrderRepository.findById(id)

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      )
    }

    // Get order items
    const items = await OrderRepository.getOrderItems(id)

    // Verify order belongs to this warung
    let warung_id = (decoded as any).warung_id

    if (!warung_id) {
      const warung = await WarungRepository.findByOwnerId(decoded.userId)
      if (warung) {
        warung_id = warung.id
      }
    }

    if (order.warung_id !== warung_id) {
      return NextResponse.json(
        { success: false, error: 'Access denied' },
        { status: 403 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        ...order,
        items,
      },
    })
  } catch (error: any) {
    console.error('Error fetching order detail:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch order detail' },
      { status: 500 }
    )
  }
}
