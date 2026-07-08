import { Board, Position, Piece, PieceColor, PieceType, Move } from '../types';

// Helper to create a deep copy of the board
export function cloneBoard(board: Board): Board {
  return board.map(row => 
    row.map(piece => piece ? { ...piece } : null)
  );
}

// Generate unique IDs for chess pieces to enable Framer Motion smooth layout animations
let idCounter = 0;
export function createPiece(type: PieceType, color: PieceColor): Piece {
  idCounter++;
  return {
    type,
    color,
    id: `${color}-${type}-${idCounter}`
  };
}

// Set up the initial standard chess board
export function getInitialBoard(): Board {
  const board: Board = Array(8).fill(null).map(() => Array(8).fill(null));

  const backRow: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  // Black pieces (row 0 and 1)
  for (let col = 0; col < 8; col++) {
    board[0][col] = createPiece(backRow[col], 'b');
    board[1][col] = createPiece('p', 'b');
  }

  // White pieces (row 6 and 7)
  for (let col = 0; col < 8; col++) {
    board[6][col] = createPiece('p', 'w');
    board[7][col] = createPiece(backRow[col], 'w');
  }

  return board;
}

// Standard bounds checking
export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

// Helper to find the king of a specific color
export function findKing(board: Board, color: PieceColor): Position | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === 'k' && piece.color === color) {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

/**
 * Gets potential moves for a piece based purely on its movement mechanics,
 * without checking if the move leaves its own king in check.
 */
export function getBasicMoves(board: Board, pos: Position, lastMove: Move | null, moveHistory: Move[]): Position[] {
  const moves: Position[] = [];
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const { type, color } = piece;
  const opponentColor: PieceColor = color === 'w' ? 'b' : 'w';
  const direction = color === 'w' ? -1 : 1; // white moves up (-row), black moves down (+row)

  switch (type) {
    case 'p': { // Pawn
      // 1. Move 1 step forward
      const nextRow = pos.row + direction;
      if (inBounds(nextRow, pos.col) && !board[nextRow][pos.col]) {
        moves.push({ row: nextRow, col: pos.col });
        
        // 2. Move 2 steps forward from starting position
        const startRow = color === 'w' ? 6 : 1;
        const doubleRow = pos.row + 2 * direction;
        if (pos.row === startRow && inBounds(doubleRow, pos.col) && !board[doubleRow][pos.col]) {
          moves.push({ row: doubleRow, col: pos.col });
        }
      }

      // 3. Diagonal captures
      const captureCols = [pos.col - 1, pos.col + 1];
      for (const col of captureCols) {
        if (inBounds(nextRow, col)) {
          const target = board[nextRow][col];
          if (target && target.color === opponentColor) {
            moves.push({ row: nextRow, col: col });
          }
        }
      }

      // 4. En Passant capture
      if (lastMove && lastMove.piece.type === 'p') {
        const lastMoveStartRow = lastMove.piece.color === 'w' ? 6 : 1;
        const lastMoveEndRow = lastMove.piece.color === 'w' ? 4 : 3;
        
        // If opponent pawn just moved 2 squares forward and is next to our pawn
        if (
          lastMove.from.row === lastMoveStartRow &&
          lastMove.to.row === lastMoveEndRow &&
          lastMove.to.row === pos.row &&
          Math.abs(lastMove.to.col - pos.col) === 1
        ) {
          moves.push({ row: pos.row + direction, col: lastMove.to.col });
        }
      }
      break;
    }

    case 'r': { // Rook
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dr, dc] of dirs) {
        let r = pos.row + dr;
        let c = pos.col + dc;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === opponentColor) {
              moves.push({ row: r, col: c });
            }
            break; // path is blocked
          }
          r += dr;
          c += dc;
        }
      }
      break;
    }

    case 'b': { // Bishop
      const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [dr, dc] of dirs) {
        let r = pos.row + dr;
        let c = pos.col + dc;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === opponentColor) {
              moves.push({ row: r, col: c });
            }
            break; // path is blocked
          }
          r += dr;
          c += dc;
        }
      }
      break;
    }

    case 'q': { // Queen
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [dr, dc] of dirs) {
        let r = pos.row + dr;
        let c = pos.col + dc;
        while (inBounds(r, c)) {
          const target = board[r][c];
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (target.color === opponentColor) {
              moves.push({ row: r, col: c });
            }
            break; // path is blocked
          }
          r += dr;
          c += dc;
        }
      }
      break;
    }

    case 'n': { // Knight
      const jumps = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (const [dr, dc] of jumps) {
        const r = pos.row + dr;
        const c = pos.col + dc;
        if (inBounds(r, c)) {
          const target = board[r][c];
          if (!target || target.color === opponentColor) {
            moves.push({ row: r, col: c });
          }
        }
      }
      break;
    }

    case 'k': { // King
      const steps = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1]
      ];
      for (const [dr, dc] of steps) {
        const r = pos.row + dr;
        const c = pos.col + dc;
        if (inBounds(r, c)) {
          const target = board[r][c];
          if (!target || target.color === opponentColor) {
            moves.push({ row: r, col: c });
          }
        }
      }

      // --- CASTLING ---
      const kingRow = color === 'w' ? 7 : 0;
      // Only check castling if the king is on its starting square and hasn't moved
      if (pos.row === kingRow && pos.col === 4) {
        const kingMoved = moveHistory.some(m => m.piece.type === 'k' && m.piece.color === color);
        if (!kingMoved && !isKingInCheck(board, color)) {
          // 1. Kingside Castling
          const kingsideRookMoved = moveHistory.some(m => 
            m.piece.type === 'r' && 
            m.piece.color === color && 
            m.from.row === kingRow && 
            m.from.col === 7
          );
          if (!kingsideRookMoved) {
            // Check that spaces between King and Rook are empty
            const r5 = board[kingRow][5];
            const r6 = board[kingRow][6];
            if (!r5 && !r6) {
              // Ensure king doesn't pass through or land on a square under attack
              if (!isSquareAttacked(board, { row: kingRow, col: 5 }, opponentColor) &&
                  !isSquareAttacked(board, { row: kingRow, col: 6 }, opponentColor)) {
                moves.push({ row: kingRow, col: 6 });
              }
            }
          }

          // 2. Queenside Castling
          const queensideRookMoved = moveHistory.some(m => 
            m.piece.type === 'r' && 
            m.piece.color === color && 
            m.from.row === kingRow && 
            m.from.col === 0
          );
          if (!queensideRookMoved) {
            // Check that spaces are empty
            const r1 = board[kingRow][1];
            const r2 = board[kingRow][2];
            const r3 = board[kingRow][3];
            if (!r1 && !r2 && !r3) {
              // Ensure king doesn't pass through or land on a square under attack (only cols 2 & 3 are traversed by king)
              if (!isSquareAttacked(board, { row: kingRow, col: 2 }, opponentColor) &&
                  !isSquareAttacked(board, { row: kingRow, col: 3 }, opponentColor)) {
                moves.push({ row: kingRow, col: 2 });
              }
            }
          }
        }
      }
      break;
    }
  }

  return moves;
}

