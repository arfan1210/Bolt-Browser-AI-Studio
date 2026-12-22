export function NeonRunner() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="bolt-runner-pulse h-[18px] w-[18px]"
      style={{ filter: 'drop-shadow(0 0 8px rgba(232,121,249,0.9))' }}
      aria-hidden="true"
    >
      <polygon points="12,3 21,19 3,19" fill="rgba(255,255,255,0.45)" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
      <line x1="7" y1="13" x2="17" y2="13" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
