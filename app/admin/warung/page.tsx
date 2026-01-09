"use client"

import { useState, useEffect } from "react"
import { Plus, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AdminLayout } from "@/components/admin-layout"
import { withAuth } from "@/components/route-guard"
import { AuthClient } from "@/lib/utils/auth-client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

interface Warung {
  id: string
  name: string
  category: string
  village: string
  menuCount: number
  is_active: boolean
}

interface Menu {
  id: string
  warung_id: string
  name: string
  description: string
  price: number
  stock: number
  image_url: string
  is_active: boolean
}

function AdminWarungPage() {
  const { toast } = useToast()
  const [warungs, setWarungs] = useState<Warung[]>([])
  const [menuItems, setMenuItems] = useState<Menu[]>([])
  const [selectedWarung, setSelectedWarung] = useState<Warung | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false)
  const [newMenu, setNewMenu] = useState<{
    name: string
    price: string
    description: string
    stock: string
    image: File | null
  }>({
    name: '',
    price: '',
    description: '',
    stock: '10',
    image: null
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isEditMenuOpen, setIsEditMenuOpen] = useState(false)
  const [editMenu, setEditMenu] = useState<{
    id: string
    name: string
    price: string
    description: string
    stock: string
    image: File | null
    is_active: boolean
  }>({
    id: '',
    name: '',
    price: '',
    description: '',
    stock: '',
    image: null,
    is_active: true
  })

  useEffect(() => {
    fetchWarungs()
  }, [])

  useEffect(() => {
    if (selectedWarung) {
      fetchMenus(selectedWarung.id)
    }
  }, [selectedWarung])

  const fetchWarungs = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()

      if (!token) {
        window.location.href = '/admin/login'
        return
      }

      // Fetch warungs with menu count directly from warung-menus API
      const response = await fetch('/api/admin/warung-menus', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.status === 401) {
        AuthClient.logout()
        window.location.href = '/admin/login'
        return
      }

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch warungs')
      }

      const result = await response.json()
      const warungsData = result.data || []

      // Filter only valid warungs with id
      const validWarungs = warungsData.filter((w: Warung) => w.id)
      setWarungs(validWarungs)
      if (validWarungs.length > 0) {
        setSelectedWarung(validWarungs[0])
      }
    } catch (error: any) {
      console.error('Error fetching warungs:', error)
      toast({
        title: "Error",
        description: error.message || "Gagal memuat data warung",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchMenus = async (warungId: string) => {
    try {
      const token = AuthClient.getAccessToken()

      console.log('Fetching menus for warung_id:', warungId)

      const response = await fetch(`/api/admin/warung-menus?warung_id=${warungId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const result = await response.json()
      console.log('Menu fetch result:', result)

      if (result.success && result.data) {
        console.log('Setting menus:', result.data)
        setMenuItems(result.data)
      } else {
        console.log('No menus found or error:', result)
        setMenuItems([])
      }
    } catch (error) {
      console.error('Error fetching menus:', error)
      setMenuItems([])
      toast({
        title: "Error",
        description: "Gagal memuat data menu",
        variant: "destructive",
      })
    }
  }

  const handleDeleteMenu = async (menuId: string, menuName: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus menu "${menuName}"?`)) return

    try {
      const token = AuthClient.getAccessToken()
      const response = await fetch(`/api/admin/warung-menus/${menuId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const result = await response.json()
      if (result.success) {
        toast({
          title: "Berhasil",
          description: "Menu berhasil dihapus",
        })
        if (selectedWarung) fetchMenus(selectedWarung.id)
        fetchWarungs() // Update counts
      } else {
        throw new Error(result.error || 'Gagal menghapus menu')
      }
    } catch (error: any) {
      console.error('Error deleting menu:', error)
      toast({
        title: "Gagal",
        description: error.message || "Terjadi kesalahan saat menghapus menu",
        variant: "destructive",
      })
    }
  }

  const handleEditClick = (menu: Menu) => {
    setEditMenu({
      id: menu.id,
      name: menu.name,
      price: menu.price.toString(),
      description: menu.description || '',
      stock: menu.stock.toString(),
      image: null,
      is_active: menu.is_active
    })
    setIsEditMenuOpen(true)
  }

  const handleUpdateMenu = async () => {
    if (!selectedWarung) return
    if (!editMenu.name || !editMenu.price || !editMenu.stock) {
      toast({
        title: "Data tidak lengkap",
        description: "Mohon isi nama menu, harga, dan stok",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const token = AuthClient.getAccessToken()

      const formData = new FormData()
      formData.append('name', editMenu.name)
      formData.append('price', editMenu.price)
      formData.append('stock', editMenu.stock)
      formData.append('description', editMenu.description)
      formData.append('is_active', String(editMenu.is_active))
      if (editMenu.image) {
        formData.append('image', editMenu.image)
      }

      const response = await fetch(`/api/admin/warung-menus/${editMenu.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Berhasil",
          description: "Menu berhasil diperbarui",
        })
        setIsEditMenuOpen(false)
        if (selectedWarung) fetchMenus(selectedWarung.id)
      } else {
        throw new Error(result.error || 'Gagal memperbarui menu')
      }
    } catch (error: any) {
      console.error('Error updating menu:', error)
      toast({
        title: "Gagal",
        description: error.message || "Terjadi kesalahan saat memperbarui menu",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAddMenu = async () => {
    if (!selectedWarung) return
    if (!newMenu.name || !newMenu.price || !newMenu.stock) {
      toast({
        title: "Data tidak lengkap",
        description: "Mohon isi nama menu, harga, dan stok",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)
      const token = AuthClient.getAccessToken()

      const formData = new FormData()
      formData.append('warung_id', selectedWarung.id)
      formData.append('name', newMenu.name)
      formData.append('price', newMenu.price)
      formData.append('stock', newMenu.stock)
      formData.append('description', newMenu.description)
      if (newMenu.image) {
        formData.append('image', newMenu.image)
      }

      const response = await fetch('/api/admin/warung-menus', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Berhasil",
          description: "Menu berhasil ditambahkan",
        })
        setNewMenu({ name: '', price: '', description: '', stock: '10', image: null })
        setIsAddMenuOpen(false)
        fetchMenus(selectedWarung.id)
        // Refresh warung list to update count
        fetchWarungs()
      } else {
        throw new Error(result.error || 'Gagal menambahkan menu')
      }
    } catch (error: any) {
      console.error('Error adding menu:', error)
      toast({
        title: "Gagal",
        description: error.message || "Terjadi kesalahan saat menambahkan menu",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!selectedWarung) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Tidak ada warung yang tersedia</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Kelola Warung & Menu</h1>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar - Daftar Warung */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Daftar Warung</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {warungs.map((warung) => (
                <Button
                  key={warung.id}
                  variant={selectedWarung && selectedWarung.id === warung.id ? "secondary" : "ghost"}
                  className="w-full justify-start"
                  onClick={() => setSelectedWarung(warung)}
                >
                  <div className="flex-1 text-left">
                    <p className="font-medium text-sm">{warung.name}</p>
                    <p className="text-xs text-muted-foreground">{warung.menuCount} menu</p>
                  </div>
                </Button>
              ))}
            </CardContent>
          </Card>

          {/* Main - Menu Management */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Menu {selectedWarung ? selectedWarung.name : ''}</CardTitle>
                <Dialog open={isAddMenuOpen} onOpenChange={setIsAddMenuOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      Tambah Menu
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-xl">
                    <DialogHeader>
                      <DialogTitle>Tambah Menu</DialogTitle>
                      <DialogDescription>Tambahkan menu baru ke warung Anda</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      {/* Nama Menu */}
                      <div className="space-y-2">
                        <Label htmlFor="menu-name">Nama Menu <span className="text-red-500">*</span></Label>
                        <Input
                          id="menu-name"
                          placeholder="Contoh: Nasi Goreng Spesial"
                          value={newMenu.name}
                          onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })}
                        />
                      </div>

                      {/* Deskripsi */}
                      <div className="space-y-2">
                        <Label htmlFor="menu-desc">Deskripsi</Label>
                        <Textarea
                          id="menu-desc"
                          placeholder="Deskripsi menu..."
                          value={newMenu.description}
                          onChange={(e) => setNewMenu({ ...newMenu, description: e.target.value })}
                          className="resize-none"
                          rows={3}
                        />
                      </div>

                      {/* Harga */}
                      <div className="space-y-2">
                        <Label htmlFor="menu-price">Harga <span className="text-red-500">*</span></Label>
                        <Input
                          id="menu-price"
                          type="number"
                          placeholder="15000"
                          value={newMenu.price}
                          onChange={(e) => setNewMenu({ ...newMenu, price: e.target.value })}
                        />
                      </div>

                      {/* Stok */}
                      <div className="space-y-2">
                        <Label htmlFor="menu-stock">Stok <span className="text-red-500">*</span></Label>
                        <Input
                          id="menu-stock"
                          type="number"
                          placeholder="10"
                          value={newMenu.stock}
                          onChange={(e) => setNewMenu({ ...newMenu, stock: e.target.value })}
                        />
                        <p className="text-xs text-muted-foreground">
                          Jika stok = 0, menu tidak akan ditampilkan di halaman UMKM
                        </p>
                      </div>

                      {/* Gambar Menu */}
                      <div className="space-y-2">
                        <Label htmlFor="menu-image">Gambar Menu</Label>
                        <Input
                          id="menu-image"
                          type="file"
                          accept="image/jpeg,image/png,image/gif"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null
                            setNewMenu({ ...newMenu, image: file })
                          }}
                          className="cursor-pointer"
                        />
                        <p className="text-xs text-muted-foreground">
                          Maksimal 2MB. Format: JPG, PNG, GIF
                        </p>
                      </div>

                      {/* Buttons */}
                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsAddMenuOpen(false)}>
                          Batal
                        </Button>
                        <Button onClick={handleAddMenu} disabled={isSubmitting}>
                          {isSubmitting ? 'Menyimpan...' : 'Simpan'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Edit Menu Dialog */}
                <Dialog open={isEditMenuOpen} onOpenChange={setIsEditMenuOpen}>
                  <DialogContent className="max-w-xl">
                    <DialogHeader>
                      <DialogTitle>Edit Menu</DialogTitle>
                      <DialogDescription>Perbarui informasi menu</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      {/* Nama Menu */}
                      <div className="space-y-2">
                        <Label htmlFor="edit-menu-name">Nama Menu <span className="text-red-500">*</span></Label>
                        <Input
                          id="edit-menu-name"
                          value={editMenu.name}
                          onChange={(e) => setEditMenu({ ...editMenu, name: e.target.value })}
                        />
                      </div>

                      {/* Deskripsi */}
                      <div className="space-y-2">
                        <Label htmlFor="edit-menu-desc">Deskripsi</Label>
                        <Textarea
                          id="edit-menu-desc"
                          value={editMenu.description}
                          onChange={(e) => setEditMenu({ ...editMenu, description: e.target.value })}
                          className="resize-none"
                          rows={3}
                        />
                      </div>

                      {/* Harga */}
                      <div className="space-y-2">
                        <Label htmlFor="edit-menu-price">Harga <span className="text-red-500">*</span></Label>
                        <Input
                          id="edit-menu-price"
                          type="number"
                          value={editMenu.price}
                          onChange={(e) => setEditMenu({ ...editMenu, price: e.target.value })}
                        />
                      </div>

                      {/* Stok */}
                      <div className="space-y-2">
                        <Label htmlFor="edit-menu-stock">Stok <span className="text-red-500">*</span></Label>
                        <Input
                          id="edit-menu-stock"
                          type="number"
                          value={editMenu.stock}
                          onChange={(e) => setEditMenu({ ...editMenu, stock: e.target.value })}
                        />
                      </div>

                      {/* Status Aktif */}
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="edit-menu-active"
                          checked={editMenu.is_active}
                          onChange={(e) => setEditMenu({ ...editMenu, is_active: e.target.checked })}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <Label htmlFor="edit-menu-active">Tersedia (Tampilkan di Menu)</Label>
                      </div>

                      {/* Gambar Menu */}
                      <div className="space-y-2">
                        <Label htmlFor="edit-menu-image">Ubah Gambar (Opsional)</Label>
                        <Input
                          id="edit-menu-image"
                          type="file"
                          accept="image/jpeg,image/png,image/gif"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null
                            setEditMenu({ ...editMenu, image: file })
                          }}
                          className="cursor-pointer"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsEditMenuOpen(false)}>
                          Batal
                        </Button>
                        <Button onClick={handleUpdateMenu} disabled={isSubmitting}>
                          {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {menuItems.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Belum ada menu</p>
                  ) : (
                    menuItems.map((menu) => (
                      <div key={menu.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <p className="font-medium">{menu.name}</p>
                          <p className="text-sm text-muted-foreground">Rp {menu.price.toLocaleString('id-ID')}</p>
                          {menu.description && (
                            <p className="text-xs text-muted-foreground mt-1">{menu.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={menu.is_active ? "default" : "secondary"}>
                            {menu.is_active ? "Tersedia" : "Tidak tersedia"}
                          </Badge>
                          <span className="text-sm text-muted-foreground">Stok: {menu.stock}</span>
                          <Button variant="ghost" size="icon" onClick={() => handleEditClick(menu)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteMenu(menu.id, menu.name)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

// Protect this route - only 'admin' role can access
export default withAuth(AdminWarungPage, 'admin')
