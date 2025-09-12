import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const Logo: React.FC<LogoProps> = ({ className = '', showText = true, size = 'md' }) => {
  const sizeClasses = {
    sm: 'h-10 w-10',
    md: 'h-12 w-12',
    lg: 'h-16 w-16'
  };

  const textSizeClasses = {
    sm: 'text-xl',
    md: 'text-3xl',
    lg: 'text-4xl'
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Logo Image */}
      <div className={`${sizeClasses[size]} relative`}>
        <img
          src="/logo.png"
          alt="TrustServe Logo"
          className="w-full h-full object-contain"
          onError={(e) => {
            // Fallback to SVG if image fails to load
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
            const parent = target.parentElement;
            if (parent) {
              parent.innerHTML = `
                <svg viewBox="0 0 100 100" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="shieldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stop-color="#1e40af" />
                      <stop offset="100%" stop-color="#3b82f6" />
                    </linearGradient>
                  </defs>
                  <path d="M50 5L85 20V50C85 70 50 95 50 95S15 70 15 50V20L50 5Z" fill="white" stroke="url(#shieldGradient)" stroke-width="3" />
                  <g transform="translate(25, 25)">
                    <path d="M8 2L12 6L10 8L6 4L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <circle cx="6" cy="6" r="1" fill="url(#shieldGradient)" />
                    <path d="M2 8L6 12L4 14L0 10L2 8Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                  </g>
                  <g transform="translate(55, 25)">
                    <rect x="2" y="4" width="8" height="2" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <rect x="3" y="6" width="6" height="4" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <rect x="4" y="10" width="4" height="2" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                  </g>
                  <g transform="translate(40, 40)">
                    <path d="M8 2L4 8H8L6 14L12 8H8L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                  </g>
                  <g transform="translate(25, 55)">
                    <path d="M8 2L2 8V14H14V8L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <rect x="6" y="10" width="4" height="4" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                  </g>
                  <g transform="translate(55, 55)">
                    <path d="M8 2L2 8V14H14V8L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <rect x="6" y="10" width="4" height="4" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <path d="M8 2L6 0L8 1L10 0L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                    <path d="M8 2L7 1L8 2L9 1L8 2Z" fill="url(#shieldGradient)" stroke="url(#shieldGradient)" stroke-width="0.5" />
                  </g>
                </svg>
              `;
            }
          }}
        />
      </div>
      
      {/* Text */}
      {showText && (
        <div className="flex flex-col">
          <div className={`font-bold ${textSizeClasses[size]} leading-tight`}>
            <span className="text-blue-800">Trust</span>
            <span className="text-blue-500">Serve</span>
          </div>
          <div className="w-full h-0.5 bg-blue-300 mt-1"></div>
          <div className="text-blue-400 text-xs font-medium mt-1">Home Service Network</div>
        </div>
      )}
    </div>
  );
};

export default Logo;
