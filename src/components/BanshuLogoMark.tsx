import React from 'react';

interface BanshuLogoMarkProps {
  className?: string;
}

/**
 * Crisp inline vector recreation of the Banshu Electric Indonesia circular "b" mark
 * used on physical PPAM (FRM-EXP-PRD-019) and PPK (FRM-MIT-012-00) forms.
 */
export const BanshuLogoMark: React.FC<BanshuLogoMarkProps> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Logo Banshu Electric Indonesia"
  >
    {/* Outer circular ring with top-left vertical stem gap */}
    <path
      d="M11 8V34C11 46.15 20.85 56 33 56C45.15 56 55 46.15 55 34C55 21.85 45.15 12 33 12C26.4 12 20.5 14.9 16.5 19.5"
      stroke="#000000"
      strokeWidth="6.2"
      strokeLinecap="square"
      strokeLinejoin="round"
    />
    {/* Inner stylized lowercase "b" loop */}
    <path
      d="M22 18V34C22 40.075 26.925 45 33 45C39.075 45 44 40.075 44 34C44 27.925 39.075 23 33 23C26.925 23 22 27.925 22 34Z"
      stroke="#000000"
      strokeWidth="5.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
