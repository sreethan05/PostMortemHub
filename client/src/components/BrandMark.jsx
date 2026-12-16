export function PostMortemLogo({ size = 22, color = 'currentColor' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.2"
        y="2.2"
        width="19.6"
        height="19.6"
        rx="6"
        stroke={color}
        strokeWidth="1.9"
      />
      <path
        d="M5.5 12.5H8.5L10.6 7.5L13.4 16.5L15.6 11.5H18.5"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
