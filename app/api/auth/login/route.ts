import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validations/auth.schema';
import { formatErrorResponse, formatSuccessResponse } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validation = loginSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        formatErrorResponse(validation.error.issues[0].message, 400),
        { status: 400 }
      );
    }

    const { email, password } = validation.data;
    const supabase = await createClient();

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return NextResponse.json(
        formatErrorResponse('Invalid email or password', 401),
        { status: 401 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        formatErrorResponse('Failed to sign in', 500),
        { status: 500 }
      );
    }

    return NextResponse.json(
      formatSuccessResponse(
        {
          user: {
            id: authData.user.id,
            email: authData.user.email,
          },
        },
        'Signed in successfully'
      )
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      formatErrorResponse(error, 500),
      { status: 500 }
    );
  }
}
