import PollForm from '@/components/poll/PollForm';

// Disable static rendering for this page due to client component usage
export const dynamic = 'force-dynamic';

export default function NewPollPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <PollForm />
      </div>
    </div>
  );
}
