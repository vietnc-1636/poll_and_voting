import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { registerSchema } from '@/lib/validations/auth.schema';
import { formatErrorResponse, formatSuccessResponse } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validate input
    const validation = registerSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        formatErrorResponse(validation.error.issues[0].message, 400),
        { status: 400 }
      );
    }

    const { email, password, displayName } = validation.data;
    const supabase = await createClient();

    // Register user with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      return NextResponse.json(
        formatErrorResponse(authError.message, 400),
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        formatErrorResponse('Failed to create user', 500),
        { status: 500 }
      );
    }

    // Create user profile
    if (displayName) {
      const { error: profileError } = await supabase
        .from('user_profiles')
        .insert({
          id: authData.user.id,
          display_name: displayName,
        });

      if (profileError) {
        console.error('Failed to create user profile:', profileError);
      }
    }

    return NextResponse.json(
      formatSuccessResponse(
        {
          user: {
            id: authData.user.id,
            email: authData.user.email,
          },
        },
        'Account created successfully'
      ),
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      formatErrorResponse(error, 500),
      { status: 500 }
    );
  }
}
