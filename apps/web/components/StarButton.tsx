'use client';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toggleStar } from '@/app/actions';

export function StarButton({ entryId, on }: { entryId: number; on: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button type="button" className={'star' + (on ? ' on' : '')} disabled={pending} aria-pressed={on}
    onClick={() => start(async () => { await toggleStar(entryId, !on); router.refresh(); })}>{on ? '⭐ Highlighted' : '☆ Highlight'}</button>;
}
