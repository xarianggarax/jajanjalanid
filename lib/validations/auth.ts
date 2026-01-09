import { z } from 'zod'
import { UserRole } from '@/types/user'

export const registerSchema = z.object({
  name: z.string().min(3, 'Nama minimal 3 karakter').max(100, 'Nama maksimal 100 karakter'),
  email: z.string().email('Format email tidak valid'),
  phone: z.string().regex(/^08\d{8,11}$/, 'Format nomor telepon tidak valid (08xxxxxxxxxx)').optional(),
  password: z
    .string()
    .min(8, 'Password minimal 8 karakter')
    .regex(/[a-z]/, 'Password harus mengandung huruf kecil')
    .regex(/[A-Z]/, 'Password harus mengandung huruf besar')
    .regex(/[0-9]/, 'Password harus mengandung angka'),
  role: z.nativeEnum(UserRole, {
    errorMap: () => ({ message: 'Role harus admin atau warung' }),
  }),
})

export type RegisterInput = z.infer<typeof registerSchema>
