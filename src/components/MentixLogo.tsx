interface MentixLogoProps {
  /** `paper` renders white wordmark text for dark backgrounds; `ink` renders dark text for light backgrounds. */
  tone?: 'ink' | 'paper';
  className?: string;
}

export default function MentixLogo({ tone = 'ink', className = '' }: MentixLogoProps) {
  return (
    <span className={`logoLockup logo-${tone}${className ? ` ${className}` : ''}`}>
      <svg className="logoMark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" fill="#183efa" />
        <circle cx="10.5" cy="21" r="2.3" fill="#ffffff" />
        <circle cx="15" cy="10.5" r="2.3" fill="#ffffff" />
        <circle cx="19" cy="20.5" r="2.6" fill="#a7d94d" />
        <circle cx="23.5" cy="12.5" r="2.2" fill="#ffffff" />
        <circle cx="12.6" cy="15.6" r="1.4" fill="#ffffff" opacity="0.55" />
      </svg>
      <span className="logoWord">Mentix</span>
    </span>
  );
}
