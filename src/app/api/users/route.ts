import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '../../../lib/supabase';
import { getPreviousDateString, getCurrentLeetcodeDate } from '../../../lib/dateUtils';

// Helper to parse username from LeetCode URL or raw string
const parseUsername = (input: string): string => {
  if (!input) return '';
  const trimmed = input.trim();
  if (trimmed.includes('leetcode.com/')) {
    try {
      const parts = trimmed.split('/');
      const filteredParts = parts.filter(Boolean);
      
      const uIndex = filteredParts.indexOf('u');
      if (uIndex !== -1 && filteredParts[uIndex + 1]) {
        return filteredParts[uIndex + 1].split(/[?#]/)[0];
      }
      
      const domainIndex = filteredParts.findIndex(p => p.includes('leetcode.com'));
      if (domainIndex !== -1 && filteredParts[domainIndex + 1]) {
        return filteredParts[domainIndex + 1].split(/[?#]/)[0];
      }
    } catch (e) {
      console.error('Failed to parse URL username:', e);
    }
  }
  return trimmed.split(/[?#]/)[0];
};

// GET: Retrieve tracked users from Supabase with all stats (Public read)
export async function GET() {
  try {
    const { data: users, error } = await supabaseAdmin
      .from('tracked_users')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, users: users || [] });
  } catch (err: any) {
    console.error('Fetch users error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Database query failed' },
      { status: 500 }
    );
  }
}

// POST: Add a user (Requires Admin authentication)
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('admin_session');

    // Secure auth check
    if (!session || session.value !== 'authenticated') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Only administrators can add users' },
        { status: 401 }
      );
    }

    const { name, input } = await request.json();
    
    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Display name is required' },
        { status: 400 }
      );
    }

    const username = parseUsername(input);

    if (!username) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid username or LeetCode link' },
        { status: 400 }
      );
    }

    // 1. Check if user already exists in our tracked list
    const { data: existingUser } = await supabaseAdmin
      .from('tracked_users')
      .select('leetcode_username')
      .eq('leetcode_username', username)
      .maybeSingle();

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: `User "${username}" is already tracked on this dashboard` },
        { status: 400 }
      );
    }

    // 2. Validate user profile on LeetCode API (fetching base profile)
    try {
      const apiRes = await fetch(`https://alfa-leetcode-api.onrender.com/${username}`);
      if (!apiRes.ok) {
        throw new Error(`Profile check failed with status ${apiRes.status}`);
      }
      
      const apiData = await apiRes.json();
      
      // If the response does not return the verified username field or contains errors, profile does not exist.
      if (!apiData.username) {
        return NextResponse.json(
          { success: false, error: `User "${username}" does not exist on LeetCode` },
          { status: 404 }
        );
      }
    } catch (apiErr) {
      console.warn('LeetCode API validation warning:', apiErr);
      return NextResponse.json(
        { success: false, error: `Unable to validate LeetCode profile "${username}" right now. Please try again.` },
        { status: 502 }
      );
    }

    // Initial check date is yesterday (based on 6 AM rollover)
    const yesterdayDate = getPreviousDateString(getCurrentLeetcodeDate());

    // 3. Save to database
    const { error: insertError } = await supabaseAdmin
      .from('tracked_users')
      .insert([{ 
        name: name.trim(), 
        leetcode_username: username,
        current_streak: 0,
        max_streak: 0,
        consecutive_missed_days: 0,
        total_fine: 0,
        fine_cleared: false,
        last_checked_date: yesterdayDate
      }]);

    if (insertError) {
      throw insertError;
    }

    return NextResponse.json({ success: true, username });
  } catch (err: any) {
    console.error('Add user error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error while saving user' },
      { status: 500 }
    );
  }
}

// DELETE: Remove a tracked user (Requires Admin authentication)
export async function DELETE(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('admin_session');

    // Secure auth check
    if (!session || session.value !== 'authenticated') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized operation' },
        { status: 401 }
      );
    }

    const { username } = await request.json();

    if (!username) {
      return NextResponse.json(
        { success: false, error: 'Username is required for deletion' },
        { status: 400 }
      );
    }

    const { error: deleteError } = await supabaseAdmin
      .from('tracked_users')
      .delete()
      .eq('leetcode_username', username);

    if (deleteError) {
      throw deleteError;
    }

    return NextResponse.json({ success: true, deleted: username });
  } catch (err: any) {
    console.error('Delete user error:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Internal server error while deleting user' },
      { status: 500 }
    );
  }
}
