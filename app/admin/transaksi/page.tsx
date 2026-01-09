"use client"

import { useState, useEffect } from "react"
import { Search } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AdminLayout } from "@/components/admin-layout"
import { withAuth } from "@/components/route-guard"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { AuthClient } from "@/lib/utils/auth-client"

function AdminTransaksiPage() {
  const { toast } = useToast()
  const [transactionList, setTransactionList] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedWarung, setSelectedWarung] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const warungs = Array.from(new Set(transactionList.map((t) => t.warung)))

  const filteredTransactions = transactionList.filter((transaction) => {
    const matchesSearch =
      transaction.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      transaction.customer.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesWarung = selectedWarung === "all" || transaction.warung === selectedWarung
    return matchesSearch && matchesWarung
  })

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()

      if (!token) {
        // Handle redirect if needed
        return
      }

      const response = await fetch('/api/admin/orders', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch orders')
      }

      const result = await response.json()
      if (result.success) {
        setTransactionList(result.data)
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
      toast({
        title: "Error",
        description: "Gagal memuat data transaksi",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    // Optimistic update
    const oldList = [...transactionList]
    setTransactionList(
      transactionList.map((transaction) =>
        transaction.id === id ? { ...transaction, status: newStatus } : transaction,
      ),
    )

    try {
      const token = AuthClient.getAccessToken()
      const response = await fetch('/api/admin/orders', {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id, status: newStatus })
      })

      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error)
      }

      toast({
        title: "Status diperbarui",
        description: `Status pesanan ${id} telah diubah menjadi ${newStatus}`,
      })
    } catch (error) {
      console.error('Error updating status:', error)
      // Revert on failure
      setTransactionList(oldList)
      toast({
        title: "Gagal",
        description: "Gagal memperbarui status pesanan",
        variant: "destructive",
      })
    }
  }

  const handleViewDetail = (order: any) => {
    setSelectedOrder(order)
    setIsDetailOpen(true)
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Transaksi / Pesanan</h1>
        </div>

        {/* Search and Filter */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari ID pesanan atau nama customer..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={selectedWarung} onValueChange={setSelectedWarung}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter Warung" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Warung</SelectItem>
              {warungs.map((warung) => (
                <SelectItem key={warung} value={warung}>
                  {warung}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Daftar Transaksi ({filteredTransactions.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">ID Pesanan</th>
                    <th className="text-left p-4 font-medium">Warung</th>
                    <th className="text-left p-4 font-medium">Customer</th>
                    <th className="text-left p-4 font-medium">Total</th>
                    <th className="text-left p-4 font-medium">Tanggal</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((transaction) => (
                    <tr key={transaction.id} className="border-b hover:bg-muted/50">
                      <td className="p-4">
                        <p className="font-medium text-xs break-all">{transaction.id}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm">{transaction.warung}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm">{transaction.customer}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm font-medium">Rp {transaction.total.toLocaleString()}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm text-muted-foreground">{transaction.date}</p>

                      </td>
                      <td className="p-4">
                        <Select
                          value={transaction.status}
                          onValueChange={(value) => handleStatusChange(transaction.id, value)}
                        >
                          <SelectTrigger className="w-[160px] h-9">
                            <SelectValue placeholder="Status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="preparing">Diproses</SelectItem>
                            <SelectItem value="completed">Selesai</SelectItem>
                            <SelectItem value="cancelled">Dibatalkan</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="p-4">
                        <Button variant="ghost" size="sm" onClick={() => handleViewDetail(transaction)}>
                          Detail
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Order Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Detail Pesanan</DialogTitle>
              <DialogDescription>ID: {selectedOrder?.id}</DialogDescription>
            </DialogHeader>
            {selectedOrder && (
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b pb-2">
                  <div>
                    <p className="font-medium">{selectedOrder.warung}</p>
                    <p className="text-sm text-muted-foreground">{selectedOrder.customer}</p>
                  </div>
                  <Badge variant="outline">{selectedOrder.status}</Badge>
                </div>

                <div className="space-y-2">
                  <p className="font-medium text-sm">Item Pesanan:</p>
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    <ul className="space-y-2">
                      {selectedOrder.items.map((item: any) => (
                        <li key={item.id} className="flex justify-between text-sm">
                          <span>{item.qty}x {item.menu_name}</span>
                          <span>Rp {(item.price * item.qty).toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Tidak ada item</p>
                  )}
                </div>

                <div className="flex justify-between items-center border-t pt-2 font-bold">
                  <span>Total</span>
                  <span>Rp {selectedOrder.total.toLocaleString()}</span>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  )
}

// Protect this route - only 'admin' role can access
export default withAuth(AdminTransaksiPage, 'admin')
