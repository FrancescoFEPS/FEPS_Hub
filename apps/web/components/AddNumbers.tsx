'use client';
import { useActionState } from 'react';
import { addNumbersAction } from '@/app/books/actions';

export function AddNumbers({ kind, example }: { kind: 'isbn' | 'kbr'; example: string }) {
  const [state, action, pending] = useActionState(addNumbersAction, null);
  return (
    <form action={action} className="f" style={{ marginTop: 12 }}>
      <input type="hidden" name="kind" value={kind} />
      <label>Add numbers <span className="hint">(one per line, e.g. {example})</span><textarea name="numbers" required /></label>
      <div className="row"><button className="go" type="submit" disabled={pending}>Add to the free numbers</button>{state && <span className="hint">{state.message}</span>}</div>
    </form>
  );
}
