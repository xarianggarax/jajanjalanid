import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { JWTService } from '@/lib/services/jwt'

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

    if (!decoded || decoded.role !== 'warung') {
      return NextResponse.json(
        { success: false, error: 'Forbidden' },
        { status: 403 }
      )
    }

    const client = await clientPromise
    const db = client.db('JajanJalanId')

    // Get warung by user_id
    const warung = await db.collection('warungs').findOne({ owner_user_id: decoded.userId })
    
    if (!warung) {
      return NextResponse.json(
        { success: false, error: 'Warung not found' },
        { status: 404 }
      )
    }

    // Get date range from query params (default: last 7 days)
    const searchParams = request.nextUrl.searchParams
    const dateRange = searchParams.get('range') || '7days'
    
    const now = new Date()
    let startDate = new Date()
    
    switch(dateRange) {
      case '7days':
        startDate.setDate(now.getDate() - 7)
        break
      case '30days':
        startDate.setDate(now.getDate() - 30)
        break
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      default:
        startDate.setDate(now.getDate() - 7)
    }

    // Fetch orders for this warung
    const orders = await db.collection('orders')
      .find({ 
        warung_id: warung.id,
        created_at: { $gte: startDate }
      })
      .sort({ created_at: 1 })
      .toArray()

    // Fetch all order items for these orders
    const orderIds = orders.map((o: any) => o.id)
    const allOrderItems = await db.collection('order_items')
      .find({ order_id: { $in: orderIds } })
      .toArray()

    // Create a map of order_id to total price
    const orderTotals = new Map<string, number>()
    allOrderItems.forEach((item: any) => {
      const currentTotal = orderTotals.get(item.order_id) || 0
      orderTotals.set(item.order_id, currentTotal + (item.price * item.qty))
    })

    // Calculate daily sales trend
    const dailySales = new Map<string, { date: string, penjualan: number, count: number }>()
    
    orders.forEach((order: any) => {
      const dateKey = new Date(order.created_at).toLocaleDateString('id-ID', { 
        day: 'numeric', 
        month: 'short' 
      })
      
      if (!dailySales.has(dateKey)) {
        dailySales.set(dateKey, { date: dateKey, penjualan: 0, count: 0 })
      }
      
      const current = dailySales.get(dateKey)!
      // Get total from calculated order totals instead of order.total_price
      current.penjualan += orderTotals.get(order.id) || 0
      current.count += 1
    })

    const salesTrendData = Array.from(dailySales.values())

    // Calculate menu sales distribution from already fetched order items
    const menuSales = new Map<string, number>()
    let totalItems = 0

    allOrderItems.forEach((item: any) => {
      const currentCount = menuSales.get(item.menu_name) || 0
      menuSales.set(item.menu_name, currentCount + (item.qty || item.quantity || 1))
      totalItems += (item.qty || item.quantity || 1)
    })

    const menuSalesData = Array.from(menuSales.entries())
      .map(([name, count]) => ({
        name,
        value: totalItems > 0 ? Math.round((count / totalItems) * 100) : 0,
        count
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5) // Top 5 menu items

    // Calculate summary stats using orderTotals map
    const totalPenjualan = Array.from(orderTotals.values()).reduce((sum, total) => sum + total, 0)
    const totalPesanan = orders.length
    const completedOrders = orders.filter((order: any) => 
      order.status === 'selesai' || order.status === 'completed'
    ).length
    const avgPerDay = salesTrendData.length > 0 ? totalPenjualan / salesTrendData.length : 0

    // Calculate monthly comparison (current vs previous month)
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

    const currentMonthOrders = await db.collection('orders')
      .find({ 
        warung_id: warung.id,
        created_at: { $gte: currentMonth }
      })
      .toArray()

    const previousMonthOrders = await db.collection('orders')
      .find({ 
        warung_id: warung.id,
        created_at: { $gte: previousMonth, $lte: previousMonthEnd }
      })
      .toArray()

    // Calculate totals from order_items for monthly comparison
    const currentMonthOrderIds = currentMonthOrders.map((o: any) => o.id)
    const previousMonthOrderIds = previousMonthOrders.map((o: any) => o.id)

    const currentMonthItems = await db.collection('order_items')
      .find({ order_id: { $in: currentMonthOrderIds } })
      .toArray()
    
    const previousMonthItems = await db.collection('order_items')
      .find({ order_id: { $in: previousMonthOrderIds } })
      .toArray()

    const currentMonthTotal = currentMonthItems.reduce((sum, item: any) => 
      sum + (item.price * (item.qty || item.quantity || 1)), 0)
    const previousMonthTotal = previousMonthItems.reduce((sum, item: any) => 
      sum + (item.price * (item.qty || item.quantity || 1)), 0)

    const monthlyData = [
      {
        month: previousMonth.toLocaleDateString('id-ID', { month: 'long' }),
        penjualan: previousMonthTotal,
        pesanan: previousMonthOrders.length
      },
      {
        month: currentMonth.toLocaleDateString('id-ID', { month: 'long' }),
        penjualan: currentMonthTotal,
        pesanan: currentMonthOrders.length
      }
    ]

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalPenjualan,
          avgPerDay,
          totalPesanan,
          completedOrders,
          completionRate: totalPesanan > 0 ? Math.round((completedOrders / totalPesanan) * 100) : 0
        },
        salesTrend: salesTrendData,
        menuSales: menuSalesData,
        monthlyComparison: monthlyData
      }
    })

  } catch (error: any) {
    console.error('Error fetching sales report:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch sales report'
      },
      { status: 500 }
    )
  }
}
