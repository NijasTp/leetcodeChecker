import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '../../../../lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('admin_session');

    // Secure auth check
    if (!session || session.value !== 'authenticated') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only logged-in administrators can clear fines' },
        { status: 401 }
      );
    }

    const { username } = await request.json();

    if (!username) {
      return NextResponse.json(
        { success: false, error: 'Username is required to clear outstanding fines' },
        { status: 400 }
      );
    }

    // Update user record: reset fine, set fine_cleared to true, reset consecutive misses
    const { error: updateError } = await supabaseAdmin
      .from('tracked_users')
      .update({
        total_fine: 0.00,
        consecutive_missed_days: 0,
        fine_cleared: true
      })
      .eq('leetcode_username', username);

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json({ success: true, cleared: username });
  } catch (err: any) {
    console.error('Clear fine error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error while resetting fines' },
      { status: 500 }
    );
  }
}
