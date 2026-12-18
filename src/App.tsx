import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { DictionaryModal } from './components/DictionaryModal';
import { EndRoundModal } from './components/EndRoundModal';
import { GameHud } from './components/GameHud';
import { LeaderboardModal } from './components/LeaderboardModal';
import { PauseModal } from './components/PauseModal';
import { TeacherMenuModal } from './components/TeacherMenuModal';
import { TitleOverlay } from './components/TitleOverlay';
import { AKSARA_ITEMS, WAVE_META } from './data/sundaneseScript';
import { TankArenaCanvas } from './game/TankArenaCanvas';
import {
  FlashcardData,
  GameStatus,
  HudSnapshot,
  LeaderboardEntry,
  RoundResult,
} from './types/game';
import { soundEngine } from './utils/audio';
import {
  clearLeaderboard,
  loadLeaderboard,
  saveLeaderboardEntry,
} from './utils/storage';

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  targetScore: 100,
  lives: 3,
  maxLives: 3,
  wave: 1,
  waveTitle: WAVE_META[1].title,
  currentTarget: AKSARA_ITEMS[0],
  isMiniBossActive: false,
  correctShots: 0,
  totalShots: 0,
  elapsedSeconds: 0,
  statusBanner: null,
};

export default function App() {
  const [gameStatus, setGameStatus] = useState<GameStatus>('TITLE_MENU');
  const [roundSeed, setRoundSeed] = useState(1);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [flashcard, setFlashcard] = useState<FlashcardData | null>(null);
  const [roundResult, setRoundResult] = useState<RoundResult | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard(),
  );
  const [isMuted, setIsMuted] = useState(false);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showDictionary, setShowDictionary] = useState(false);
  const [showTeacherMenu, setShowTeacherMenu] = useState(false);

  const flashcardTimerRef = useRef<number | null>(null);
  const touchMoveVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchFireTriggerRef = useRef<boolean>(false);

  const clearFlashcardTimer = useCallback(() => {
    if (flashcardTimerRef.current !== null) {
      window.clearTimeout(flashcardTimerRef.current);
      flashcardTimerRef.current = null;
    }
  }, []);

  const handleStartNewRound = useCallback(() => {
    clearFlashcardTimer();
    setFlashcard(null);
    setRoundResult(null);
    setShowLeaderboard(false);
    setShowDictionary(false);
    setShowTeacherMenu(false);
    setRoundSeed((prev) => prev + 1);
    setGameStatus('PLAYING');
  }, [clearFlashcardTimer]);

  const handleBackToTitle = useCallback(() => {
    clearFlashcardTimer();
    setFlashcard(null);
    setRoundResult(null);
    setGameStatus('TITLE_MENU');
  }, [clearFlashcardTimer]);

  const handleHudUpdate = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
  }, []);

  const handleFlashcard = useCallback(
    (data: FlashcardData) => {
      clearFlashcardTimer();
      setFlashcard(data);
      flashcardTimerRef.current = window.setTimeout(() => {
        setFlashcard(null);
        flashcardTimerRef.current = null;
      }, 1500);
    },
    [clearFlashcardTimer],
  );

  const handleRoundEnd = useCallback(
    (result: RoundResult) => {
      clearFlashcardTimer();
      setRoundResult(result);
      setGameStatus(result.status === 'Tuntas' ? 'VICTORY' : 'GAME_OVER');
    },
    [clearFlashcardTimer],
  );

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleSaveScore = useCallback(
    (playerName: string) => {
      if (!roundResult) return;
      const updated = saveLeaderboardEntry({
        playerName,
        score: roundResult.score,
        livesRemaining: roundResult.livesRemaining,
        accuracyPct: roundResult.accuracyPct,
        elapsedSeconds: roundResult.elapsedSeconds,
        status: roundResult.status,
      });
      setLeaderboard(updated);
    },
    [roundResult],
  );

  const handleResetLeaderboard = useCallback(() => {
    setLeaderboard(clearLeaderboard());
  }, []);

  // Global keyboard shortcuts for Title / Pause / Modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showLeaderboard) {
          setShowLeaderboard(false);
          return;
        }
        if (showDictionary) {
          setShowDictionary(false);
          return;
        }
        if (showTeacherMenu) {
          setShowTeacherMenu(false);
          return;
        }
        if (gameStatus === 'PLAYING') {
          setGameStatus('PAUSED');
        } else if (gameStatus === 'PAUSED') {
          setGameStatus('PLAYING');
        }
      } else if (
        (e.key === 'Enter' || e.key === ' ') &&
        gameStatus === 'TITLE_MENU' &&
        !showLeaderboard &&
        !showDictionary &&
        !showTeacherMenu
      ) {
        e.preventDefault();
        handleStartNewRound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameStatus,
    showLeaderboard,
    showDictionary,
    showTeacherMenu,
    handleStartNewRound,
  ]);

  useEffect(() => {
    return () => clearFlashcardTimer();
  }, [clearFlashcardTimer]);

  const setTouchAxis = (x: number, y: number) => {
    touchMoveVectorRef.current = { x, y };
  };

  return (
    <main className="relative w-screen h-screen bg-[#0B1710] flex items-center justify-center overflow-hidden select-none">
      {/* Isolated Full-Viewport Arena Canvas Container */}
      <div className="relative w-full h-full flex items-center justify-center p-1 sm:p-2">
        <TankArenaCanvas
          gameStatus={
            showLeaderboard || showDictionary || showTeacherMenu
              ? gameStatus === 'PLAYING'
                ? 'PAUSED'
                : gameStatus
              : gameStatus
          }
          roundSeed={roundSeed}
          touchMoveVectorRef={touchMoveVectorRef}
          touchFireTriggerRef={touchFireTriggerRef}
          onHudUpdate={handleHudUpdate}
          onFlashcard={handleFlashcard}
          onRoundEnd={handleRoundEnd}
        />
      </div>

      {/* Title Screen Overlay */}
      {gameStatus === 'TITLE_MENU' && (
        <TitleOverlay
          onStart={handleStartNewRound}
          onOpenDictionary={() => setShowDictionary(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenTeacherMenu={() => setShowTeacherMenu(true)}
        />
      )}

      {/* Active Playing HUD */}
      {(gameStatus === 'PLAYING' || gameStatus === 'PAUSED') && (
        <GameHud
          hud={hud}
          flashcard={flashcard}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onPause={() => setGameStatus('PAUSED')}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {/* Touch D-Pad & Shoot Buttons (Visible on Coarse Pointer / Touch Devices) */}
      {gameStatus === 'PLAYING' &&
        !showLeaderboard &&
        !showDictionary &&
        !showTeacherMenu && (
          <div className="hidden [@media(pointer:coarse)]:flex fixed bottom-4 inset-x-4 z-20 items-end justify-between pointer-events-none">
            <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-36 h-36">
              <div />
              <button
                type="button"
                aria-label="Gerak ke atas"
                onPointerDown={() => setTouchAxis(0, -1)}
                onPointerUp={() => setTouchAxis(0, 0)}
                onPointerLeave={() => setTouchAxis(0, 0)}
                className="rounded-xl bg-[#0F1F16]/85 border border-[#C9A96E]/40 flex items-center justify-center text-[#F5F2EB] active:bg-[#2D6A4F]"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Gerak ke kiri"
                onPointerDown={() => setTouchAxis(-1, 0)}
                onPointerUp={() => setTouchAxis(0, 0)}
                onPointerLeave={() => setTouchAxis(0, 0)}
                className="rounded-xl bg-[#0F1F16]/85 border border-[#C9A96E]/40 flex items-center justify-center text-[#F5F2EB] active:bg-[#2D6A4F]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Gerak ke kanan"
                onPointerDown={() => setTouchAxis(1, 0)}
                onPointerUp={() => setTouchAxis(0, 0)}
                onPointerLeave={() => setTouchAxis(0, 0)}
                className="rounded-xl bg-[#0F1F16]/85 border border-[#C9A96E]/40 flex items-center justify-center text-[#F5F2EB] active:bg-[#2D6A4F]"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                aria-label="Gerak ke bawah"
                onPointerDown={() => setTouchAxis(0, 1)}
                onPointerUp={() => setTouchAxis(0, 0)}
                onPointerLeave={() => setTouchAxis(0, 0)}
                className="rounded-xl bg-[#0F1F16]/85 border border-[#C9A96E]/40 flex items-center justify-center text-[#F5F2EB] active:bg-[#2D6A4F]"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <div />
            </div>

            <button
              type="button"
              aria-label="Tembak"
              onPointerDown={() => {
                touchFireTriggerRef.current = true;
              }}
              className="pointer-events-auto w-20 h-20 rounded-full bg-[#E5A93C]/90 border-2 border-[#FFFBEB]/60 text-[#111A14] font-display font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-xl active:scale-95"
            >
              <Crosshair className="w-6 h-6" />
              <span>Tembak</span>
            </button>
          </div>
        )}

      {/* Pause Modal */}
      {gameStatus === 'PAUSED' &&
        !showLeaderboard &&
        !showDictionary &&
        !showTeacherMenu && (
          <PauseModal
            onResume={() => setGameStatus('PLAYING')}
            onRestartRound={handleStartNewRound}
            onOpenDictionary={() => setShowDictionary(true)}
            onBackToTitle={handleBackToTitle}
          />
        )}

      {/* Victory / Game Over Modal */}
      {(gameStatus === 'VICTORY' || gameStatus === 'GAME_OVER') &&
        roundResult &&
        !showLeaderboard && (
          <EndRoundModal
            result={roundResult}
            onSaveScore={handleSaveScore}
            onPlayAgain={handleStartNewRound}
            onOpenLeaderboard={() => setShowLeaderboard(true)}
            onBackToTitle={handleBackToTitle}
          />
        )}

      {/* Sub-modals */}
      {showLeaderboard && (
        <LeaderboardModal
          entries={leaderboard}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      {showDictionary && (
        <DictionaryModal onClose={() => setShowDictionary(false)} />
      )}

      {showTeacherMenu && (
        <TeacherMenuModal
          entries={leaderboard}
          onResetLeaderboard={handleResetLeaderboard}
          onClose={() => setShowTeacherMenu(false)}
        />
      )}
    </main>
  );
}
