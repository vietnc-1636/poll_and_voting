import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createPollSchema } from '@/lib/validations/poll.schema';
import { formatErrorResponse, formatSuccessResponse } from '@/lib/utils/errors';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(formatErrorResponse('Unauthorized', 401), { status: 401 });
    }

    const body = await request.json();

    // Validate input
    const validation = createPollSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        formatErrorResponse(validation.error.issues[0].message, 400),
        { status: 400 }
      );
    }

    const { question, deadline, visibility_mode, choices } = validation.data;

    // Create poll
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({
        creator_id: user.id,
        question,
        deadline,
        visibility_mode,
        status: 'active',
      })
      .select()
      .single();

    if (pollError || !poll) {
      console.error('Poll creation error:', pollError);
      return NextResponse.json(formatErrorResponse('Failed to create poll', 500), {
        status: 500,
      });
    }

    // Create choices
    const choicesData = choices.map((choice) => ({
      poll_id: poll.id,
      text: choice.text,
      position: choice.position,
    }));

    const { error: choicesError } = await supabase.from('choices').insert(choicesData);

    if (choicesError) {
      console.error('Choices creation error:', choicesError);
      // Rollback: delete poll
      await supabase.from('polls').delete().eq('id', poll.id);
      return NextResponse.json(formatErrorResponse('Failed to create poll choices', 500), {
        status: 500,
      });
    }

    // Fetch complete poll with choices
    const { data: completePoll, error: fetchError } = await supabase
      .from('polls')
      .select(
        `
        *,
        choices (*)
      `
      )
      .eq('id', poll.id)
      .single();

    if (fetchError) {
      console.error('Fetch poll error:', fetchError);
    }

    return NextResponse.json(
      formatSuccessResponse(completePoll || poll, 'Poll created successfully'),
      { status: 201 }
    );
  } catch (error) {
    console.error('Create poll error:', error);
    return NextResponse.json(formatErrorResponse(error, 500), { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(formatErrorResponse('Unauthorized', 401), { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const order = searchParams.get('order') || 'desc';

    const offset = (page - 1) * limit;

    // Build query
    let query = supabase
      .from('polls')
      .select('*, choices(*)', { count: 'exact' })
      .eq('creator_id', user.id);

    // Apply status filter
    if (status && ['active', 'closed', 'expired'].includes(status)) {
      query = query.eq('status', status);
    }

    // Apply sorting
    const validSortFields = ['created_at', 'deadline', 'total_votes'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const sortOrder = order === 'asc';
    
    query = query.order(sortField, { ascending: sortOrder });

    // Apply pagination
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) {
      console.error('Fetch polls error:', error);
      return NextResponse.json(formatErrorResponse('Failed to fetch polls', 500), {
        status: 500,
      });
    }

    const totalPages = Math.ceil((count || 0) / limit);

    return NextResponse.json({
      data,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Get polls error:', error);
    return NextResponse.json(formatErrorResponse(error, 500), { status: 500 });
  }
}
