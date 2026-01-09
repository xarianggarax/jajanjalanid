"use client"

import { useState, useEffect } from "react"
import { XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AdminLayout } from "@/components/admin-layout"
import { withAuth } from "@/components/route-guard"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { AuthClient } from "@/lib/utils/auth-client"

function AdminLaporanPenjualanPage() {
  const { toast } = useToast()
  const [selectedWarung, setSelectedWarung] = useState<string>("all")
  const [salesData, setSalesData] = useState<any[]>([])
  const [chartData, setChartData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSalesReport()
  }, [])

  const fetchSalesReport = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()

      if (!token) {
        return
      }

      const response = await fetch('/api/admin/sales-report', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch sales report')
      }

      const result = await response.json()
      if (result.success) {
        setSalesData(result.data.warungData)
        setChartData(result.data.chartData)
      }
    } catch (error) {
      console.error('Error fetching sales report:', error)
      toast({
        title: "Error",
        description: "Gagal memuat laporan penjualan",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredData = selectedWarung === "all" ? salesData : salesData.filter((item) => item.id === selectedWarung)

  const totalRevenue = filteredData.reduce((sum, item) => sum + item.totalPenjualan, 0)
  const totalOrders = filteredData.reduce((sum, item) => sum + item.totalPesanan, 0)
  const avgRating = filteredData.length > 0 ? (filteredData.reduce((sum, item) => sum + item.rating, 0) / filteredData.length).toFixed(1) : "0.0"

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat laporan...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Laporan Penjualan</h1>
          <Select value={selectedWarung} onValueChange={setSelectedWarung}>
            <SelectTrigger className="w-[250px]">
              <SelectValue placeholder="Pilih Warung" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Warung</SelectItem>
              {salesData.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Penjualan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Rp {totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">Periode 7 hari terakhir (Chart)</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Pesanan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalOrders}</div>
              <p className="text-xs text-muted-foreground mt-1">Pesanan selesai</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Rata-rata Rating</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {avgRating}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Kepuasan pelanggan</p>
            </CardContent>
          </Card>
        </div>

        {/* Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Grafik Penjualan (7 Hari Terakhir)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `Rp ${value.toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="Pendapatan" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Ringkasan Per Warung</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Nama Warung</th>
                    <th className="text-left p-4 font-medium">Total Penjualan</th>
                    <th className="text-left p-4 font-medium">Jumlah Pesanan</th>
                    <th className="text-left p-4 font-medium">Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.map((item) => (
                    <tr key={item.id} className="border-b hover:bg-muted/50">
                      <td className="p-4">
                        <p className="font-medium">{item.name}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold">Rp {item.totalPenjualan.toLocaleString()}</p>
                      </td>
                      <td className="p-4">
                        <Badge variant="outline">{item.totalPesanan} pesanan</Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{item.rating}</span>
                          <span className="text-yellow-400">★</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}

// Protect this route - only 'admin' role can access
export default withAuth(AdminLaporanPenjualanPage, 'admin')
