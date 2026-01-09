"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { Button } from "@/components/ui/button"
import { ArrowLeft, MapPin, Clock, User, Phone, Package } from "lucide-react"
import { AuthClient } from "@/lib/utils/auth-client"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"

interface OrderItem {
  id: string
  order_id: string
  menu_id: string
  menu_name: string
  qty: number
  price: number
}

interface OrderDetail {
  id: string
  customer_user_id: string | null
  customer_name: string
  warung_id: string
  note: string
  delivery_method: 'diantar' | 'diambil'
  delivery_address: string
  pickup_time: string
  status: string
  order_date: string
  created_at: string
  updated_at: string
  items: OrderItem[]
}

function DetailPesananContent() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrderDetail()
  }, [])

  const fetchOrderDetail = async () => {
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

      const response = await fetch(`/api/warung/transaksi/${params.id}/detail`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const result = await response.json()

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Gagal mengambil detail pesanan')
      }

      setOrder(result.data)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Gagal mengambil detail pesanan",
        variant: "destructive",
      })
      router.push('/warung/transaksi')
    } finally {
      setLoading(false)
    }
  }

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

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'completed':
        return 'default'
      case 'cancelled':
        return 'destructive'
      case 'preparing':
      case 'ready':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  if (loading) {
    return (
      <WarungLayout>
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </WarungLayout>
    )
  }

  if (!order) {
    return null
  }

  const total = order.items.reduce((sum, item) => sum + (item.price * item.qty), 0)

  return (
    <WarungLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.push('/warung/transaksi')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Kembali
          </Button>
        </div>

        <div>
          <h2 className="text-3xl font-bold mb-2">Detail Pesanan</h2>
          <p className="text-muted-foreground">ID Pesanan: {order.id}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Informasi Customer */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informasi Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Nama Customer</p>
                  <p className="font-medium">{order.customer_name}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Metode Pengiriman</p>
                  <p className="font-medium">{order.delivery_method === 'diantar' ? 'Diantar' : 'Diambil'}</p>
                </div>
              </div>

              {order.delivery_method === 'diantar' ? (
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Alamat Pengiriman</p>
                    <p className="font-medium">{order.delivery_address || '-'}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Jam Pengambilan</p>
                    <p className="font-medium">{order.pickup_time || '-'}</p>
                  </div>
                </div>
              )}

              {order.note && (
                <div className="flex items-start gap-3">
                  <div className="h-5 w-5 flex items-center justify-center text-muted-foreground mt-0.5">
                    📝
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Catatan</p>
                    <p className="font-medium">{order.note}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Informasi Pesanan */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informasi Pesanan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Tanggal Pesanan</p>
                  <p className="font-medium">{formatDate(order.order_date)}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-5 w-5 flex items-center justify-center text-muted-foreground mt-0.5">
                  📊
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge variant={getStatusVariant(order.status)}>
                    {getStatusLabel(order.status)}
                  </Badge>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-5 w-5 flex items-center justify-center text-muted-foreground mt-0.5">
                  💰
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Pembayaran</p>
                  <p className="font-bold text-xl text-primary">{formatCurrency(total)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daftar Item */}
        <Card>
          <CardHeader>
            <CardTitle>Daftar Item</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">{item.menu_name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatCurrency(item.price)} x {item.qty}
                    </p>
                  </div>
                  <p className="font-bold">{formatCurrency(item.price * item.qty)}</p>
                </div>
              ))}

              <div className="border-t pt-4 mt-4">
                <div className="flex items-center justify-between text-lg">
                  <span className="font-semibold">Total</span>
                  <span className="font-bold text-primary">{formatCurrency(total)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </WarungLayout>
  )
}

function DetailPesananPage() {
  return <DetailPesananContent />
}

export default withAuth(DetailPesananPage, 'warung')
