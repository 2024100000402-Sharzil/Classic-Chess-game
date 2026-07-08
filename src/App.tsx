import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RotateCcw, 
  HelpCircle, 
  User, 
  Cpu, 
  Trophy, 
  History, 
  Volume2, 
  VolumeX,
  RefreshCw,
  Award,
  CircleAlert
} from 'lucide-react';
import { Board, Position, Piece, PieceColor, PieceType, Move } from './types';
import { ChessPiece } from './components/ChessPiece';
import { 
  getInitialBoard, 
  getValidMoves, 
  executeMove, 
  isKingInCheck, 
  hasLegalMoves, 
  findKing,
  cloneBoard
} from './utils/chessEngine';

// Standard Chess board files and ranks
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

// Convert a move to Standard Algebraic Notation (SAN)
function getMoveNotation(move: Move): string {
  if (move.isCastling) {
    return move.to.col === 6 ? 'O-O' : 'O-O-O';
  }
  
  let pieceSymbol = '';
  if (move.piece.type !== 'p') {
    pieceSymbol = move.piece.type.toUpperCase();
  }
  
  const fromFile = FILES[move.from.col];
  const toFile = FILES[move.to.col];
  const toRank = RANKS[move.to.row];
  
  let captureSymbol = '';
  if (move.captured) {
    captureSymbol = 'x';
    if (move.piece.type === 'p') {
      captureSymbol = `${fromFile}x`;
    }
  }
  
  let promotionSymbol = '';
  if (move.isPromotion && move.promotionType) {
    promotionSymbol = `=${move.promotionType.toUpperCase()}`;
  }
  
  return `${pieceSymbol}${captureSymbol}${toFile}${toRank}${promotionSymbol}`;
}

// Generate simple wood knock audio feedback using the Web Audio API
function playMoveSound(isCapture = false, isCheck = false) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (isCheck) {
      // Alarm double tone for check
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      osc.frequency.setValueAtTime(380, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } else if (isCapture) {
      // Snappy percussion sound for capture
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } else {
      // Organic wooden knock for standard moves
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  } catch (error) {
    // Web audio blocked or not supported - silent fallback
  }
}

