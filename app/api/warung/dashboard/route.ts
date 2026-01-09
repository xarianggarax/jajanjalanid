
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

        if (!decoded || decoded.role !== 'warung') {
            return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
        }

        const client = await clientPromise
        const db = client.db('JajanJalanId')

        let warungId = null;
        const warung = await db.collection('warungs').findOne({ owner_user_id: (decoded as any).id })
        if (!warung) {
            return NextResponse.json({ success: false, error: 'Warung not found for this user' }, { status: 404 })
        }
        warungId = warung.id

        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
        sevenDaysAgo.setHours(0, 0, 0, 0)

        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)

        const [
            totalOrders,
            ordersToday,
            ,
            chartDataRaw,
            topMenusRaw
        ] = await Promise.all([
            db.collection('orders').countDocuments({ warung_id: warungId }),
            db.collection('orders').countDocuments({ warung_id: warungId, created_at: { $gte: todayStart } }),
            db.collection('orders').find({ warung_id: warungId, status: 'completed' }).toArray(),

            // Chart Data: Last 7 days sales and count
            db.collection('orders').aggregate([
                {
                    $match: {
                        warung_id: warungId,
                        created_at: { $gte: sevenDaysAgo }
                    }
                },
                {
                    $lookup: {
                        from: 'order_items',
                        localField: 'id',
                        foreignField: 'order_id',
                        as: 'items'
                    }
                },
                {
                    $project: {
                        date: { $dateToString: { format: "%Y-%m-%d", date: "$created_at" } },
                        status: "$status",
                        items: 1
                    }
                },
                {
                    $unwind: { path: "$items", preserveNullAndEmptyArrays: true }
                },
                {
                    $group: {
                        _id: {
                            orderId: "$_id",
                            date: "$date",
                            status: "$status"
                        },
                        orderTotal: { $sum: { $multiply: ["$items.price", "$items.qty"] } }
                    }
                },
                {
                    $group: {
                        _id: "$_id.date",
                        penjualan: {
                            $sum: {
                                $cond: [{ $eq: ["$_id.status", "completed"] }, "$orderTotal", 0]
                            }
                        },
                        pesanan: { $sum: 1 }
                    }
                },
                { $sort: { _id: 1 } }
            ]).toArray(),

            // Top Menus
            db.collection('order_items').aggregate([
                {
                    $lookup: {
                        from: 'orders',
                        localField: 'order_id',
                        foreignField: 'id',
                        as: 'order'
                    }
                },
                { $unwind: "$order" },
                {
                    $match: {
                        "order.warung_id": warungId
                    }
                },
                {
                    $group: {
                        _id: "$menu_name",
                        terjual: { $sum: "$qty" }
                    }
                },
                { $sort: { terjual: -1 } },
                { $limit: 5 }
            ]).toArray()
        ])

        // Total Revenue aggregation

        // Aggregation for Total Revenue of ALL time
        const totalRevenueResult = await db.collection('orders').aggregate([
            { $match: { warung_id: warungId, status: 'completed' } },
            {
                $lookup: { from: 'order_items', localField: 'id', foreignField: 'order_id', as: 'items' }
            },
            { $unwind: "$items" },
            {
                $group: {
                    _id: null,
                    total: { $sum: { $multiply: ["$items.price", "$items.qty"] } }
                }
            }
        ]).toArray()
        const totalRevenue = totalRevenueResult.length > 0 ? totalRevenueResult[0].total : 0;

        // Fill chart data for all 7 days
        const chartDataMap = new Map()
        for (let i = 6; i >= 0; i--) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            const dateStr = d.toISOString().split('T')[0]
            chartDataMap.set(dateStr, { penjualan: 0, pesanan: 0 })
        }

        chartDataRaw.forEach((item: any) => {
            if (chartDataMap.has(item._id)) {
                chartDataMap.set(item._id, { penjualan: item.penjualan, pesanan: item.pesanan })
            }
        })

        const chartData = Array.from(chartDataMap).map(([date, val]) => ({
            date,
            penjualan: val.penjualan,
            pesanan: val.pesanan
        }))

        return NextResponse.json({
            success: true,
            data: {
                stats: {
                    totalRevenue,
                    totalOrders,
                    todaysOrders: ordersToday,
                    rating: 4.5 // Placeholder until review system is active
                },
                chartData,
                topMenus: topMenusRaw.map((m: any) => ({ name: m._id, terjual: m.terjual, rating: 4.8 }))
            }
        })

    } catch (error: any) {
        console.error('Error fetching warung dashboard:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}
