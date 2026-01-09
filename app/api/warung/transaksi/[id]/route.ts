import { NextRequest, NextResponse } from 'next/server'
import { OrderRepository } from '@/lib/db/orderRepository'
import { JWTService } from '@/lib/services/jwt'
import { OrderStatus } from '@/types/order'

export async function PATCH(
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

    const body = await req.json()
    const { status } = body

    if (!status) {
      return NextResponse.json(
        { success: false, error: 'Status is required' },
        { status: 400 }
      )
    }

    // Validate status value
    const validStatuses = ['pending', 'preparing', 'completed', 'cancelled']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Invalid status value' },
        { status: 400 }
      )
    }

    // Update order status
    const updated = await OrderRepository.updateStatus(id, status as OrderStatus)

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Order not found or not updated' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Status updated successfully',
    })
  } catch (error: any) {
    console.error('Error updating order status:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update status' },
      { status: 500 }
    )
  }
}