export default function App() {
  const [board, setBoard] = useState<Board>(getInitialBoard());
  const [turn, setTurn] = useState<PieceColor>('w');
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [moveHistory, setMoveHistory] = useState<Move[]>([]);
  
  // Game config state
  const [vsComputer, setVsComputer] = useState<boolean>(true);
  const [playerColor, setPlayerColor] = useState<PieceColor>('w'); // white player, black computer
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Game outcomes
  const [winner, setWinner] = useState<PieceColor | 'draw' | null>(null);
  const [isCheck, setIsCheck] = useState<boolean>(false);
  
  // Pending promotion details
  const [promotionPending, setPromotionPending] = useState<{ from: Position; to: Position } | null>(null);
  const [computerThinking, setComputerThinking] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);

  // References for scrolling history
  const historyEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom of history whenever moves are added
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moveHistory]);

  // Compute captured pieces lists
  const getCapturedPieces = useCallback(() => {
    const startPieces: Record<PieceColor, Record<PieceType, number>> = {
      w: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
      b: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
    };

    // Count currently on board
    const currentCounts: Record<PieceColor, Record<PieceType, number>> = {
      w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
      b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    };

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          currentCounts[piece.color][piece.type]++;
        }
      }
    }

    // Capture differences
    const captured: { w: { type: PieceType; color: 'w' }[]; b: { type: PieceType; color: 'b' }[] } = { w: [], b: [] };
    const order: PieceType[] = ['q', 'r', 'b', 'n', 'p'];

    order.forEach(type => {
      // White pieces captured by black
      const whiteCapturedCount = startPieces.w[type] - currentCounts.w[type];
      for (let i = 0; i < whiteCapturedCount; i++) {
        captured.w.push({ type, color: 'w' });
      }

      // Black pieces captured by white
      const blackCapturedCount = startPieces.b[type] - currentCounts.b[type];
      for (let i = 0; i < blackCapturedCount; i++) {
        captured.b.push({ type, color: 'b' });
      }
    });

    return captured;
  }, [board]);

  const captured = getCapturedPieces();

  // Reset the game completely
  const resetGame = () => {
    setBoard(getInitialBoard());
    setTurn('w');
    setSelectedSquare(null);
    setValidMoves([]);
    setMoveHistory([]);
    setWinner(null);
    setIsCheck(false);
    setPromotionPending(null);
    setComputerThinking(false);
  };

  // Undo the last move (revert states)
  const undoLastMove = () => {
    if (moveHistory.length === 0) return;

    // In computer mode, we undo BOTH computer's and player's moves to keep it on user's turn
    const movesToUndo = (vsComputer && moveHistory.length >= 2) ? 2 : 1;
    let newHistory = [...moveHistory];
    let targetBoard = cloneBoard(board);

    for (let i = 0; i < movesToUndo; i++) {
      const last = newHistory.pop();
      if (!last) break;

      // Reverse move on targetBoard
      targetBoard[last.from.row][last.from.col] = last.piece;
      targetBoard[last.to.row][last.to.col] = last.captured;

      // Handle custom En Passant reversal
      if (last.isEnPassant) {
        const direction = last.piece.color === 'w' ? -1 : 1;
        targetBoard[last.to.row - direction][last.to.col] = last.captured;
        targetBoard[last.to.row][last.to.col] = null;
      }

      // Handle custom Castling reversal
      if (last.isCastling) {
        const rookRow = last.piece.color === 'w' ? 7 : 0;
        if (last.to.col === 6) { // Kingside
          const rook = targetBoard[rookRow][5];
          targetBoard[rookRow][7] = rook;
          targetBoard[rookRow][5] = null;
        } else if (last.to.col === 2) { // Queenside
          const rook = targetBoard[rookRow][3];
          targetBoard[rookRow][0] = rook;
          targetBoard[rookRow][3] = null;
        }
      }
    }

    const previousTurn = vsComputer ? playerColor : (turn === 'w' ? 'b' : 'w');

    setBoard(targetBoard);
    setMoveHistory(newHistory);
    setTurn(previousTurn);
    setSelectedSquare(null);
    setValidMoves([]);
    setWinner(null);
    
    // Recalculate check for current turn
    const checkStatus = isKingInCheck(targetBoard, previousTurn);
    setIsCheck(checkStatus);
    
    if (soundEnabled) {
      playMoveSound(false, checkStatus);
    }
  };

  // Execute a fully validated player/computer move
  const handleFinalMove = useCallback((from: Position, to: Position, promotionPiece?: PieceType) => {
    const movingPiece = board[from.row][from.col]!;
    const lastMoveObj = moveHistory[moveHistory.length - 1] || null;

    const result = executeMove(board, from, to, lastMoveObj, promotionPiece);

    // Save move metadata to history
    const actualMove: Move = {
      from,
      to,
      piece: movingPiece,
      captured: result.captured,
      isCastling: result.isCastling,
      isEnPassant: result.isEnPassant,
      isPromotion: result.isPromotion,
      promotionType: promotionPiece
    };

    const nextHistory = [...moveHistory, actualMove];
    const nextTurn = turn === 'w' ? 'b' : 'w';

    setBoard(result.board);
    setMoveHistory(nextHistory);
    setSelectedSquare(null);
    setValidMoves([]);
    
    // Evaluate check & game over states for opponent's turn
    const nextPlayerCheck = isKingInCheck(result.board, nextTurn);
    setIsCheck(nextPlayerCheck);

    if (soundEnabled) {
      playMoveSound(result.captured !== null, nextPlayerCheck);
    }

    const hasMoves = hasLegalMoves(result.board, nextTurn, actualMove, nextHistory);
    if (!hasMoves) {
      if (nextPlayerCheck) {
        // Checkmate! The current mover wins
        setWinner(turn);
      } else {
        // Stalemate
        setWinner('draw');
      }
    } else {
      setTurn(nextTurn);
    }
  }, [board, turn, moveHistory, soundEnabled]);

  // Handle a user square click
  const handleSquareClick = (row: number, col: number) => {
    if (winner || computerThinking) return;

    // If a promotion is pending selection, freeze other actions
    if (promotionPending) return;

    // Check if clicking on one of the pre-highlighted valid move locations
    const isValidClick = validMoves.some(m => m.row === row && m.col === col);
    if (isValidClick && selectedSquare) {
      const movingPiece = board[selectedSquare.row][selectedSquare.col];
      const isPawn = movingPiece?.type === 'p';
      const isPromotionRow = (movingPiece?.color === 'w' && row === 0) || (movingPiece?.color === 'b' && row === 7);

      if (isPawn && isPromotionRow) {
        // Pause to trigger promotion dialog overlay
        setPromotionPending({ from: selectedSquare, to: { row, col } });
      } else {
        // Proceed with standard move
        handleFinalMove(selectedSquare, { row, col });
      }
      return;
    }

    // Otherwise, check if user clicked on one of their own pieces to select/switch pieces
    const piece = board[row][col];
    if (piece && piece.color === turn) {
      // In computer mode, prevent user from selecting computer's pieces during thinking/opposing turn
      if (vsComputer && turn !== playerColor) return;

      setSelectedSquare({ row, col });
      const moves = getValidMoves(board, { row, col }, moveHistory[moveHistory.length - 1] || null, moveHistory);
      setValidMoves(moves);
      return;
    }

    // Clicked on invalid square - clear active selections
    setSelectedSquare(null);
    setValidMoves([]);
  };

  // Pawn Promotion resolution
  const resolvePromotion = (chosenType: PieceType) => {
    if (!promotionPending) return;
    const { from, to } = promotionPending;
    setPromotionPending(null);
    handleFinalMove(from, to, chosenType);
  };

  // Simple, strategic AI engine move generation
  useEffect(() => {
    if (vsComputer && turn !== playerColor && !winner && !promotionPending) {
      setComputerThinking(true);
      
      const timer = setTimeout(() => {
        // Find all legal moves for computer
        const computerColor = playerColor === 'w' ? 'b' : 'w';
        const lastMoveObj = moveHistory[moveHistory.length - 1] || null;
        
        const legalMoves: { from: Position; to: Position; score: number }[] = [];
        
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (piece && piece.color === computerColor) {
              const dests = getValidMoves(board, { row: r, col: c }, lastMoveObj, moveHistory);
              for (const to of dests) {
                let score = 0;
                
                // 1. Prioritize capturing pieces based on material values
                const target = board[to.row][to.col];
                if (target) {
                  const pieceVal: Record<PieceType, number> = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 999 };
                  score += pieceVal[target.type] * 10;
                }
                
                // 2. Prioritize positioning (moving forward & targeting the center)
                const distanceForward = computerColor === 'b' ? to.row - r : r - to.row;
                score += distanceForward * 1.5;
                score += (3.5 - Math.abs(3.5 - to.col)) * 0.5; // prefer center column

                // 3. Promote pawn check
                if (piece.type === 'p' && (to.row === 0 || to.row === 7)) {
                  score += 80;
                }

                // 4. Introduce a tiny random variance so the bot isn't perfectly mechanical
                score += Math.random() * 4;

                legalMoves.push({ from: { row: r, col: c }, to, score });
              }
            }
          }
        }

        if (legalMoves.length > 0) {
          // Sort by score descending and execute the best move
          legalMoves.sort((a, b) => b.score - a.score);
          const chosen = legalMoves[0];

          // Check if promotion is needed for computer
          const movingPiece = board[chosen.from.row][chosen.from.col];
          const isPromotionRow = (computerColor === 'w' && chosen.to.row === 0) || (computerColor === 'b' && chosen.to.row === 7);
          const isPawn = movingPiece?.type === 'p';

          handleFinalMove(
            chosen.from, 
            chosen.to, 
            (isPawn && isPromotionRow) ? 'q' : undefined // Computer always promotes to Queen
          );
        }

        setComputerThinking(false);
      }, 700); // 700ms artificial thinking delay to look organic

      return () => clearTimeout(timer);
    }
  }, [vsComputer, turn, playerColor, board, moveHistory, winner, promotionPending, handleFinalMove]);

  // Last move coordinates to highlight on the board
  const lastMove = moveHistory[moveHistory.length - 1] || null;

  // Active King check coordinate
  const currentKingPos = isCheck ? findKing(board, turn) : null;

  // Derive active game opening state text based on first few moves (classic representation)
  const getOpeningName = () => {
    if (moveHistory.length === 0) return 'Standard Starting Position';
    const firstMoveStr = getMoveNotation(moveHistory[0]);
    if (firstMoveStr === 'e4') {
      if (moveHistory.length > 1) {
        const secondMoveStr = getMoveNotation(moveHistory[1]);
        if (secondMoveStr === 'c5') return 'Sicilian Defense';
        if (secondMoveStr === 'e5') return 'Open Game';
      }
      return "King's Pawn Opening";
    }
    if (firstMoveStr === 'd4') return "Queen's Pawn Opening";
    if (firstMoveStr === 'Nf3') return 'Réti Opening';
    if (firstMoveStr === 'c4') return 'English Opening';
    return 'Active Match';
  };

  return (
    <div id="chess_game_root" className="min-h-screen bg-[#0A0A0A] text-zinc-300 flex flex-col font-sans selection:bg-amber-500/20 selection:text-amber-300">
      
      {/* HEADER SECTION - Beautiful dark border and amber accenting */}
      <header id="app_header" className="border-b border-zinc-900 bg-[#0F0F0F]/90 backdrop-blur-md sticky top-0 z-40 px-6 py-5 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-500 rounded flex items-center justify-center text-black font-bold text-2xl shadow-lg shadow-amber-500/10">
            ♔
          </div>
          <div>
            <h1 id="app_title" className="text-xl md:text-2xl font-light tracking-widest uppercase text-zinc-100 font-sans">
              Grandmaster <span className="font-bold text-amber-500">Chess</span>
            </h1>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest mt-0.5">Elegant Dark Edition</p>
          </div>
        </div>

        {/* TOP INTERACTIVE CONTROL SWITCHES */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-zinc-900/90 p-1 rounded-lg border border-zinc-800 flex gap-1">
            <button
              onClick={() => { resetGame(); setVsComputer(false); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase tracking-wider rounded transition-all ${
                !vsComputer 
                  ? 'bg-amber-500 text-black font-bold shadow-md' 
                  : 'text-zinc-400 hover:text-zinc-200 font-medium'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Pass & Play
            </button>
            <button
              onClick={() => { resetGame(); setVsComputer(true); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs uppercase tracking-wider rounded transition-all ${
                vsComputer 
                  ? 'bg-amber-500 text-black font-bold shadow-md' 
                  : 'text-zinc-400 hover:text-zinc-200 font-medium'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              Vs Computer
            </button>
          </div>

          {/* Sound Toggle Button */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2.5 rounded border border-zinc-850 bg-[#0F0F0F] hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
            title={soundEnabled ? "Mute sounds" : "Enable sounds"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-500" /> : <VolumeX className="w-4 h-4 text-zinc-600" />}
          </button>

          {/* Rules / Help Toggle Button */}
          <button
            onClick={() => setShowRules(!showRules)}
            className="p-2.5 rounded border border-zinc-850 bg-[#0F0F0F] hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
            title="Chess Movement Rules"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN LAYOUT CONTAINER */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: OPPONENT INFORMATION CARD & THE CHESS BOARD */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
          
          {/* BLACK (OPPONENT) PLAYER BAR */}
          <div className="bg-zinc-900/40 border border-zinc-800/80 p-4 rounded-xl flex justify-between items-center shadow-md">
            <div className="flex items-center gap-4">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                turn === 'b' ? 'bg-amber-500/20 ring-2 ring-amber-500 scale-105' : 'bg-zinc-800'
              }`}>
                {vsComputer && playerColor === 'w' ? (
                  <Cpu className={`w-5 h-5 ${turn === 'b' ? 'text-amber-400 animate-pulse' : 'text-zinc-400'}`} />
                ) : (
                  <User className={`w-5 h-5 ${turn === 'b' ? 'text-amber-400' : 'text-zinc-400'}`} />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-zinc-100">
                    {vsComputer && playerColor === 'w' ? 'Engine Bot' : 'Black Opponent'}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">ELO 2145</span>
                  {turn === 'b' && (
                    <span className="text-[9px] bg-amber-500/20 border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded font-bold uppercase tracking-widest animate-pulse">
                      {computerThinking ? 'Thinking...' : 'Active'}
                    </span>
                  )}
                </div>
                {/* Captured white pieces list */}
                <div className="flex items-center gap-1 mt-1.5 h-6 overflow-hidden">
                  {captured.w.length > 0 ? (
                    captured.w.map((p, idx) => (
                      <div key={idx} className="w-4.5 h-4.5 text-zinc-400 opacity-50 flex-shrink-0 hover:opacity-80 transition-opacity" title="Captured White Piece">
                        <ChessPiece type={p.type} color={p.color} className="p-0 pointer-events-none" />
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest">No captures</span>
                  )}
                </div>
              </div>
            </div>

            {/* Check danger alert */}
            {isCheck && turn === 'b' && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-red-400 uppercase tracking-widest bg-red-500/10 border border-red-500/20 px-2.5 py-1 rounded">
                <CircleAlert className="w-3 h-3 animate-bounce" />
                In Check
              </span>
            )}
          </div>

          {/* CHESS BOARD BOX */}
          <div className="relative w-full aspect-square bg-[#1E1E1E] rounded-2xl p-4 shadow-2xl border-[12px] border-zinc-800 overflow-hidden select-none">
            
            {/* BOARD SQUARES CONTAINER */}
            <div className="w-full h-full grid grid-cols-8 grid-rows-8 rounded overflow-hidden border border-zinc-900 shadow-inner">
              {Array(8).fill(null).map((_, r) => (
                <div key={r} className="contents">
                  {Array(8).fill(null).map((_, c) => {
                    const isDarkSquare = (r + c) % 2 === 1;
                    const piece = board[r][c];
                    
                    // Highlight statuses
                    const isSelected = selectedSquare?.row === r && selectedSquare?.col === c;
                    const isValidDestination = validMoves.some(mv => mv.row === r && mv.col === c);
                    const isLastMoveSrc = lastMove?.from.row === r && lastMove?.from.col === c;
                    const isLastMoveDst = lastMove?.to.row === r && lastMove?.to.col === c;
                    const isKingCheckSquare = currentKingPos?.row === r && currentKingPos?.col === c;

                    return (
                      <div
                        key={`${r}-${c}`}
                        onClick={() => handleSquareClick(r, c)}
                        className={`relative aspect-square flex items-center justify-center cursor-pointer transition-all duration-150 ${
                          isDarkSquare ? 'bg-zinc-700' : 'bg-zinc-300'
                        }`}
                        style={{
                          // Elegant Dark theme overlays
                          backgroundColor: isKingCheckSquare 
                            ? 'rgba(239, 68, 68, 0.4)' // Elegant dark soft red for check
                            : isSelected 
                            ? 'rgba(245, 158, 11, 0.35)' // Glowing amber selected
                            : (isLastMoveSrc || isLastMoveDst) 
                            ? (isDarkSquare ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.25)') // elegant last move trailing amber hint
                            : undefined
                        }}
                      >
                        {/* Selected square border glow */}
                        {isSelected && (
                          <div className="absolute inset-0 border-2 border-amber-500 z-20 pointer-events-none shadow-[inset_0_0_8px_rgba(245,158,11,0.5)]" />
                        )}

                        {/* Render piece if exists inside board square */}
                        {piece && (
                          <motion.div
                            layoutId={piece.id}
                            transition={{ type: 'spring', stiffness: 220, damping: 25 }}
                            className="w-full h-full z-10 flex items-center justify-center relative"
                          >
                            <ChessPiece 
                              type={piece.type} 
                              color={piece.color} 
                              className={`w-full h-full transition-transform ${
                                piece.color === turn && (!vsComputer || turn === playerColor) && !winner
                                  ? 'hover:scale-105 active:scale-95 drop-shadow-[0_4px_6px_rgba(0,0,0,0.15)]' 
                                  : 'pointer-events-none opacity-90'
                              }`} 
                            />
                          </motion.div>
                        )}

                        {/* Valid move indicator (empty square vs capture) */}
                        {isValidDestination && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
                            {piece ? (
                              // Capture target: beautiful outer neon amber ring
                              <div className="w-10/12 h-10/12 rounded-full border-[3px] border-amber-500/60 animate-pulse" />
                            ) : (
                              // Standard move: central small glowing amber dot
                              <div className="w-3.5 h-3.5 rounded-full bg-amber-500/80 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
                            )}
                          </div>
                        )}

                        {/* Ranks numbering coordinates (only col a/0) */}
                        {c === 0 && (
                          <span className={`absolute top-1 left-1.5 text-[9px] font-mono font-bold leading-none select-none opacity-60 ${
                            isDarkSquare ? 'text-zinc-300' : 'text-zinc-800'
                          }`}>
                            {RANKS[r]}
                          </span>
                        )}

                        {/* Files letters coordinates (only row 8/7) */}
                        {r === 7 && (
                          <span className={`absolute bottom-1 right-1.5 text-[9px] font-mono font-bold leading-none select-none opacity-60 ${
                            isDarkSquare ? 'text-zinc-300' : 'text-zinc-800'
                          }`}>
                            {FILES[c]}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* PAWN PROMOTION DECISION DIALOG OVERLAY */}
            <AnimatePresence>
              {promotionPending && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30 flex items-center justify-center p-6"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 15 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 15 }}
                    className="bg-zinc-900 rounded-xl p-6 shadow-2xl max-w-sm w-full text-center border border-zinc-800"
                  >
                    <h3 className="text-base font-bold text-zinc-100 uppercase tracking-widest mb-1">Pawn Promotion</h3>
                    <p className="text-xs text-zinc-500 mb-6">Select a replacement piece for your pawn</p>
                    <div className="grid grid-cols-4 gap-3">
                      {(['q', 'r', 'b', 'n'] as PieceType[]).map(type => (
                        <button
                          key={type}
                          onClick={() => resolvePromotion(type)}
                          className="aspect-square rounded-lg border border-zinc-800 hover:border-amber-500 bg-zinc-950 hover:bg-amber-500/10 p-2.5 transition-all flex flex-col items-center justify-center gap-1.5 group"
                        >
                          <div className="w-10 h-10 group-hover:scale-110 transition-transform">
                            <ChessPiece type={type} color={turn} className="p-0" />
                          </div>
                          <span className="text-[10px] font-bold uppercase text-zinc-500 group-hover:text-amber-400 tracking-wider">
                            {type === 'q' ? 'Queen' : type === 'r' ? 'Rook' : type === 'b' ? 'Bishop' : 'Knight'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* CHECKMATE OR DRAW GAME-OVER SCREEN OVERLAY */}
            <AnimatePresence>
              {winner && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/90 backdrop-blur-sm z-30 flex items-center justify-center p-6"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.9, y: 20 }}
                    className="bg-zinc-900 rounded-xl p-8 shadow-2xl max-w-sm w-full text-center border border-zinc-800"
                  >
                    <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-5 text-amber-500 ring-4 ring-amber-500/5">
                      <Trophy className="w-8 h-8" />
                    </div>
                    
                    {winner === 'draw' ? (
                      <>
                        <h2 className="text-xl font-bold uppercase tracking-widest text-zinc-100 mb-1">Stalemate Draw</h2>
                        <p className="text-xs text-zinc-500 mb-6">Neither player has legal moves remaining.</p>
                      </>
                    ) : (
                      <>
                        <h2 className="text-xl font-bold uppercase tracking-widest text-zinc-100 mb-1">
                          {winner === 'w' ? 'White Wins' : 'Black Wins'}
                        </h2>
                        <p className="text-xs text-amber-500 mb-3 font-semibold uppercase tracking-wider">
                          Victory by Checkmate
                        </p>
                        <p className="text-xs text-zinc-500 mb-6">
                          {vsComputer 
                            ? (winner === playerColor ? 'Amazing job defeating the engine!' : 'The engine bested you this round.') 
                            : 'Fantastic match of strategies.'
                          }
                        </p>
                      </>
                    )}

                    <button
                      onClick={resetGame}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-black font-bold py-3 px-4 rounded uppercase tracking-widest transition-colors flex items-center justify-center gap-2 text-xs"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Play Again
                    </button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* WHITE (USER) PLAYER BAR */}
          <div className="bg-amber-500 text-black rounded-xl p-4 flex justify-between items-center shadow-lg shadow-amber-500/5">
            <div className="flex items-center gap-4">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center bg-white/20 transition-all ${
                turn === 'w' ? 'ring-2 ring-black scale-105' : ''
              }`}>
                <User className="w-5 h-5 text-black" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-black">
                    You (White)
                  </span>
                  <span className="text-[10px] text-black/60 font-mono">ELO 2098</span>
                  {turn === 'w' && (
                    <span className="text-[9px] bg-black text-white px-2 py-0.5 rounded font-bold uppercase tracking-widest">
                      Active
                    </span>
                  )}
                </div>
                {/* Captured black pieces list */}
                <div className="flex items-center gap-1 mt-1.5 h-6 overflow-hidden">
                  {captured.b.length > 0 ? (
                    captured.b.map((p, idx) => (
                      <div key={idx} className="w-4.5 h-4.5 text-zinc-950 flex-shrink-0" title="Captured Black Piece">
                        <ChessPiece type={p.type} color={p.color} className="p-0 pointer-events-none" />
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-black/50 uppercase tracking-widest">No captures</span>
                  )}
                </div>
              </div>
            </div>

            {/* Check danger alert */}
            {isCheck && turn === 'w' && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-white uppercase tracking-widest bg-black px-2.5 py-1 rounded">
                <CircleAlert className="w-3 h-3 animate-bounce" />
                In Check
              </span>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: ACTION DASHBOARD PANEL & GAME HISTORY LOG */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-6 h-full">
          
          {/* CONTROL SWITCH PANEL */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-5 rounded-xl shadow-sm flex flex-col gap-4">
            <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold">
              Game Actions
            </h2>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={undoLastMove}
                disabled={moveHistory.length === 0 || computerThinking}
                className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs uppercase tracking-wider font-semibold rounded border border-zinc-800 hover:bg-zinc-800 text-zinc-300 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Undo Move
              </button>
              
              <button
                onClick={resetGame}
                className="flex items-center justify-center gap-2 py-2.5 px-3 text-xs uppercase tracking-wider font-semibold rounded border border-zinc-850 bg-zinc-950 hover:bg-zinc-900 text-zinc-300 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                New Match
              </button>
            </div>

            {/* Custom selection of color if vsComputer is enabled */}
            {vsComputer && (
              <div className="pt-3 border-t border-zinc-850 flex items-center justify-between">
                <span className="text-[10px] uppercase text-zinc-500 tracking-widest">Play As</span>
                <div className="flex bg-zinc-950 border border-zinc-850 p-0.5 rounded">
                  <button
                    onClick={() => { setPlayerColor('w'); resetGame(); }}
                    className={`px-3 py-1 text-xs uppercase tracking-wider font-semibold rounded transition-all ${
                      playerColor === 'w' 
                        ? 'bg-amber-500 text-black font-bold' 
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    White
                  </button>
                  <button
                    onClick={() => { setPlayerColor('b'); resetGame(); }}
                    className={`px-3 py-1 text-xs uppercase tracking-wider font-semibold rounded transition-all ${
                      playerColor === 'b' 
                        ? 'bg-amber-500 text-black font-bold' 
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Black
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* MOVE CHRONOLOGY SECTION */}
          <div className="bg-zinc-900/30 border border-zinc-800 p-5 rounded-xl shadow-sm flex-1 flex flex-col min-h-[300px]">
            <h2 className="text-[10px] uppercase text-zinc-500 tracking-widest font-bold mb-4 flex items-center justify-between pb-3 border-b border-zinc-850">
              <span className="flex items-center gap-2">
                <History className="w-3.5 h-3.5 text-amber-500" />
                Algebraic History
              </span>
              <span className="font-mono text-[9px] text-zinc-650">
                {Math.ceil(moveHistory.length / 2)} pairs
              </span>
            </h2>

            {/* MOVE RECORD LOGLIST */}
            <div className="flex-1 overflow-y-auto max-h-[340px] scrollbar-thin pr-1 flex flex-col gap-1 text-xs font-mono">
              {moveHistory.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-600 italic text-[11px] uppercase tracking-wider">
                  No moves recorded yet.
                </div>
              ) : (
                // Group moves into white & black lines
                Array(Math.ceil(moveHistory.length / 2))
                  .fill(null)
                  .map((_, index) => {
                    const whiteMove = moveHistory[index * 2];
                    const blackMove = moveHistory[index * 2 + 1];

                    return (
                      <div
                        key={index}
                        className={`grid grid-cols-12 py-1.5 px-3 rounded transition-colors ${
                          index % 2 === 0 ? 'bg-zinc-950/20' : 'bg-transparent'
                        }`}
                      >
                        <span className="col-span-2 text-zinc-650">
                          {index + 1}.
                        </span>
                        
                        {/* White move */}
                        <span className="col-span-5 text-zinc-300 font-semibold flex items-center gap-1.5">
                          <span className="w-3.5 h-3.5 inline-block opacity-75">
                            <ChessPiece type={whiteMove.piece.type} color="w" className="p-0 inline" />
                          </span>
                          {getMoveNotation(whiteMove)}
                        </span>

                        {/* Black move */}
                        <span className="col-span-5 text-zinc-300 font-semibold flex items-center gap-1.5">
                          {blackMove ? (
                            <>
                              <span className="w-3.5 h-3.5 inline-block opacity-75">
                                <ChessPiece type={blackMove.piece.type} color="b" className="p-0 inline" />
                              </span>
                              {getMoveNotation(blackMove)}
                            </>
                          ) : (
                            <span className="text-zinc-700 animate-pulse">_</span>
                          )}
                        </span>
                      </div>
                    );
                  })
              )}
              <div ref={historyEndRef} />
            </div>
          </div>

          {/* ACCORDION RULES DRAWER */}
          {showRules && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-zinc-950/80 text-zinc-400 rounded-xl p-5 shadow-inner flex flex-col gap-3.5 border border-zinc-850"
            >
              <h3 className="font-bold text-[10px] uppercase tracking-widest text-amber-500 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>Chess Movement Quickrules</span>
              </h3>
              <ul className="text-[11px] flex flex-col gap-2 font-sans opacity-90 leading-relaxed list-disc list-inside">
                <li><strong className="text-zinc-200">Pawn (♙):</strong> Moves forward 1 (or 2 on start); captures diagonally; triggers Queen promotion on the far edge. Supports En Passant captures!</li>
                <li><strong className="text-zinc-200">Rook (♖):</strong> Moves straight in lines horizontally or vertically as far as unobstructed.</li>
                <li><strong className="text-zinc-200">Knight (♘):</strong> Leaps in an "L-shape" (2 squares one way, 1 square orthogonal). Can jump over pieces!</li>
                <li><strong className="text-zinc-200">Bishop (♗):</strong> Moves along diagonals as far as unobstructed.</li>
                <li><strong className="text-zinc-200">Queen (♕):</strong> Possesses combined powers of Rook & Bishop (straight and diagonal lines).</li>
                <li><strong className="text-zinc-200">King (♔):</strong> Steps exactly 1 square in any direction. Allows castling when spaces are safe and King/Rooks have not moved.</li>
              </ul>
            </motion.div>
          )}

        </div>
      </main>

      {/* FOOTER SECTION */}
      <footer className="mx-auto max-w-6xl w-full px-4 py-8 border-t border-zinc-900 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-[0.2em] text-zinc-600">
        <div>Engine: Custom Minimax (Depth 1)</div>
        <div className="flex gap-8">
          <span>Active Opening: <strong className="text-zinc-500 font-bold">{getOpeningName()}</strong></span>
        </div>
        <div>Turn: {turn === 'w' ? 'White' : 'Black'}</div>
      </footer>
    </div>
  );
}
