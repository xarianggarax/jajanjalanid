import { NextRequest, NextResponse } from 'next/server';
import { JWTService } from '@/lib/services/jwt';
import { WarungRepository } from '@/lib/db/warungRepository';
import { UserRepository } from '@/lib/db/userRepository';
import { PasswordService } from '@/lib/services/password';
import { UserRole, UserStatus } from '@/types/user';

// Middleware to verify admin token
async function withAdmin(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const decoded = JWTService.verifyAccessToken(token);
    
    if (decoded.role !== 'admin') {
      return null;
    }

    return decoded;
  } catch (error) {
    console.error('Auth error:', error);
    return null;
  }
}

// GET - List all UMKM accounts with their warung data
export async function GET(request: NextRequest) {
  const admin = await withAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Get all warungs
    const warungs = await WarungRepository.findAll();
    
    // For each warung, get the associated user data
    const umkmList = await Promise.all(
      warungs.map(async (warung: any) => {
        const user = await UserRepository.findById(warung.owner_user_id);
        return {
          id: warung.id,
          name: warung.name,
          owner: user?.name || 'Unknown',
          email: user?.email || '',
          category: warung.category,
          village: warung.address || '',
          status: user?.status || 'inactive',
          is_active: warung.is_active,
          owner_id: warung.owner_user_id
        };
      })
    );

    return NextResponse.json({ data: umkmList });
  } catch (error) {
    console.error('Error fetching UMKM:', error);
    return NextResponse.json(
      { error: 'Failed to fetch UMKM data' },
      { status: 500 }
    );
  }
}

// POST - Create new UMKM account
export async function POST(request: NextRequest) {
  const admin = await withAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { name, owner_user_id, category, village, address, phone, description } = body;

    // Validate required fields
    if (!name || !owner_user_id) {
      return NextResponse.json(
        { error: 'Missing required fields: name, owner_user_id' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await UserRepository.findById(owner_user_id);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Check if user already has a warung
    const existingWarung = await WarungRepository.findByOwnerId(owner_user_id);
    if (existingWarung) {
      return NextResponse.json(
        { error: 'User already has a warung' },
        { status: 400 }
      );
    }

    // Create warung
    const warung = await WarungRepository.create({
      owner_user_id,
      name,
      category: category || 'Lainnya',
      description: description || '',
      address: village || address || '',
      lat: 0,
      lng: 0,
      open_hours: '',
      whatsapp_number: phone || '',
      logo_url: '',
      is_active: true
    });

    return NextResponse.json({
      message: 'UMKM account created successfully',
      data: {
        id: warung.id,
        name,
        owner: user.name,
        email: user.email,
        category: category || 'Lainnya'
      }
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating UMKM:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create UMKM account' },
      { status: 500 }
    );
  }
}

// PUT - Update UMKM account
export async function PUT(request: NextRequest) {
  const admin = await withAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { id, name, owner, email, category, village, address, phone, description } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Missing UMKM ID' },
        { status: 400 }
      );
    }

    // Get warung data
    const warung = await WarungRepository.findById(id);
    if (!warung) {
      return NextResponse.json(
        { error: 'UMKM not found' },
        { status: 404 }
      );
    }

    // Update user data if provided
    if (owner || email) {
      await UserRepository.update(warung.owner_user_id, {
        ...(owner && { name: owner }),
        ...(email && { email }),
      });
    }

    // Update warung data
    await WarungRepository.update(id, {
      ...(name && { name }),
      ...(category && { category }),
      ...(village && { address: village }),
      ...(address && { address }),
      ...(phone && { whatsapp_number: phone }),
      ...(description && { description }),
    });

    return NextResponse.json({
      message: 'UMKM account updated successfully',
      data: { id, name, owner, email }
    });
  } catch (error: any) {
    console.error('Error updating UMKM:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update UMKM account' },
      { status: 500 }
    );
  }
}

// DELETE - Delete UMKM account
export async function DELETE(request: NextRequest) {
  const admin = await withAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Missing UMKM ID' },
        { status: 400 }
      );
    }

    // Get warung data to get owner_id
    const warung = await WarungRepository.findById(id);
    if (!warung) {
      return NextResponse.json(
        { error: 'UMKM not found' },
        { status: 404 }
      );
    }

    // Delete warung first
    await WarungRepository.delete(id);

    // Delete user account
    await UserRepository.delete(warung.owner_user_id);

    return NextResponse.json({
      message: 'UMKM account deleted successfully'
    });
  } catch (error: any) {
    console.error('Error deleting UMKM:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete UMKM account' },
      { status: 500 }
    );
  }
}

// PATCH - Activate/Deactivate UMKM account
export async function PATCH(request: NextRequest) {
  const admin = await withAdmin(request);
  if (!admin) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const { id, action } = body;

    if (!id || !action) {
      return NextResponse.json(
        { error: 'Missing UMKM ID or action' },
        { status: 400 }
      );
    }

    // Get warung data
    const warung = await WarungRepository.findById(id);
    if (!warung) {
      return NextResponse.json(
        { error: 'UMKM not found' },
        { status: 404 }
      );
    }

    if (action === 'activate') {
      // Activate user account
      await UserRepository.update(warung.owner_user_id, {
        status: UserStatus.ACTIVE
      });

      // Activate warung
      await WarungRepository.update(id, {
        is_active: true
      });

      return NextResponse.json({
        message: 'UMKM account activated successfully',
        data: { id, status: 'active' }
      });
    } else if (action === 'deactivate') {
      // Deactivate user account
      await UserRepository.update(warung.owner_user_id, {
        status: UserStatus.INACTIVE
      });

      // Deactivate warung
      await WarungRepository.update(id, {
        is_active: false
      });

      return NextResponse.json({
        message: 'UMKM account deactivated successfully',
        data: { id, status: 'inactive' }
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action. Use "activate" or "deactivate"' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Error updating UMKM status:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update UMKM status' },
      { status: 500 }
    );
  }
}
