export function MindScoreAILogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Define gradients */}
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C6AE6" />
          <stop offset="50%" stopColor="#9B7FFF" />
          <stop offset="100%" stopColor="#FF7A9C" />
        </linearGradient>
        <linearGradient id="brainGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>

      {/* Outer circle - blockchain connection */}
      <circle cx="50" cy="50" r="48" stroke="url(#logoGradient)" strokeWidth="2" opacity="0.3" />

      {/* Brain shape - left hemisphere */}
      <path
        d="M 35 40 Q 30 35 28 45 Q 27 50 30 55 Q 35 52 35 45"
        fill="url(#brainGradient)"
        opacity="0.8"
      />

      {/* Brain shape - right hemisphere */}
      <path
        d="M 65 40 Q 70 35 72 45 Q 73 50 70 55 Q 65 52 65 45"
        fill="url(#brainGradient)"
        opacity="0.8"
      />

      {/* Center neural connection */}
      <circle cx="50" cy="50" r="6" fill="url(#logoGradient)" />

      {/* Neural nodes - left */}
      <circle cx="40" cy="40" r="2.5" fill="url(#logoGradient)" opacity="0.7" />
      <circle cx="38" cy="50" r="2.5" fill="url(#logoGradient)" opacity="0.7" />
      <circle cx="40" cy="60" r="2.5" fill="url(#logoGradient)" opacity="0.7" />

      {/* Neural nodes - right */}
      <circle cx="60" cy="40" r="2.5" fill="url(#logoGradient)" opacity="0.7" />
      <circle cx="62" cy="50" r="2.5" fill="url(#logoGradient)" opacity="0.7" />
      <circle cx="60" cy="60" r="2.5" fill="url(#logoGradient)" opacity="0.7" />

      {/* Connections - left */}
      <line x1="40" y1="40" x2="48" y2="48" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />
      <line x1="38" y1="50" x2="46" y2="50" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />
      <line x1="40" y1="60" x2="48" y2="52" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />

      {/* Connections - right */}
      <line x1="60" y1="40" x2="52" y2="48" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />
      <line x1="62" y1="50" x2="54" y2="50" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />
      <line x1="60" y1="60" x2="52" y2="52" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.6" />

      {/* Blockchain connection points */}
      <circle cx="50" cy="72" r="2" fill="url(#logoGradient)" opacity="0.8" />
      <circle cx="72" cy="50" r="2" fill="url(#logoGradient)" opacity="0.8" />
      <circle cx="28" cy="50" r="2" fill="url(#logoGradient)" opacity="0.8" />

      {/* Blockchain connection lines */}
      <line x1="50" y1="63" x2="50" y2="72" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.5" />
      <line x1="58" y1="55" x2="72" y2="50" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.5" />
      <line x1="42" y1="55" x2="28" y2="50" stroke="url(#logoGradient)" strokeWidth="1.5" opacity="0.5" />

      {/* Sparkle effect */}
      <circle cx="28" cy="28" r="1.5" fill="url(#logoGradient)" opacity="0.6" />
      <circle cx="72" cy="72" r="1.5" fill="url(#logoGradient)" opacity="0.6" />
    </svg>
  );
}

export function MindScoreAILogoText({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <MindScoreAILogo className="w-8 h-8" />
      <span className="font-bold text-lg bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
        MindScoreAI
      </span>
    </div>
  );
}