/**
 * Checks if a specific square is under attack by any piece of the attackerColor.
 */
export function isSquareAttacked(board: Board, pos: Position, attackerColor: PieceColor): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === attackerColor) {
        // Compute raw movement rules without recursive check safety to prevent stack overflow
        const canAttack = canPieceAttackSquare(board, { row: r, col: c }, pos);
        if (canAttack) return true;
      }
    }
  }
  return false;
}

/**
 * Basic check of whether a piece at `from` can attack the square `to` based strictly on raw attacks.
 */
function canPieceAttackSquare(board: Board, from: Position, to: Position): boolean {
  const piece = board[from.row][from.col];
  if (!piece) return false;

  const { type, color } = piece;
  const dr = to.row - from.row;
  const dc = to.col - from.col;

  switch (type) {
    case 'p': {
      // Pawns attack diagonally forward 1 square
      const direction = color === 'w' ? -1 : 1;
      return dr === direction && Math.abs(dc) === 1;
    }

    case 'n': {
      return (Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2);
    }

    case 'r': {
      if (dr !== 0 && dc !== 0) return false;
      return isPathClear(board, from, to);
    }

    case 'b': {
      if (Math.abs(dr) !== Math.abs(dc)) return false;
      return isPathClear(board, from, to);
    }

    case 'q': {
      if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return false;
      return isPathClear(board, from, to);
    }

    case 'k': {
      return Math.abs(dr) <= 1 && Math.abs(dc) <= 1;
    }
  }
  return false;
}

// Check if straight or diagonal line between two squares is clear (excluding boundaries)
function isPathClear(board: Board, from: Position, to: Position): boolean {
  const dr = Math.sign(to.row - from.row);
  const dc = Math.sign(to.col - from.col);

  let r = from.row + dr;
  let c = from.col + dc;

  while (r !== to.row || c !== to.col) {
    if (board[r][c] !== null) return false;
    r += dr;
    c += dc;
  }
  return true;
}

/**
 * Determines if the king of a specific color is in check.
 */
export function isKingInCheck(board: Board, color: PieceColor): boolean {
  const kingPos = findKing(board, color);
  if (!kingPos) return false;
  const opponentColor: PieceColor = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingPos, opponentColor);
}

/**
 * Gets fully validated legal moves for a piece, ensuring the move
 * doesn't leave the player's own king in check.
 */
