import React, { createContext, useContext } from 'react';
import { useLiveFeed } from './client';

type LiveFeedValue = ReturnType<typeof useLiveFeed>;

const FeedContext = createContext<LiveFeedValue | null>(null);

export function FeedProvider({
  intervalMs = 5000,
  children,
}: {
  intervalMs?: number;
  children: React.ReactNode;
}) {
  const feed = useLiveFeed(intervalMs);
  return React.createElement(FeedContext.Provider, { value: feed }, children);
}

export function useFeed(): LiveFeedValue {
  const ctx = useContext(FeedContext);
  if (!ctx) {
    throw new Error('useFeed must be used inside FeedProvider');
  }
  return ctx;
}
