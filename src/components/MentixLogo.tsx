interface MentixLogoProps {
  /** `paper` renders white wordmark text for dark backgrounds; `ink` renders the page ink color. */
  tone?: 'ink' | 'paper';
  className?: string;
}

/**
 * Mentix wordmark. The company logo file is not in the repositories, so the
 * site uses a clean typographic wordmark until the official logo is supplied.
 */
export default function MentixLogo({ tone = 'ink', className = '' }: MentixLogoProps) {
  return (
    <span className={`logoLockup logo-${tone}${className ? ` ${className}` : ''}`}>
      <span className="logoWord">Mentix</span>
    </span>
  );
}
