import React from 'react';
import { PieceType, PieceColor } from '../types';

interface ChessPieceProps {
  type: PieceType;
  color: PieceColor;
  className?: string;
}

export const ChessPiece: React.FC<ChessPieceProps> = ({ type, color, className = "" }) => {
  const isWhite = color === 'w';
  
  // Custom styled SVGs with modern geometric lines and elegant weight
  const renderPieceSvg = () => {
    switch (type) {
      case 'p': // Pawn
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.93 3.84 2.38 5.03-.7.21-1.38.53-2 .97-1.78 1.25-2.88 3.25-2.88 5.5h18c0-2.25-1.1-4.25-2.88-5.5-.62-.44-1.3-.76-2-1.03 1.45-1.19 2.38-3 2.38-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M11.5 32.5h22"
              stroke={isWhite ? "#8b5a2b" : "#9ca3af"}
              strokeWidth="2"
            />
          </svg>
        );

      case 'r': // Rook
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M9 39h27V36H9v3zm3-3V22c0-3.3 1.5-6 4.5-6h12c3 0 4.5 2.7 4.5 6v14H12z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M14 16V9h4v3h5V9h5v3h5V9h4v7H14z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M11 36h23"
              stroke={isWhite ? "#8b5a2b" : "#9ca3af"}
              strokeWidth="1.5"
            />
          </svg>
        );

      case 'n': // Knight
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M22 10c-5 0-11 3.5-11 9.5 0 2 1.5 4 2 5.5.5 1.5-.5 3-1.5 4.5-1 1.5-2.5 3-2.5 5.5h26c0-4-1-6.5-3-9.5-2-3-4-5-4-7.5 0-3.5 1-6.5-1-8H22z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M24 14.5c.5-.5 1-.5 1.5 0M17.5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"
              fill={isWhite ? "#5c4033" : "#ffffff"}
            />
            <path
              d="M13 25c2 0 4 1.5 5 3"
              stroke={isWhite ? "#8b5a2b" : "#9ca3af"}
            />
          </svg>
        );

      case 'b': // Bishop
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M9 36h27c0-2-1-4-3-6H12c-2 2-3 4-3 6z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M22.5 8s-6.5 4.5-6.5 11c0 3.5 2.5 7 6.5 11 4-4 6.5-7.5 6.5-11 0-6.5-6.5-11-6.5-11z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <circle
              cx="22.5"
              cy="5.5"
              r="2"
              fill={isWhite ? "#f3f4f6" : "#1f2937"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M17.5 15.5l10 5m-10 0l10-5"
              stroke={isWhite ? "#8b5a2b" : "#9ca3af"}
            />
          </svg>
        );

      case 'q': // Queen
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M9 37h27v-3H9v3zm3.5-3l-3-18.5L18 27.5l4.5-16.5 4.5 16.5 8.5-12-3 18.5H12.5z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <circle cx="9" cy="13" r="1.5" fill={isWhite ? "#fff" : "#27272a"} stroke={isWhite ? "#5c4033" : "#e5e7eb"} />
            <circle cx="18" cy="13.5" r="1.5" fill={isWhite ? "#fff" : "#27272a"} stroke={isWhite ? "#5c4033" : "#e5e7eb"} />
            <circle cx="22.5" cy="9" r="1.5" fill={isWhite ? "#fff" : "#27272a"} stroke={isWhite ? "#5c4033" : "#e5e7eb"} />
            <circle cx="27" cy="13.5" r="1.5" fill={isWhite ? "#fff" : "#27272a"} stroke={isWhite ? "#5c4033" : "#e5e7eb"} />
            <circle cx="36" cy="13" r="1.5" fill={isWhite ? "#fff" : "#27272a"} stroke={isWhite ? "#5c4033" : "#e5e7eb"} />
          </svg>
        );

      case 'k': // King
        return (
          <svg viewBox="0 0 45 45" className="w-full h-full" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path
              d="M9 37h27v-3H9v3z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            <path
              d="M11.5 34C11.5 24 14 18 22.5 18s11 6 11 16H11.5z"
              fill={isWhite ? "url(#whitePieceGrad)" : "url(#blackPieceGrad)"}
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            {/* Crown Head */}
            <path
              d="M17 18V13h11v5"
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
            />
            {/* Cross on top */}
            <path
              d="M22.5 7v6M19.5 9.5h6"
              stroke={isWhite ? "#5c4033" : "#e5e7eb"}
              strokeWidth="2"
            />
          </svg>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`relative w-full h-full flex items-center justify-center p-[8%] select-none cursor-grab active:cursor-grabbing ${className}`}>
      {/* Definitions for gorgeous gradients */}
      <svg className="absolute w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="whitePieceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#fdfbf7" />
            <stop offset="100%" stopColor="#f0eae1" />
          </linearGradient>
          <linearGradient id="blackPieceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3f3f46" />
            <stop offset="40%" stopColor="#27272a" />
            <stop offset="100%" stopColor="#18181b" />
          </linearGradient>
        </defs>
      </svg>
      {renderPieceSvg()}
    </div>
  );
};
