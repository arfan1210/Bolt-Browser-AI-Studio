export function FrostRunner() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="bolt-runner-spin h-[18px] w-[18px]"
      style={{ filter: 'drop-shadow(0 0 7px rgba(125,211,252,0.95))' }}
      aria-hidden="true"
    >
      <g stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none">
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 12 12)`}>
            <line x1="12" y1="2" x2="12" y2="22" />
            <polyline points="9.5,5.2 12,7.5 14.5,5.2" />
            <polyline points="9.5,18.8 12,16.5 14.5,18.8" />
          </g>
        ))}
      </g>
      <circle cx="12" cy="12" r="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="0.9" />
    </svg>
  );
}
