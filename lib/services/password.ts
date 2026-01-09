import bcrypt from 'bcryptjs'

const SALT_ROUNDS = 10

export class PasswordService {
  static async hash(password: string): Promise<string> {
    return await bcrypt.hash(password, SALT_ROUNDS)
  }

  static async verify(password: string, hash: string): Promise<boolean> {
    return await bcrypt.compare(password, hash)
  }

  static validate(password: string): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    if (password.length < 8) {
      errors.push('Password minimal 8 karakter')
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password harus mengandung huruf kecil')
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password harus mengandung huruf besar')
    }

    if (!/[0-9]/.test(password)) {
      errors.push('Password harus mengandung angka')
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }
}
