"use client"

import { useState, useEffect } from "react"
import { Search, Trash2, Edit2, Plus, Loader2, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { withAuth } from "@/components/route-guard"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { AdminLayout } from "@/components/admin-layout"
import { useToast } from "@/hooks/use-toast"
import { WarungCategory } from "@/types/warung"
import { AuthClient } from "@/lib/utils/auth-client"

interface UmkmAccount {
  id: string
  name: string
  owner: string
  email: string
  category?: string
  village?: string
  status: string
  is_active?: boolean
  logo_url?: string
}

interface AvailableUser {
  id: string
  name: string
  email: string
  phone: string
}

function AdminUMKMPage() {
  const { toast } = useToast()
  const [accounts, setAccounts] = useState<UmkmAccount[]>([])
  const [availableUsers, setAvailableUsers] = useState<AvailableUser[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [openDialog, setOpenDialog] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string>("")
  const [formData, setFormData] = useState({ 
    name: "", 
    owner_user_id: "",
    owner: "", 
    email: "", 
    password: "",
    category: "Aneka Nasi" as WarungCategory,
    village: "Kelurahan Banjit",
    address: "",
    phone: "",
    description: "",
    logo_url: ""
  })

  // Fetch UMKM accounts from API
  useEffect(() => {
    fetchAccounts()
    fetchAvailableUsers()
  }, [])

  const fetchAvailableUsers = async () => {
    try {
      const token = AuthClient.getAccessToken()
      
      if (!token) return
      
      const response = await fetch('/api/admin/available-users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        setAvailableUsers(result.data || [])
      }
    } catch (error) {
      console.error('Error fetching available users:', error)
    }
  }

  const fetchAccounts = async () => {
    try {
      setLoading(true)
      const token = AuthClient.getAccessToken()
      
      if (!token) {
        window.location.href = '/admin/login'
        return
      }
      
      const response = await fetch('/api/admin/umkm', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.status === 401) {
        // Token invalid atau expired, redirect ke login
        AuthClient.logout()
        window.location.href = '/admin/login'
        return
      }

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to fetch accounts')
      }

      const result = await response.json()
      setAccounts(result.data || [])
    } catch (error: any) {
      console.error('Error fetching accounts:', error)
      toast({
        title: "Error",
        description: error.message || "Gagal memuat data UMKM",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const filteredAccounts = accounts.filter(
    (account) =>
      account.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      account.owner.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const handleAdd = () => {
    setEditingId(null)
    setFormData({ 
      name: "", 
      owner_user_id: "",
      owner: "", 
      email: "", 
      password: "",
      category: "Aneka Nasi" as WarungCategory,
      village: "Kelurahan Banjit",
      address: "",
      phone: "",
      description: "",
      logo_url: ""
    })
    setLogoFile(null)
    setLogoPreview("")
    fetchAvailableUsers()
    setOpenDialog(true)
  }

  const handleEdit = (account: UmkmAccount) => {
    setEditingId(account.id)
    setFormData({ 
      name: account.name, 
      owner: account.owner, 
      email: account.email,
      password: "",
      category: (account.category || "Aneka Nasi") as WarungCategory,
      village: account.village || "Kelurahan Banjit",
      address: "",
      phone: "",
      description: "",
      owner_user_id: "",
      logo_url: account.logo_url || ""
    })
    setLogoFile(null)
    setLogoPreview(account.logo_url || "")
    setOpenDialog(true)
  }

  const handleDeleteClick = (id: string, name: string) => {
    setDeletingId(id)
    setDeleteDialogOpen(true)
  }

  const handleActivate = async (id: string, name: string) => {
    try {
      const token = AuthClient.getAccessToken()
      const response = await fetch('/api/admin/umkm', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          id,
          action: 'activate'
        })
      })

      if (!response.ok) {
        throw new Error('Failed to activate account')
      }

      // Update local state
      setAccounts(
        accounts.map((account) =>
          account.id === id ? { ...account, status: 'active' } : account
        )
      )

      toast({
        title: "Berhasil",
        description: `Akun ${name} telah diaktifkan`,
      })
    } catch (error) {
      console.error('Error activating account:', error)
      toast({
        title: "Error",
        description: "Gagal mengaktifkan akun UMKM",
        variant: "destructive",
      })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingId) return

    try {
      const token = AuthClient.getAccessToken()
      const response = await fetch(`/api/admin/umkm?id=${deletingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to delete account')
      }

      setAccounts(accounts.filter((account) => account.id !== deletingId))
      toast({
        title: "Berhasil dihapus",
        description: `Akun UMKM telah dihapus dari sistem`,
      })
      setDeleteDialogOpen(false)
      setDeletingId(null)
    } catch (error) {
      console.error('Error deleting account:', error)
      toast({
        title: "Error",
        description: "Gagal menghapus akun UMKM",
        variant: "destructive",
      })
    }
  }

  const handleSave = async () => {
    if (!formData.name) {
      toast({
        title: "Error",
        description: "Nama UMKM harus diisi",
        variant: "destructive",
      })
      return
    }

    // For add mode, owner_user_id is required
    if (!editingId && !formData.owner_user_id) {
      toast({
        title: "Error",
        description: "Pemilik warung harus dipilih",
        variant: "destructive",
      })
      return
    }

    try {
      const token = AuthClient.getAccessToken()
      
      if (editingId !== null) {
        // Update existing account
        const response = await fetch('/api/admin/umkm', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            id: editingId,
            name: formData.name,
            owner: formData.owner,
            email: formData.email,
            category: formData.category,
            village: formData.village,
            address: formData.address,
            phone: formData.phone,
            description: formData.description
          })
        })

        if (!response.ok) {
          throw new Error('Failed to update account')
        }

        // Update local state
        setAccounts(
          accounts.map((account) => 
            account.id === editingId 
              ? { 
                  ...account, 
                  name: formData.name,
                  owner: formData.owner,
                  email: formData.email,
                  category: formData.category,
                  village: formData.village
                } 
              : account
          )
        )
        
        toast({
          title: "Berhasil diperbarui",
          description: `Akun ${formData.name} telah diperbarui`,
        })
      } else {
        // Create new account
        const response = await fetch('/api/admin/umkm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: formData.name,
            owner_user_id: formData.owner_user_id,
            category: formData.category,
            village: formData.village,
            address: formData.address,
            phone: formData.phone,
            description: formData.description
          })
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'Failed to create account')
        }

        const result = await response.json()
        
        // Refresh list
        await fetchAccounts()
        
        toast({
          title: "Berhasil ditambahkan",
          description: `Akun ${formData.name} telah ditambahkan`,
        })
      }
      setOpenDialog(false)
    } catch (error: any) {
      console.error('Error saving account:', error)
      toast({
        title: "Error",
        description: error.message || "Gagal menyimpan akun UMKM",
        variant: "destructive",
      })
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Kelola Akun UMKM</h1>
          <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild>
              <Button onClick={handleAdd} className="gap-2">
                <Plus className="h-4 w-4" />
                Tambah Akun
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? "Edit Akun UMKM" : "Tambah Akun UMKM"}</DialogTitle>
                <DialogDescription>
                  {editingId ? "Ubah informasi akun UMKM" : "Isi form untuk menambahkan akun UMKM baru"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Nama UMKM</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Warung Bu Siti"
                  />
                </div>
                {!editingId && (
                  <div>
                    <Label htmlFor="owner">Nama Pemilik</Label>
                    <Select 
                      value={formData.owner_user_id} 
                      onValueChange={(value) => {
                        const selectedUser = availableUsers.find(u => u.id === value)
                        setFormData({ 
                          ...formData, 
                          owner_user_id: value,
                          owner: selectedUser?.name || '',
                          email: selectedUser?.email || '',
                          phone: selectedUser?.phone || ''
                        })
                      }}
                    >
                      <SelectTrigger id="owner">
                        <SelectValue placeholder="Pilih pemilik warung" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableUsers.length === 0 ? (
                          <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                            Tidak ada user yang tersedia
                          </div>
                        ) : (
                          availableUsers.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.name} - {user.email}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {editingId && (
                  <div>
                    <Label>Nama Pemilik</Label>
                    <Input
                      value={formData.owner}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                )}
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={formData.email}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div>
                  <Label htmlFor="category">Kategori</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value as WarungCategory })}>
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Aneka Nasi">Aneka Nasi</SelectItem>
                      <SelectItem value="Bakso dan Aneka Nasi">Bakso dan Aneka Nasi</SelectItem>
                      <SelectItem value="Seblak">Seblak</SelectItem>
                      <SelectItem value="Aneka Nasi dan Sate">Aneka Nasi dan Sate</SelectItem>
                      <SelectItem value="Cemilan">Cemilan</SelectItem>
                      <SelectItem value="Minuman">Minuman</SelectItem>
                      <SelectItem value="Bakso">Bakso</SelectItem>
                      <SelectItem value="Cemilan dan Minuman">Cemilan dan Minuman</SelectItem>
                      <SelectItem value="Bakso Mie Ayam dan Seblak">Bakso, Mie Ayam dan Seblak</SelectItem>
                      <SelectItem value="Sate">Sate</SelectItem>
                      <SelectItem value="Non Halal">Non Halal</SelectItem>
                      <SelectItem value="Bakso Mie Ayam dan Minuman">Bakso, Mie Ayam dan Minuman</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="village">Desa</Label>
                  <Select value={formData.village} onValueChange={(value) => setFormData({ ...formData, village: value })}>
                    <SelectTrigger id="village">
                      <SelectValue placeholder="Pilih desa" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Kelurahan Banjit">Kelurahan Banjit</SelectItem>
                      <SelectItem value="Kampung Argo Mulyo">Kampung Argo Mulyo</SelectItem>
                      <SelectItem value="Kampung Bali Sadhar">Kampung Bali Sadhar</SelectItem>
                      <SelectItem value="Kampung Danamulyo">Kampung Danamulyo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2 justify-end pt-4">
                  <Button variant="outline" onClick={() => setOpenDialog(false)}>
                    Batal
                  </Button>
                  <Button onClick={handleSave}>Simpan</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cari nama warung atau pemilik..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {/* Table */}
        {!loading && (
        <Card>
          <CardHeader>
            <CardTitle>Daftar Akun UMKM ({filteredAccounts.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Nama UMKM</th>
                    <th className="text-left p-4 font-medium">Pemilik</th>
                    <th className="text-left p-4 font-medium">Email</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id} className="border-b hover:bg-muted/50">
                      <td className="p-4">
                        <p className="font-medium">{account.name}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm">{account.owner}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm text-muted-foreground">{account.email}</p>
                      </td>
                      <td className="p-4">
                        <Badge 
                          variant={account.status === 'active' ? 'default' : 'secondary'}
                          className={account.status === 'active' ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-500 hover:bg-gray-600'}
                        >
                          {account.status === 'active' ? '✓ Aktif' : account.status === 'inactive' ? '○ Nonaktif' : account.status === 'suspended' ? '⊗ Suspended' : account.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          {account.status === 'inactive' && (
                            <Button 
                              variant="default" 
                              size="sm" 
                              onClick={() => handleActivate(account.id, account.name)} 
                              className="gap-1 bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Aktivasi
                            </Button>
                          )}
                          <Button variant="outline" size="sm" onClick={() => handleEdit(account)} className="gap-1">
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteClick(account.id, account.name)}
                            className="gap-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
        )}

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Konfirmasi Hapus Akun</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Apakah Anda yakin ingin menghapus akun UMKM ini? Tindakan ini tidak dapat dibatalkan.
              </p>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
                  Batal
                </Button>
                <Button variant="destructive" onClick={handleDeleteConfirm}>
                  Hapus
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  )
}

// Protect this route - only 'admin' role can access
export default withAuth(AdminUMKMPage, 'admin')
