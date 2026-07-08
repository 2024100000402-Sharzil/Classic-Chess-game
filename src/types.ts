export type PieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export interface Piece {
  type: PieceType;
  color: PieceColor;
  id: string; // unique ID to support smooth Framer Motion layout transitions
}

export type Board = (Piece | null)[][];

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  captured: Piece | null;
  isPromotion?: boolean;
  promotionType?: PieceType;
  isCastling?: boolean;
  isEnPassant?: boolean;
}

export interface GameState {
  board: Board;
  turn: PieceColor;
  selectedSquare: Position | null;
  validMoves: Position[];
  moveHistory: Move[];
  capturedPieces: {
    w: Piece[];
    b: Piece[];
  };
  winner: PieceColor | 'draw' | null;
  isCheck: boolean;
  promotionPending: {
    from: Position;
    to: Position;
  } | null;
}
