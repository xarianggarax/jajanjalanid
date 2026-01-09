export enum WarungCategory {
  ANEKA_NASI = 'Aneka Nasi',
  BAKSO_ANEKA_NASI = 'Bakso dan Aneka Nasi',
  SEBLAK = 'Seblak',
  ANEKA_NASI_SATE = 'Aneka Nasi dan Sate',
  CEMILAN = 'Cemilan',
  MINUMAN = 'Minuman',
  BAKSO = 'Bakso',
  CEMILAN_MINUMAN = 'Cemilan dan Minuman',
  BAKSO_MIE_AYAM_SEBLAK = 'Bakso Mie Ayam dan Seblak',
  SATE = 'Sate',
  NON_HALAL = 'Non Halal',
  BAKSO_MIE_AYAM_MINUMAN = 'Bakso Mie Ayam dan Minuman'
}

export interface Warung {
  id: string
  owner_user_id: string
  name: string
  category?: WarungCategory
  description?: string
  address?: string
  village?: string
  lat?: number
  lng?: number
  open_hours?: string
  whatsapp_number?: string
  logo_url?: string
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface CreateWarungInput {
  owner_user_id: string
  name: string
  category?: WarungCategory
  description?: string
  address?: string
  village?: string
  lat?: number
  lng?: number
  open_hours?: string
  whatsapp_number?: string
  logo_url?: string
  is_active?: boolean
}

export interface UpdateWarungInput {
  name?: string
  category?: WarungCategory
  description?: string
  address?: string
  village?: string
  lat?: number
  lng?: number
  open_hours?: string
  whatsapp_number?: string
  logo_url?: string
  is_active?: boolean
}
