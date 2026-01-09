"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { Button } from "@/components/ui/button"
import { AuthClient } from "@/lib/utils/auth-client"
import { useToast } from "@/hooks/use-toast"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Download, Loader2 } from "lucide-react"

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
]

interface SalesData {
  summary: {
    totalPenjualan: number
    avgPerDay: number
    totalPesanan: number
    completedOrders: number
    completionRate: number
  }
  salesTrend: { date: string; penjualan: number; count: number }[]
  menuSales: { name: string; value: number; count: number }[]
  monthlyComparison: { month: string; penjualan: number; pesanan: number }[]
}

function formatCurrency(value: number): string {
  if (value >= 1000000) {
    return `Rp ${(value / 1000000).toFixed(2)}M`
  } else if (value >= 1000) {
    return `Rp ${(value / 1000).toFixed(0)}K`
  }
  return `Rp ${value.toLocaleString('id-ID')}`
}

function WarungLaporanPenjualanPage() {
  const { toast } = useToast()
  const [dateRange, setDateRange] = useState("7days")
  const [loading, setLoading] = useState(true)
  const [salesData, setSalesData] = useState<SalesData | null>(null)

  useEffect(() => {
    fetchSalesReport()
  }, [dateRange])

  const fetchSalesReport = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()

      if (!token) {
        toast({
          title: "Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch(`/api/warung/sales-report?range=${dateRange}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.status === 401) {
        AuthClient.logout()
        window.location.href = '/warung/login'
        return
      }

      const result = await response.json()

      if (result.success) {
        setSalesData(result.data)
      } else {
        toast({
          title: "Error",
          description: result.error || "Gagal memuat laporan penjualan",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error fetching sales report:', error)
      toast({
        title: "Error",
        description: "Terjadi kesalahan saat memuat data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!salesData) return

    // Create CSV content
    let csvContent = "data:text/csv;charset=utf-8,"
    
    // Summary
    csvContent += "LAPORAN PENJUALAN WARUNG\n\n"
    csvContent += "RINGKASAN\n"
    csvContent += `Total Penjualan,${salesData.summary.totalPenjualan}\n`
    csvContent += `Rata-rata per Hari,${salesData.summary.avgPerDay}\n`
    csvContent += `Total Pesanan,${salesData.summary.totalPesanan}\n`
    csvContent += `Pesanan Selesai,${salesData.summary.completedOrders}\n`
    csvContent += `Tingkat Penyelesaian,${salesData.summary.completionRate}%\n\n`

    // Daily trend
    csvContent += "TREN PENJUALAN HARIAN\n"
    csvContent += "Tanggal,Penjualan,Jumlah Pesanan\n"
    salesData.salesTrend.forEach(item => {
      csvContent += `${item.date},${item.penjualan},${item.count}\n`
    })
    csvContent += "\n"

    // Menu sales
    csvContent += "PENJUALAN MENU\n"
    csvContent += "Menu,Persentase,Jumlah Terjual\n"
    salesData.menuSales.forEach(item => {
      csvContent += `${item.name},${item.value}%,${item.count}\n`
    })

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `laporan-penjualan-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: "Berhasil",
      description: "Laporan berhasil diexport",
    })
  }

  if (loading) {
    return (
      <WarungLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </WarungLayout>
    )
  }

  const summaryStats = salesData ? [
    {
      label: `Total Penjualan (${dateRange === '7days' ? '7 hari' : dateRange === '30days' ? '30 hari' : 'Bulan ini'})`,
      value: formatCurrency(salesData.summary.totalPenjualan),
    },
    {
      label: "Rata-rata per Hari",
      value: formatCurrency(salesData.summary.avgPerDay),
    },
    {
      label: `Total Pesanan (${dateRange === '7days' ? '7 hari' : dateRange === '30days' ? '30 hari' : 'Bulan ini'})`,
      value: salesData.summary.totalPesanan.toString(),
    },
    {
      label: "Pesanan Terlayani",
      value: `${salesData.summary.completedOrders} (${salesData.summary.completionRate}%)`,
    },
  ] : []

  // Add target line to sales trend data
  const salesTrendWithTarget = salesData?.salesTrend.map(item => ({
    ...item,
    target: salesData.summary.avgPerDay
  })) || []

  // Add colors to menu sales data
  const menuSalesWithColors = salesData?.menuSales.map((item, index) => ({
    ...item,
    color: COLORS[index % COLORS.length]
  })) || []

  return (
    <WarungLayout>
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">Laporan Penjualan</h2>
            <p className="text-muted-foreground">Analisis performa penjualan warung Anda</p>
          </div>

          <div className="flex gap-2">
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-background text-foreground"
            >
              <option value="7days">7 Hari Terakhir</option>
              <option value="30days">30 Hari Terakhir</option>
              <option value="month">Bulan Ini</option>
            </select>
            <Button 
              size="sm" 
              variant="outline" 
              className="gap-2 bg-transparent"
              onClick={handleExport}
              disabled={!salesData}
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryStats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                <p className="text-2xl font-bold">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* No Data State */}
        {salesData && salesData.salesTrend.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">Belum ada data penjualan untuk periode ini</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Charts */}
            <div className="grid lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Tren Penjualan</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={salesTrendWithTarget}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis tickFormatter={(value) => formatCurrency(value)} />
                      <Tooltip 
                        formatter={(value: number, name: string) => [
                          formatCurrency(value), 
                          name === 'penjualan' ? 'Penjualan' : 'Rata-rata'
                        ]} 
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="penjualan" 
                        stroke="hsl(var(--primary))" 
                        name="Penjualan"
                        strokeWidth={2}
                      />
                      <Line
                        type="monotone"
                        dataKey="target"
                        stroke="hsl(var(--muted-foreground))"
                        strokeDasharray="5 5"
                        name="Rata-rata"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Komposisi Menu</CardTitle>
                </CardHeader>
                <CardContent>
                  {menuSalesWithColors.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={menuSalesWithColors}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, value }) => `${name.substring(0, 10)}${name.length > 10 ? '..' : ''} ${value}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {menuSalesWithColors.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => `${value}%`} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      Belum ada data menu
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Monthly Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Perbandingan Bulanan</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={salesData?.monthlyComparison || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis yAxisId="left" tickFormatter={(value) => formatCurrency(value)} />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        name === 'penjualan' ? formatCurrency(value) : value,
                        name === 'penjualan' ? 'Penjualan' : 'Pesanan'
                      ]}
                    />
                    <Legend />
                    <Bar yAxisId="left" dataKey="penjualan" fill="hsl(var(--primary))" name="Penjualan (Rp)" />
                    <Bar yAxisId="right" dataKey="pesanan" fill="hsl(var(--chart-2))" name="Pesanan" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Top Menu Table */}
            {menuSalesWithColors.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Menu Terlaris</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4">No</th>
                          <th className="text-left py-3 px-4">Nama Menu</th>
                          <th className="text-right py-3 px-4">Jumlah Terjual</th>
                          <th className="text-right py-3 px-4">Persentase</th>
                        </tr>
                      </thead>
                      <tbody>
                        {menuSalesWithColors.map((menu, index) => (
                          <tr key={index} className="border-b hover:bg-muted/50">
                            <td className="py-3 px-4">{index + 1}</td>
                            <td className="py-3 px-4">{menu.name}</td>
                            <td className="py-3 px-4 text-right">{menu.count}</td>
                            <td className="py-3 px-4 text-right">{menu.value}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </WarungLayout>
  )
}

// Protect this route - only 'warung' role can access
export default withAuth(WarungLaporanPenjualanPage, 'warung')
