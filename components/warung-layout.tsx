"use client"

import type React from "react"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState, useEffect } from "react"
import { LayoutDashboard, Store, ShoppingBag, BarChart3, Menu, LogOut, UtensilsCrossed } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AuthClient } from "@/lib/utils/auth-client"

export function WarungLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [warungName, setWarungName] = useState("Loading...")
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    loadWarungName()
  }, [])

  const loadWarungName = async () => {
    try {
      const token = AuthClient.getAccessToken()
      if (!token) return

      const response = await fetch('/api/warung/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()
      if (response.ok && data.success) {
        setWarungName(data.warung?.name || data.user?.name || "Warung Saya")
      }
    } catch (error) {
      console.error('Error loading warung name:', error)
      const user = AuthClient.getUser()
      setWarungName(user?.name || "Warung Saya")
    }
  }

  const handleLogout = () => {
    // Clear authentication data
    AuthClient.logout()
    // Redirect to warung login page
    router.push('/warung/login')
  }

  const navItems = [
    { href: "/warung/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/warung/transaksi", label: "Transaksi", icon: ShoppingBag },
    { href: "/warung/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/warung/laporan-penjualan", label: "Laporan Penjualan", icon: BarChart3 },
    { href: "/warung/setting", label: "Setting Akun", icon: Store },
  ]

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? "w-64" : "w-0"} bg-card border-r transition-all duration-300 overflow-hidden`}>
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <Store className="h-6 w-6 text-primary" />
            <span className="text-lg font-semibold">Warung Panel</span>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link key={item.href} href={item.href}>
                  <Button variant={isActive ? "secondary" : "ghost"} className="w-full justify-start">
                    <item.icon className="mr-2 h-4 w-4" />
                    {item.label}
                  </Button>
                </Link>
              )
            })}
          </nav>

          {/* Logout Button */}
          <div className="mt-8 pt-4 border-t">
            <Button 
              variant="ghost" 
              className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        {/* Header */}
        <header className="bg-card border-b sticky top-0 z-10">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
                <Menu className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">Warung Saya</h1>
                <p className="text-sm text-muted-foreground">{warungName}</p>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline" size="sm">
                Kembali ke Website
              </Button>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  )
}
