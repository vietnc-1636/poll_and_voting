'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createPollSchema, type CreatePollInput } from '@/lib/validations/poll.schema';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Plus, X } from 'lucide-react';

export default function PollForm() {
  const router = useRouter();
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [createdPoll, setCreatedPoll] = useState<{ id: string; link: string } | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CreatePollInput>({
    resolver: zodResolver(createPollSchema),
    defaultValues: {
      question: '',
      visibility_mode: 'live',
      choices: [
        { text: '', position: 1 },
        { text: '', position: 2 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'choices',
  });

  const onSubmit = async (data: CreatePollInput) => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/polls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to create poll');
      }

      const pollId = result.data.id;
      const shareableLink = `${window.location.origin}/p/${pollId}`;
      
      setCreatedPoll({ id: pollId, link: shareableLink });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (createdPoll) {
      navigator.clipboard.writeText(createdPoll.link);
      alert('Link copied to clipboard!');
    }
  };

  if (createdPoll) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Poll Created Successfully! 🎉</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Shareable Link
            </label>
            <div className="flex gap-2">
              <Input value={createdPoll.link} readOnly />
              <Button onClick={copyToClipboard} variant="outline">
                Copy
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => router.push(createdPoll.link)}>
              View Poll
            </Button>
            <Button onClick={() => router.push('/dashboard/polls')} variant="secondary">
              My Polls
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Poll</CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="question" className="block text-sm font-medium text-gray-700 mb-1">
              Question *
            </label>
            <textarea
              id="question"
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              placeholder="What's your question?"
              {...register('question')}
            />
            {errors.question && (
              <p className="mt-1 text-sm text-red-600">{errors.question.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="deadline" className="block text-sm font-medium text-gray-700 mb-1">
              Deadline *
            </label>
            <Input
              id="deadline"
              type="datetime-local"
              error={errors.deadline?.message}
              {...register('deadline')}
            />
            <p className="mt-1 text-xs text-gray-500">
              Must be between 1 minute and 90 days from now
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Choices * (min 2, max 10)
            </label>
            <div className="space-y-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex gap-2">
                  <Input
                    placeholder={`Choice ${index + 1}`}
                    error={errors.choices?.[index]?.text?.message}
                    {...register(`choices.${index}.text`)}
                  />
                  <input type="hidden" {...register(`choices.${index}.position`)} value={index + 1} />
                  {fields.length > 2 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => remove(index)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            {fields.length < 10 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ text: '', position: fields.length + 1 })}
                className="mt-2"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Choice
              </Button>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Result Visibility *
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="live"
                  {...register('visibility_mode')}
                  className="text-blue-600"
                />
                <div>
                  <p className="font-medium">Live</p>
                  <p className="text-xs text-gray-500">Results visible immediately after voting</p>
                </div>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="hidden"
                  {...register('visibility_mode')}
                  className="text-blue-600"
                />
                <div>
                  <p className="font-medium">Hidden</p>
                  <p className="text-xs text-gray-500">Results visible only after deadline</p>
                </div>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="creator-only"
                  {...register('visibility_mode')}
                  className="text-blue-600"
                />
                <div>
                  <p className="font-medium">Creator Only</p>
                  <p className="text-xs text-gray-500">Only you can see results</p>
                </div>
              </label>
            </div>
            {errors.visibility_mode && (
              <p className="mt-1 text-sm text-red-600">{errors.visibility_mode.message}</p>
            )}
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Create Poll
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
