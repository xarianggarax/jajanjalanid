
import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { JWTService } from '@/lib/services/jwt'

export async function GET(request: NextRequest) {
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

        const client = await clientPromise
        const db = client.db('JajanJalanId')

        // Aggregation pipeline for completed orders with totals
        const pipeline = [
            { $match: { status: 'completed' } },
            {
                $lookup: {
                    from: 'order_items',
                    localField: 'id',
                    foreignField: 'order_id',
                    as: 'items'
                }
            },
            {
                $unwind: '$items'
            },
            {
                $group: {
                    _id: '$id',
                    orderDate: { $first: '$created_at' },
                    warung_id: { $first: '$warung_id' },
                    orderTotal: { $sum: { $multiply: ['$items.price', '$items.qty'] } }
                }
            }
        ]

        const orderTotals = await db.collection('orders').aggregate(pipeline).toArray()

        // Chart Data (Last 7 Days)
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

        const chartDataMap = new Map()
        // Initialize last 7 days
        for (let i = 6; i >= 0; i--) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            const dateStr = d.toISOString().split('T')[0]
            chartDataMap.set(dateStr, 0)
        }

        orderTotals.forEach((order: any) => {
            const dateStr = new Date(order.orderDate).toISOString().split('T')[0]
            if (chartDataMap.has(dateStr)) {
                chartDataMap.set(dateStr, chartDataMap.get(dateStr) + order.orderTotal)
            }
        })

        const chartData = Array.from(chartDataMap).map(([date, revenue]) => ({ date, revenue }))

        // 3. Warung Data
        const warungs = await db.collection('warungs').find({}).toArray()
        const warungMap = new Map()

        warungs.forEach((w: any) => {
            warungMap.set(w.id, {
                id: w.id,
                name: w.name,
                totalPenjualan: 0,
                totalPesanan: 0,
                rating: 4.5 // Default rating as we don't have reviews yet
            })
        })

        orderTotals.forEach((order: any) => {
            if (warungMap.has(order.warung_id)) {
                const w = warungMap.get(order.warung_id)
                w.totalPenjualan += order.orderTotal
                w.totalPesanan += 1
            }
        })

        const warungData = Array.from(warungMap.values())

        return NextResponse.json({
            success: true,
            data: {
                chartData,
                warungData
            }
        })

    } catch (error: any) {
        console.error('Error fetching sales report:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}
