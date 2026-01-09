"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WarungLayout } from "@/components/warung-layout"
import { withAuth } from "@/components/route-guard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Edit, Trash2, Loader2, Eye, EyeOff, Image } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { AuthClient } from "@/lib/utils/auth-client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  stock: number
  is_active: boolean
}

function WarungMenuPage() {
  const { toast } = useToast()
  const [menus, setMenus] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showDialog, setShowDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null)
  const [deletingMenuId, setDeletingMenuId] = useState<string | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    image_url: "",
  })

  useEffect(() => {
    loadMenus()
  }, [])

  const loadMenus = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const response = await fetch('/api/warung/menu', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        setMenus(data.data || [])
      } else {
        toast({
          title: "❌ Error",
          description: data.error || "Gagal memuat menu",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error loading menus:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat memuat menu",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "❌ Error",
        description: "Ukuran file terlalu besar. Maksimal 2MB.",
        variant: "destructive",
      })
      return
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "❌ Error",
        description: "File harus berupa gambar.",
        variant: "destructive",
      })
      return
    }

    // Convert to base64
    const reader = new FileReader()
    reader.onloadend = () => {
      const base64String = reader.result as string
      setFormData((prev) => ({ ...prev, image_url: base64String }))
      setImagePreview(base64String)
    }
    reader.readAsDataURL(file)
  }

  const handleOpenDialog = (menu?: MenuItem) => {
    if (menu) {
      setEditingMenu(menu)
      setFormData({
        name: menu.name,
        description: menu.description,
        price: menu.price.toString(),
        stock: (menu.stock ?? 0).toString(),
        image_url: menu.image_url || "",
      })
      setImagePreview(menu.image_url || null)
    } else {
      setEditingMenu(null)
      setFormData({
        name: "",
        description: "",
        price: "",
        stock: "",
        image_url: "",
      })
      setImagePreview(null)
    }
    setShowDialog(true)
  }

  const handleCloseDialog = () => {
    setShowDialog(false)
    setEditingMenu(null)
    setFormData({
      name: "",
      description: "",
      price: "",
      stock: "",
      image_url: "",
    })
    setImagePreview(null)
  }

  const handleSaveMenu = async () => {
    // Validation
    if (!formData.name.trim()) {
      toast({
        title: "❌ Error",
        description: "Nama menu tidak boleh kosong",
        variant: "destructive",
      })
      return
    }

    if (!formData.price || isNaN(Number(formData.price)) || Number(formData.price) <= 0) {
      toast({
        title: "❌ Error",
        description: "Harga harus berupa angka positif",
        variant: "destructive",
      })
      return
    }

    setSaving(true)
    try {
      const token = AuthClient.getAccessToken()
      if (!token) {
        toast({
          title: "❌ Error",
          description: "Token tidak ditemukan. Silakan login kembali.",
          variant: "destructive",
        })
        return
      }

      const dataToSend = editingMenu ? {
        id: editingMenu.id,
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        stock: Number(formData.stock) || 0,
        image_url: formData.image_url || "",
      } : {
        name: formData.name,
        description: formData.description,
        price: Number(formData.price),
        stock: Number(formData.stock) || 0,
        image_url: formData.image_url || "",
      }

      const url = editingMenu ? `/api/warung/menu?id=${editingMenu.id}` : '/api/warung/menu'
      const method = editingMenu ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSend),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: editingMenu ? "Menu berhasil diperbarui" : "Menu berhasil ditambahkan",
        })
        handleCloseDialog()
        loadMenus()
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal menyimpan menu",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error saving menu:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat menyimpan menu",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (menu: MenuItem) => {
    try {
      const token = AuthClient.getAccessToken()
      if (!token) return

      const response = await fetch(`/api/warung/menu`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: menu.id,
          is_active: !menu.is_active,
        }),
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: `Menu berhasil ${!menu.is_active ? 'diaktifkan' : 'dinonaktifkan'}`,
        })
        loadMenus()
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal mengubah status menu",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error toggling menu status:', error)
    }
  }

  const handleDeleteMenu = async () => {
    if (!deletingMenuId) return

    try {
      const token = AuthClient.getAccessToken()
      if (!token) return

      const response = await fetch(`/api/warung/menu?id=${deletingMenuId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (response.ok && data.success) {
        toast({
          title: "✅ Berhasil",
          description: "Menu berhasil dihapus",
        })
        setShowDeleteDialog(false)
        setDeletingMenuId(null)
        loadMenus()
      } else {
        toast({
          title: "❌ Gagal",
          description: data.error || "Gagal menghapus menu",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Error deleting menu:', error)
      toast({
        title: "❌ Error",
        description: "Terjadi kesalahan saat menghapus menu",
        variant: "destructive",
      })
    }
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

  return (
    <WarungLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">Kelola Menu</h2>
            <p className="text-muted-foreground">Tambah, edit, dan kelola menu warung Anda</p>
          </div>
          <Button onClick={() => handleOpenDialog()} className="gap-2">
            <Plus className="h-4 w-4" />
            Tambah Menu
          </Button>
        </div>

        {menus.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">Belum ada menu yang ditambahkan</p>
              <Button onClick={() => handleOpenDialog()} className="gap-2">
                <Plus className="h-4 w-4" />
                Tambah Menu Pertama
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {menus.map((menu) => (
              <Card key={menu.id} className="overflow-hidden">
                <div className="relative">
                  {menu.image_url ? (
                    <img
                      src={menu.image_url}
                      alt={menu.name}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 bg-muted flex items-center justify-center">
                      <Image className="h-16 w-16 text-muted-foreground" />
                    </div>
                  )}
                  <Badge
                    className="absolute top-2 right-2"
                    variant={menu.is_active ? "default" : "secondary"}
                  >
                    {menu.is_active ? "Aktif" : "Nonaktif"}
                  </Badge>
                </div>
                <CardContent className="p-4 space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg">{menu.name}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {menu.description || "Tidak ada deskripsi"}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-lg font-bold text-primary">
                      Rp {menu.price.toLocaleString('id-ID')}
                    </p>
                    <Badge variant={menu.stock > 0 ? "outline" : "destructive"}>
                      Stok: {menu.stock}
                    </Badge>
                  </div>
                  <div className="flex gap-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleToggleActive(menu)}
                    >
                      {menu.is_active ? (
                        <>
                          <EyeOff className="h-4 w-4 mr-1" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <Eye className="h-4 w-4 mr-1" />
                          Aktifkan
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDialog(menu)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDeletingMenuId(menu.id)
                        setShowDeleteDialog(true)
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Menu Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingMenu ? "Edit Menu" : "Tambah Menu"}</DialogTitle>
            <DialogDescription>
              {editingMenu ? "Perbarui informasi menu" : "Tambahkan menu baru ke warung Anda"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-2">Nama Menu *</label>
              <Input
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Contoh: Nasi Goreng Spesial"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Deskripsi</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Deskripsi menu..."
                rows={3}
                className="w-full px-3 py-2 border rounded-lg bg-background text-foreground"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Harga *</label>
              <Input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="15000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Stok *</label>
              <Input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleInputChange}
                placeholder="10"
                min="0"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Jika stok = 0, menu tidak akan ditampilkan di halaman UMKM
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Gambar Menu</label>
              {imagePreview && (
                <div className="mb-3">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-48 object-cover rounded-lg border"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Maksimal 2MB. Format: JPG, PNG, GIF
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog} disabled={saving}>
              Batal
            </Button>
            <Button onClick={handleSaveMenu} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Menyimpan...
                </>
              ) : (
                "Simpan"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus Menu</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus menu ini? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false)
                setDeletingMenuId(null)
              }}
            >
              Batal
            </Button>
            <Button variant="destructive" onClick={handleDeleteMenu}>
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </WarungLayout>
  )
}

export default withAuth(WarungMenuPage, "warung")
