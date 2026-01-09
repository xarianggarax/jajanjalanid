"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { ShoppingBag, TrendingUp, TrendingDown, Star, Calendar } from "lucide-react"
import { AuthClient } from "@/lib/utils/auth-client"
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
} from "recharts"

function WarungDashboardPage() {
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = AuthClient.getAccessToken()
        if (!token) return

        const response = await fetch('/api/warung/dashboard', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        const result = await response.json()
        if (result.success) {
          setDashboardData(result.data)
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <WarungLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      </WarungLayout>
    )
  }

  const salesData = dashboardData?.chartData || []
  const topMenus = dashboardData?.topMenus || []

  const stats = [
    {
      title: "Total Penjualan",
      value: `Rp ${(dashboardData?.stats?.totalRevenue || 0).toLocaleString('id-ID')}`,
      change: "+0%", // Placeholder for trend
      trend: "up",
      icon: TrendingUp,
    },
    {
      title: "Total Pesanan",
      value: dashboardData?.stats?.totalOrders || 0,
      change: "+0",
      trend: "up",
      icon: ShoppingBag,
    },
    {
      title: "Rating Toko",
      value: dashboardData?.stats?.rating || "4.5",
      change: "+0.0",
      trend: "up",
      icon: Star,
    },
    {
      title: "Pesanan Hari Ini",
      value: dashboardData?.stats?.todaysOrders || 0,
      change: "pending",
      trend: "up",
      icon: Calendar,
    },
  ]

  return (
    <WarungLayout>
      <div className="space-y-6">{/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold">{stat.value}</p>
                    <div className="flex items-center gap-1 mt-2">
                      {stat.trend === "up" ? (
                        <TrendingUp className="h-4 w-4 text-accent" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-destructive" />
                      )}
                      <span className={`text-sm ${stat.trend === "up" ? "text-accent" : "text-destructive"}`}>
                        {stat.change}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <stat.icon className="h-6 w-6 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Tren Penjualan (7 Hari)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => `Rp ${Number(value).toLocaleString('id-ID')}`} />
                  <Legend />
                  <Line type="monotone" dataKey="penjualan" stroke="hsl(var(--primary))" name="Penjualan (Rp)" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pesanan per Hari (7 Hari)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="pesanan" fill="hsl(var(--primary))" name="Pesanan" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Top Menus */}
        <Card>
          <CardHeader>
            <CardTitle>Menu Terpopuler</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topMenus.map((menu: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium">{menu.name}</p>
                    <p className="text-sm text-muted-foreground">{menu.terjual} terjual</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-medium">{menu.rating}</span>
                    </div>
                  </div>
                </div>
              ))}
              {topMenus.length === 0 && (
                <p className="text-center text-muted-foreground">Belum ada data menu terjual.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </WarungLayout>
  )
}

// Protect this route - only 'warung' role can access
export default withAuth(WarungDashboardPage, 'warung')
