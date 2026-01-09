"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"
import { AuthClient } from "@/lib/utils/auth-client"
import { useToast } from "@/hooks/use-toast"

interface OrderItem {
  id: string
  order_id: string
  menu_id: string
  menu_name: string
  qty: number
  price: number
}

interface Order {
  id: string
  customer_user_id: string | null
  customer_name: string
  warung_id: string
  note: string
  delivery_method: 'diantar' | 'diambil'
  delivery_address: string
  pickup_time: string
  status: string
  created_at: string
  updated_at: string
  items: OrderItem[]
}

function TransaksiContent() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("Semua")
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getToken()
      
      if (!token) {
        toast({
          title: "Error",
          description: "Token tidak ditemukan",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/warung/transaksi', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Gagal mengambil data transaksi')
      }

      setOrders(result.data)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal mengambil data transaksi",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const token = AuthClient.getToken()
      
      if (!token) {
        toast({
          title: "Error",
          description: "Token tidak ditemukan",
          variant: "destructive",
        })
        return
      }

      const response = await fetch(`/api/warung/transaksi/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Gagal mengubah status')
      }

      toast({
        title: "Berhasil",
        description: "Status pesanan berhasil diubah",
      })

      // Refresh data
      fetchTransactions()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal mengubah status",
        variant: "destructive",
      })
    }
  }

  const filtered = orders.filter((order) => {
    const matchSearch =
      order.id.toLowerCase().includes(search.toLowerCase()) || 
      order.customer_name.toLowerCase().includes(search.toLowerCase())
    
    // Map Indonesian labels to database status values
    const statusMapping: Record<string, string> = {
      'Semua': 'all',
      'Pending': 'pending',
      'Dikonfirmasi': 'confirmed',
      'Diproses': 'preparing',
      'Siap': 'ready',
      'Selesai': 'completed',
      'Dibatalkan': 'cancelled',
    }
    
    const dbStatus = statusMapping[statusFilter] || statusFilter.toLowerCase()
    const matchStatus = statusFilter === "Semua" || order.status === dbStatus
    
    return matchSearch && matchStatus
  }).sort((a, b) => {
    // Sort by order_date descending (newest first)
    return new Date(b.order_date).getTime() - new Date(a.order_date).getTime()
  })

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    
    return `${day}:${month}:${year}; ${hours}:${minutes}:${seconds}`
  }

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: 'Pending',
      confirmed: 'Dikonfirmasi',
      preparing: 'Diproses',
      ready: 'Siap',
      completed: 'Selesai',
      cancelled: 'Dibatalkan',
    }
    return statusMap[status] || status
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-700'
      case 'preparing':
      case 'ready':
        return 'bg-blue-100 text-blue-700'
      case 'cancelled':
        return 'bg-red-100 text-red-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold mb-2">Transaksi</h2>
        <p className="text-muted-foreground">Kelola dan pantau semua pesanan pelanggan Anda</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Cari berdasarkan ID pesanan atau nama customer..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg bg-background text-foreground hover:bg-muted transition-colors"
        >
          <option>Semua</option>
          <option>Pending</option>
          <option>Diproses</option>
          <option>Selesai</option>
          <option>Dibatalkan</option>
        </select>
      </div>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle>Daftar Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {orders.length === 0 ? 'Belum ada transaksi' : 'Tidak ada transaksi yang sesuai filter'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3 font-semibold">ID Pesanan</th>
                    <th className="text-left p-3 font-semibold">Customer</th>
                    <th className="text-left p-3 font-semibold">Item</th>
                    <th className="text-right p-3 font-semibold">Total</th>
                    <th className="text-center p-3 font-semibold">Status</th>
                    <th className="text-left p-3 font-semibold">Tanggal</th>
                    <th className="text-center p-3 font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const total = order.items.reduce((sum, item) => sum + (item.price * item.qty), 0)
                    const itemsText = order.items.map(item => `${item.menu_name} x${item.qty}`).join(', ')
                    
                    return (
                      <tr key={order.id} className="border-b hover:bg-muted/50">
                        <td className="p-3 font-medium text-xs">{order.id.slice(0, 8)}</td>
                        <td className="p-3">{order.customer_name}</td>
                        <td className="p-3 text-xs text-muted-foreground max-w-xs truncate">{itemsText}</td>
                        <td className="p-3 text-right font-medium">{formatCurrency(total)}</td>
                        <td className="p-3 text-center">
                          {order.status === 'completed' ? (
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(order.status)}`}>
                              {getStatusLabel(order.status)}
                            </span>
                          ) : (
                            <select
                              value={order.status}
                              onChange={(e) => handleStatusChange(order.id, e.target.value)}
                              className={`text-xs px-2 py-1 rounded-full font-medium border-0 cursor-pointer ${getStatusColor(order.status)}`}
                            >
                              <option value="pending">Pending</option>
                              <option value="preparing">Diproses</option>
                              <option value="completed">Selesai</option>
                              <option value="cancelled">Dibatalkan</option>
                            </select>
                          )}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">{formatDate(order.created_at)}</td>
                        <td className="p-3 text-center">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => router.push(`/warung/transaksi/${order.id}`)}
                          >
                            Detail
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function WarungTransaksiPage() {
  return (
    <WarungLayout>
      <TransaksiContent />
    </WarungLayout>
  )
}

// Protect this route - only 'warung' role can access
export default withAuth(WarungTransaksiPage, 'warung')
