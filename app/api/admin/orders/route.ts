
import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { JWTService } from '@/lib/services/jwt'
import { OrderRepository } from '@/lib/db/orderRepository'
import { OrderStatus } from '@/types/order'

export async function GET(request: NextRequest) {
    try {
        // Verify JWT token
        const authHeader = request.headers.get('authorization')
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const token = authHeader.split(' ')[1]
        const decoded = JWTService.verifyAccessToken(token)

        if (!decoded || decoded.role !== 'admin') {
            return NextResponse.json(
                { success: false, error: 'Forbidden - Admin only' },
                { status: 403 }
            )
        }

        const client = await clientPromise
        const db = client.db('JajanJalanId')

        // Fetch all orders sorted by date desc
        const orders = await db.collection('orders').find({}).sort({ created_at: -1 }).toArray()

        // Enrich orders with warung name and items
        const enrichedOrders = await Promise.all(orders.map(async (order) => {
            const warung = await db.collection('warungs').findOne({ id: order.warung_id })
            const items = await db.collection('order_items').find({ order_id: order.id }).toArray()

            let total = 0
            items.forEach((item: any) => {
                total += (item.price * item.qty)
            })

            return {
                id: order.id,
                warung: warung ? warung.name : 'Unknown Warung',
                customer: order.customer_name,
                total: total,
                status: order.status,
                date: new Date(order.created_at).toISOString().split('T')[0],
                items: items // Include items if needed for detail view later
            }
        }))

        return NextResponse.json({
            success: true,
            data: enrichedOrders
        })

    } catch (error: any) {
        console.error('Error fetching admin orders:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to fetch orders'
            },
            { status: 500 }
        )
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const authHeader = request.headers.get('authorization')
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
        }
        const token = authHeader.split(' ')[1]
        const decoded = JWTService.verifyAccessToken(token)
        if (!decoded || decoded.role !== 'admin') {
            return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const { id, status } = body

        if (!id || !status) {
            return NextResponse.json({ success: false, error: 'Missing id or status' }, { status: 400 })
        }

        const success = await OrderRepository.updateStatus(id, status as OrderStatus)

        if (!success) {
            return NextResponse.json({ success: false, error: 'Failed to update status' }, { status: 500 })
        }

        return NextResponse.json({ success: true, message: 'Status updated' })

    } catch (error: any) {
        console.error('Error updating order status:', error)
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        )
    }
}