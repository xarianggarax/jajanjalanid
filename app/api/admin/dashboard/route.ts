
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

        const [
            totalWarung,
            totalMenu,
            totalOrders,
            totalReports,
            recentOrders,
            recentReports,
            ordersByDate,
            reportStatus
        ] = await Promise.all([
            db.collection('warungs').countDocuments(),
            db.collection('menus').countDocuments(),
            db.collection('orders').countDocuments(),
            db.collection('reports').countDocuments(),
            db.collection('orders').find().sort({ created_at: -1 }).limit(5).toArray(),
            db.collection('reports').find().sort({ created_at: -1 }).limit(5).toArray(),
            // Chart Data: Orders last 7 days
            db.collection('orders').aggregate([
                {
                    $match: {
                        created_at: {
                            $gte: new Date(new Date().setDate(new Date().getDate() - 7))
                        }
                    }
                },
                {
                    $group: {
                        _id: { $dateToString: { format: "%Y-%m-%d", date: "$created_at" } },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { _id: 1 } }
            ]).toArray(),
            // Chart Data: Report Status
            db.collection('reports').aggregate([
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]).toArray()
        ])

        // Enrich recent orders with warung name if possible, but basic info is ok for now. 
        // Wait, recentOrders has warung_id, we need warung_name? 
        // Order document SHOULD ideally have it or we fetch it. 
        // Checking OrderRepository (from previous steps), OrderDocument doesn't seem to store warung_name directly on creation (it fetches).
        // But `recentOrders` in dashboard UI shows "Warung ...".
        // I should populate it.

        const enrichedRecentOrders = await Promise.all(recentOrders.map(async (order) => {
            const warung = await db.collection('warungs').findOne({ id: order.warung_id })
            return {
                ...order,
                warung: warung ? warung.name : 'Unknown Warung'
            }
        }))

        return NextResponse.json({
            success: true,
            data: {
                stats: {
                    totalWarung,
                    totalMenu,
                    totalOrders,
                    totalReports
                },
                recentOrders: enrichedRecentOrders,
                recentReports,
                charts: {
                    ordersByDate,
                    reportStatus
                }
            }
        })

    } catch (error: any) {
        console.error('Error fetching dashboard stats:', error)
        return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
}
