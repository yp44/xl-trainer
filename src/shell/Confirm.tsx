/** Inline confirmation used by the shell screens. */
import { useEffect, useRef } from 'react';

/** Inline confirmation; focus moves to its first button when it opens. */
export function Confirm({
  question,
  yes,
  onYes,
  onNo,
  no = 'Non, garder',
  danger = false,
}: {
  question: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
  no?: string;
  danger?: boolean;
}) {
  const yesRef = useRef<HTMLButtonElement>(null);
  useEffect(() => yesRef.current?.focus(), []);
  return (
    <div className="confirm" role="group" aria-label={question}>
      <p>{question}</p>
      <button ref={yesRef} type="button" className={danger ? 'danger' : 'primary'} onClick={onYes}>
        {yes}
      </button>{' '}
      <button type="button" onClick={onNo}>
        {no}
      </button>
    </div>
  );
}
