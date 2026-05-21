import React from 'react';
import { Clock, UserCheck, UserX } from 'lucide-react';

interface CounterStatusBarProps {
  isOpen: boolean;
  waitTimeMins?: number;
  consultantStatus: 'available' | 'busy' | 'offline';
}

export function CounterStatusBar({
  isOpen,
  waitTimeMins = 0,
  consultantStatus,
}: CounterStatusBarProps) {
  return (
    <div className="w-full bg-surface border-b border-border py-2 px-4 md:px-8 flex flex-col md:flex-row items-center justify-between text-xs md:text-sm font-body text-text-secondary z-50 relative">
      <div className="flex items-center space-x-4 mb-2 md:mb-0">
        <div className="flex items-center space-x-2">
          <div
            className={`w-2 h-2 rounded-full ${
              isOpen ? 'bg-accent-primary animate-pulse' : 'bg-red-500'
            }`}
          />
          <span className="uppercase tracking-wider font-semibold">
            Store {isOpen ? 'Open' : 'Closed'}
          </span>
        </div>

        {isOpen && (
          <>
            <div className="hidden md:block w-px h-4 bg-border" />
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-accent-secondary" />
              <span>Current Wait: {waitTimeMins} mins</span>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center space-x-2">
        {consultantStatus === 'available' ? (
          <UserCheck className="w-4 h-4 text-green-500" />
        ) : consultantStatus === 'busy' ? (
          <Clock className="w-4 h-4 text-accent-secondary" />
        ) : (
          <UserX className="w-4 h-4 text-red-500" />
        )}
        <span>
          Expert Consultations:{' '}
          <span className="text-text-primary uppercase tracking-wider font-semibold">
            {consultantStatus}
          </span>
        </span>
      </div>
    </div>
  );
}
