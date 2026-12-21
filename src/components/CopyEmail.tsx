import { useState } from 'react';

export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={`mxBtn mxBtn--glass copyEmail${copied ? ' is-copied' : ''}`}
      onClick={copy}
      aria-live="polite"
    >
      {copied ? 'Copied to clipboard' : `Copy ${email}`}
      <span className="mxBtnIcon" aria-hidden="true">
        {copied ? '✓' : '+'}
      </span>
    </button>
  );
}
