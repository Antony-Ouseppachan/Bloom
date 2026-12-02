export function SpecialistEmblem({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 3C6.9 3 3 6.5 3 10.9c0 2.3 1.1 4.4 2.9 5.8-.2 1.4-.8 2.8-1.6 3.8 1.9-.2 3.8-.9 5.2-1.9.8.2 1.6.3 2.5.3 5.1 0 9-3.5 9-7.9S17.1 3 12 3Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 6.6l.95 2.55L15.5 10.1l-2.55.95L12 13.6l-.95-2.55L8.5 10.1l2.55-.95L12 6.6Z"
        fill="currentColor"
      />
      <circle cx="16.4" cy="7.4" r="1.1" fill="currentColor" fillOpacity="0.85" />
    </svg>
  );
}
