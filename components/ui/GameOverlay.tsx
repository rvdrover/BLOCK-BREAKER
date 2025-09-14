import React from 'react';
import type { GameState, Difficulty } from '../../types';

interface GameOverlayProps {
  gameState: GameState;
  score: number;
  onStart: (difficulty: Difficulty) => void;
  onRestart: () => void;
  onResume: () => void;
  onGoToMainMenu: () => void;
}

const UIButton: React.FC<{ onClick: () => void, children: React.ReactNode, className: string }> = ({ onClick, children, className }) => (
    <button
        onClick={onClick}
        className={`px-6 py-3 font-bold rounded-lg text-lg transition-transform transform hover:scale-105 shadow-lg ${className}`}
    >
        {children}
    </button>
);


const GameOverlay: React.FC<GameOverlayProps> = ({ gameState, score, onStart, onRestart, onResume, onGoToMainMenu }) => {
  if (gameState === 'playing') {
    return null;
  }

  const isEndState = gameState === 'gameOver' || gameState === 'win';
  let title = '';
  let titleColorClass = '';

  switch (gameState) {
    case 'start':
        title = 'SELECT DIFFICULTY';
        titleColorClass = 'text-cyan-400';
        break;
    case 'win':
        title = 'YOU BEAT THE GAME!';
        titleColorClass = 'text-green-400';
        break;
    case 'gameOver':
        title = 'GAME OVER';
        titleColorClass = 'text-red-500';
        break;
    case 'paused':
        title = 'PAUSED';
        titleColorClass = 'text-yellow-400';
        break;
  }
  
  return (
    <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-20">
      <h2 className={`text-6xl font-bold mb-4 ${titleColorClass} animate-pulse`}>{title}</h2>
      {isEndState && <p className="text-2xl mb-8">Final Score: <span className="text-yellow-400">{score}</span></p>}
      
      {gameState === 'start' && (
        <div className="flex gap-4 mt-4">
            <UIButton onClick={() => onStart('beginner')} className="bg-green-500 hover:bg-green-400 text-slate-900 shadow-green-500/50">
                Beginner
            </UIButton>
            <UIButton onClick={() => onStart('intermediate')} className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 shadow-yellow-500/50">
                Intermediate
            </UIButton>
            <UIButton onClick={() => onStart('hard')} className="bg-red-500 hover:bg-red-400 text-slate-900 shadow-red-500/50">
                Hard
            </UIButton>
        </div>
      )}

      {isEndState && (
         <UIButton
            onClick={onRestart}
            className="mt-4 px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-900 !text-xl shadow-cyan-500/50"
        >
            Play Again
        </UIButton>
      )}

      {gameState === 'paused' && (
          <div className="flex gap-4 mt-4">
               <UIButton
                    onClick={onResume}
                    className="px-8 py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-900 !text-xl shadow-cyan-500/50"
                >
                    Resume
                </UIButton>
                <UIButton
                    onClick={onGoToMainMenu}
                    className="px-8 py-4 bg-slate-600 hover:bg-slate-500 text-white !text-xl shadow-slate-600/50"
                >
                    Main Menu
                </UIButton>
          </div>
      )}
    </div>
  );
};

export default GameOverlay;