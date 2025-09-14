import React from 'react';
import { CANVAS_WIDTH } from '../../constants';
import { GameState } from '../../types';

interface HUDProps {
  score: number;
  lives: number;
  level: number;
  gameState: GameState;
  onPauseToggle: () => void;
}

const HUD: React.FC<HUDProps> = ({ score, lives, level, gameState, onPauseToggle }) => {
  return (
    <div
      className="absolute top-0 left-0 w-full p-4 flex justify-between items-center text-lg font-bold text-white z-10 pointer-events-auto"
      style={{ width: CANVAS_WIDTH }}
    >
      <div className="bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-lg border border-slate-600">
        SCORE: <span className="text-cyan-400 tabular-nums">{score.toString().padStart(4, '0')}</span>
      </div>
       <div className="bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-lg border border-slate-600">
        LEVEL: <span className="text-yellow-400">{level}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="bg-slate-800/50 backdrop-blur-sm px-4 py-2 rounded-lg border border-slate-600">
          LIVES: <span className="text-red-500 tracking-widest">{lives > 0 ? '❤️'.repeat(lives) : '💔'}</span>
        </div>
        <button 
          onClick={onPauseToggle}
          className="bg-slate-800/50 backdrop-blur-sm w-12 h-12 flex items-center justify-center rounded-lg border border-slate-600 text-2xl transition-transform transform hover:scale-110"
          aria-label={gameState === 'playing' ? 'Pause Game' : 'Resume Game'}
        >
          {gameState === 'playing' ? '⏸️' : '▶️'}
        </button>
      </div>
    </div>
  );
};

export default HUD;