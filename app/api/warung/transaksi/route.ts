import { NextRequest, NextResponse } from 'next/server'
import { OrderRepository } from '@/lib/db/orderRepository'
import { JWTService } from '@/lib/services/jwt'
import { WarungRepository } from '@/lib/db/warungRepository'
import { UserRepository } from '@/lib/db/userRepository'

export async function GET(req: NextRequest) {
  try {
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

    // Get warung_id from JWT payload or fetch from database
    let warung_id = (decoded as any).warung_id

    // If warung_id not in token, fetch from database
    if (!warung_id) {
      const user = await UserRepository.findById(decoded.userId)
      if (user && user.warung_id) {
        warung_id = user.warung_id
      } else {
        // Try to find warung by owner_user_id
        const warung = await WarungRepository.findByOwnerId(decoded.userId)
        if (warung) {
          warung_id = warung.id
        }
      }
    }

    if (!warung_id) {
      return NextResponse.json(
        { success: false, error: 'Warung ID not found. Please contact administrator.' },
        { status: 400 }
      )
    }

    // Get orders for this warung with their items
    const orders = await OrderRepository.findByWarungIdWithItems(warung_id)

    return NextResponse.json({
      success: true,
      data: orders,
    })
  } catch (error: any) {
    console.error('Error fetching warung transactions:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch transactions' },
      { status: 500 }
    )
  }
}
