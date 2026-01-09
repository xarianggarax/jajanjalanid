import { NextRequest, NextResponse } from 'next/server'
import clientPromise from '@/lib/mongodb'
import { PasswordService } from '@/lib/services/password'

export async function POST(request: NextRequest) {
  try {
    const client = await clientPromise
    const db = client.db('JajanJalanId')
    const collection = db.collection('users')

    // Get all users
    const users = await collection.find({}).toArray()

    const updates = []
    let hashedCount = 0
    let alreadyHashedCount = 0
    let renamedCount = 0

    for (const user of users) {
      // Get password from either field name
      const currentPassword = user.Password || user.password_hash
      
      if (!currentPassword) {
        updates.push({
          email: user.email,
          name: user.name,
          status: 'no_password_field',
        })
        continue
      }

      // Check if password is already hashed (bcrypt hashes start with $2a$, $2b$, or $2y$)
      const isHashed = /^\$2[ayb]\$/.test(currentPassword)
      
      const updateData: any = {}
      
      // Rename field from password_hash to Password if needed
      if (user.password_hash && !user.Password) {
        updateData.$rename = { password_hash: 'Password' }
        renamedCount++
      }
      
      if (!isHashed) {
        const hashedPassword = await PasswordService.hash(currentPassword)
        
        // If we're renaming, we need to do it in two steps
        if (updateData.$rename) {
          await collection.updateOne(
            { _id: user._id },
            { $rename: { password_hash: 'Password' } }
          )
          await collection.updateOne(
            { _id: user._id },
            { $set: { Password: hashedPassword } }
          )
        } else {
          await collection.updateOne(
            { _id: user._id },
            { $set: { Password: hashedPassword } }
          )
        }

        updates.push({
          email: user.email,
          name: user.name,
          oldPassword: currentPassword,
          status: 'hashed',
        })
        hashedCount++
      } else {
        // If already hashed but need to rename field
        if (updateData.$rename) {
          await collection.updateOne(
            { _id: user._id },
            updateData
          )
        }
        
        updates.push({
          email: user.email,
          name: user.name,
          status: 'already_hashed',
        })
        alreadyHashedCount++
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Password field renamed and hashing completed',
      totalUsers: users.length,
      renamedCount,
      hashedCount,
      alreadyHashedCount,
      updates,
    })
  } catch (error: any) {
    return NextResponse.json({ 
      success: false,
      error: error.message 
    }, { status: 500 })
  }
}
