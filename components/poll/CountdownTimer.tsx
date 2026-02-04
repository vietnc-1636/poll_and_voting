'use client';

import { useEffect, useState } from 'react';
import { getTimeRemaining, formatCountdown } from '@/lib/utils/timezone';
import { Clock } from 'lucide-react';

interface CountdownTimerProps {
  deadline: string;
  onExpire?: () => void;
}

export default function CountdownTimer({ deadline, onExpire }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState(getTimeRemaining(deadline));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = getTimeRemaining(deadline);
      setTimeLeft(remaining);

      if (remaining.isExpired && onExpire) {
        onExpire();
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline, onExpire]);

  if (timeLeft.isExpired) {
    return (
      <div className="flex items-center gap-2 text-red-600 font-medium">
        <Clock className="h-5 w-5" />
        <span>Voting closed</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-gray-700">
      <Clock className="h-5 w-5" />
      <span className="font-medium">Time remaining: {formatCountdown(deadline)}</span>
    </div>
  );
}
