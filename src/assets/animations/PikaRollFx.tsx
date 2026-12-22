export function PikaRollFx() {
  return (
    <div className="absolute inset-0">
      <div
        className="bolt-pika-glow absolute inset-x-0 bottom-[14%] h-36"
        style={{
          background: 'radial-gradient(65% 100% at 50% 62%, rgba(250,204,21,0.30) 0%, transparent 74%)',
        }}
      />
      <div className="bolt-pika-track absolute bottom-[15%] left-0 flex items-center">
        <svg viewBox="0 0 160 90" className="-mr-10 h-20 w-36 opacity-88">
          <path d="M12,24 L98,24 M34,46 L124,46 M6,68 L84,68" stroke="#FACC15" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M52,35 L108,35 M46,57 L98,57" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
          <polygon points="74,10 77,17 84,20 77,23 74,30 71,23 64,20 71,17" fill="#FEF08A" />
          <polygon points="44,68 46.5,73 51.5,75.5 46.5,78 44,83 41.5,78 36.5,75.5 41.5,73" fill="#FDE047" />
        </svg>
        <svg
          viewBox="0 0 110 110"
          className="bolt-pika-spin h-36 w-36 sm:h-44 sm:w-44"
          style={{ filter: 'drop-shadow(0 12px 28px rgba(250,204,21,0.55))' }}
        >
          <path d="M6 68H24L19 52H31L27 40H12L15 52H4Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
          <path d="M6 68H15L14 60H7Z" fill="#78350F" opacity="0.8" />
          <path d="M30 31L13 10L41 21Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
          <path d="M13 10L21 21L27 15Z" fill="#292524" />
          <path d="M77 29L96 9L67 20Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
          <path d="M96 9L88 20L82 14Z" fill="#292524" />
          <ellipse cx="55" cy="60" rx="40" ry="37" fill="#FDE047" stroke="#292524" strokeWidth="3.3" />
          <ellipse cx="45" cy="46" rx="19" ry="11" fill="#FEF9C3" opacity="0.72" transform="rotate(-14 45 46)" />
          <ellipse cx="57" cy="80" rx="22" ry="12" fill="#FEF08A" opacity="0.65" />
          <path d="M18 60Q25 55 32 60" stroke="#78350F" strokeWidth="5.2" strokeLinecap="round" fill="none" />
          <path d="M21 72Q28 68 35 72" stroke="#78350F" strokeWidth="4.6" strokeLinecap="round" fill="none" />
          <circle cx="44" cy="52" r="5.6" fill="#292524" />
          <circle cx="45.8" cy="49.8" r="2.2" fill="#FFFFFF" />
          <circle cx="42.4" cy="53.8" r="1.1" fill="#FFFFFF" opacity="0.85" />
          <circle cx="71" cy="52" r="5.6" fill="#292524" />
          <circle cx="72.8" cy="49.8" r="2.2" fill="#FFFFFF" />
          <circle cx="69.4" cy="53.8" r="1.1" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="31" cy="66" rx="8.4" ry="7" fill="#EF4444" opacity="0.92" />
          <ellipse cx="83" cy="66" rx="8.4" ry="7" fill="#EF4444" opacity="0.92" />
          <ellipse cx="29" cy="63.5" rx="2.6" ry="1.4" fill="#FCA5A5" opacity="0.8" />
          <ellipse cx="81" cy="63.5" rx="2.6" ry="1.4" fill="#FCA5A5" opacity="0.8" />
          <ellipse cx="57.5" cy="57.5" rx="2.1" ry="1.5" fill="#292524" />
          <path d="M49.5 62.5Q53.5 67.5 57.5 62.5Q61.5 67.5 65.5 62.5" fill="none" stroke="#292524" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="42" cy="87" rx="7.2" ry="5.2" fill="#FACC15" stroke="#292524" strokeWidth="2.5" />
          <ellipse cx="73" cy="87" rx="7.2" ry="5.2" fill="#FACC15" stroke="#292524" strokeWidth="2.5" />
        </svg>
      </div>
    </div>
  );
}
