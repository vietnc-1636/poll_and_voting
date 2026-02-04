import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { formatErrorResponse, formatSuccessResponse } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      return NextResponse.json(
        formatErrorResponse(error.message, 500),
        { status: 500 }
      );
    }

    return NextResponse.json(
      formatSuccessResponse(null, 'Signed out successfully')
    );
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      formatErrorResponse(error, 500),
      { status: 500 }
    );
  }
}