export function getValidMoves(board: Board, pos: Position, lastMove: Move | null, moveHistory: Move[]): Position[] {
  const piece = board[pos.row][pos.col];
  if (!piece) return [];

  const basicMoves = getBasicMoves(board, pos, lastMove, moveHistory);
  
  // Filter out any moves that leave our king in check
  return basicMoves.filter(to => {
    const tempBoard = simulateMove(board, pos, to, lastMove);
    return !isKingInCheck(tempBoard, piece.color);
  });
}

/**
 * Simulates executing a move on a temporary board. Handles standard moves, captures,
 * castling, and en passant, returning the resulting board.
 */
export function simulateMove(board: Board, from: Position, to: Position, lastMove: Move | null): Board {
  const tempBoard = cloneBoard(board);
  const movingPiece = tempBoard[from.row][from.col];
  if (!movingPiece) return tempBoard;

  // En Passant capture execution
  if (movingPiece.type === 'p' && from.col !== to.col && !tempBoard[to.row][to.col]) {
    // It's an en passant move because the pawn moved diagonally to an empty square
    const direction = movingPiece.color === 'w' ? -1 : 1;
    tempBoard[to.row - direction][to.col] = null; // remove the double-stepped pawn
  }

  // Castling Rook repositioning
  if (movingPiece.type === 'k' && Math.abs(to.col - from.col) === 2) {
    const rookRow = movingPiece.color === 'w' ? 7 : 0;
    if (to.col === 6) { // Kingside
      const rook = tempBoard[rookRow][7];
      tempBoard[rookRow][5] = rook;
      tempBoard[rookRow][7] = null;
    } else if (to.col === 2) { // Queenside
      const rook = tempBoard[rookRow][0];
      tempBoard[rookRow][3] = rook;
      tempBoard[rookRow][0] = null;
    }
  }

  // standard move execution
  tempBoard[to.row][to.col] = movingPiece;
  tempBoard[from.row][from.col] = null;

  return tempBoard;
}

/**
 * Executes a move on the actual board. Returns the new board, captured piece (if any),
 * and special flags (promotion, castling, enpassant) for state logging.
 */
export function executeMove(
  board: Board,
  from: Position,
  to: Position,
  lastMove: Move | null,
  promotionType?: PieceType
): {
  board: Board;
  captured: Piece | null;
  isCastling: boolean;
  isEnPassant: boolean;
  isPromotion: boolean;
} {
  const newBoard = cloneBoard(board);
  const movingPiece = newBoard[from.row][from.col]!;
  
  let captured: Piece | null = newBoard[to.row][to.col];
  let isCastling = false;
  let isEnPassant = false;
  let isPromotion = false;

  // 1. En Passant Capture
  if (movingPiece.type === 'p' && from.col !== to.col && !captured) {
    const direction = movingPiece.color === 'w' ? -1 : 1;
    captured = newBoard[to.row - direction][to.col];
    newBoard[to.row - direction][to.col] = null;
    isEnPassant = true;
  }

  // 2. Castling
  if (movingPiece.type === 'k' && Math.abs(to.col - from.col) === 2) {
    const rookRow = movingPiece.color === 'w' ? 7 : 0;
    if (to.col === 6) { // Kingside
      const rook = newBoard[rookRow][7];
      newBoard[rookRow][5] = rook;
      newBoard[rookRow][7] = null;
    } else if (to.col === 2) { // Queenside
      const rook = newBoard[rookRow][0];
      newBoard[rookRow][3] = rook;
      newBoard[rookRow][0] = null;
    }
    isCastling = true;
  }

  // 3. Pawn Promotion Trigger
  const promotionRow = movingPiece.color === 'w' ? 0 : 7;
  if (movingPiece.type === 'p' && to.row === promotionRow) {
    isPromotion = true;
    const finalPromotedType = promotionType || 'q'; // Default to queen if none supplied immediately
    newBoard[to.row][to.col] = createPiece(finalPromotedType, movingPiece.color);
  } else {
    // standard move
    newBoard[to.row][to.col] = movingPiece;
  }

  newBoard[from.row][from.col] = null;

  return {
    board: newBoard,
    captured,
    isCastling,
    isEnPassant,
    isPromotion
  };
}

/**
 * Checks if the player has any legal moves left. If they have none,
 * and they are in check, it is CHECKMATE. If they are not in check, it is STALEMATE (draw).
 */
export function hasLegalMoves(board: Board, color: PieceColor, lastMove: Move | null, moveHistory: Move[]): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.color === color) {
        const validMoves = getValidMoves(board, { row: r, col: c }, lastMove, moveHistory);
        if (validMoves.length > 0) return true;
      }
    }
  }
  return false;
}
