import React, { useState, useCallback, useMemo, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import GameOverlay from './components/ui/GameOverlay';
import HUD from './components/ui/HUD';
import { GameState, Difficulty } from './types';
import { PLAYER_LIVES, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { LEVELS } from './levels';
import { audioPlayer } from './utils/audio';

const App: React.FC = () => {
    const [gameState, setGameState] = useState<GameState>('start');
    const [score, setScore] = useState(0);
    const [lives, setLives] = useState(PLAYER_LIVES);
    const [level, setLevel] = useState(1);
    const [difficulty, setDifficulty] = useState<Difficulty>('intermediate');
    const [gameId, setGameId] = useState(0);
    const [isMuted, setIsMuted] = useState(false);

    const maxLevel = useMemo(() => LEVELS.length, []);

    const startGame = useCallback((selectedDifficulty: Difficulty) => {
        audioPlayer.initialize();
        setScore(0);
        setLives(PLAYER_LIVES);
        setLevel(1);
        setDifficulty(selectedDifficulty);
        setGameState('playing');
        setGameId(prevId => prevId + 1);
    }, []);

    const handleRestart = useCallback(() => {
        startGame(difficulty); // Restart with the last selected difficulty
    }, [startGame, difficulty]);
    
    const handleGoToMainMenu = useCallback(() => {
        setGameState('start');
    }, []);

    const handleGameOver = useCallback(() => {
        setGameState('gameOver');
    }, []);

    const handleLevelClear = useCallback(() => {
        if (level === maxLevel) {
            setGameState('win');
        } else {
            setLevel(prevLevel => prevLevel + 1);
            setGameId(prevId => prevId + 1); // Remount canvas for new level
        }
    }, [level, maxLevel]);
    
    const handlePauseToggle = useCallback(() => {
        if (gameState === 'playing') {
            setGameState('paused');
        } else if (gameState === 'paused') {
            setGameState('playing');
        }
    }, [gameState]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                handlePauseToggle();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handlePauseToggle]);


    const toggleMute = () => {
        const newMutedState = !isMuted;
        setIsMuted(newMutedState);
        audioPlayer.toggleMute(newMutedState);
    };

    return (
        <main className="bg-slate-900 text-white min-h-screen flex flex-col items-center justify-center font-mono p-4">
            <header className="text-center mb-4">
                <h1 className="text-5xl font-bold text-cyan-400 tracking-widest animate-pulse">BLOCK BREAKER</h1>
                <p className="text-slate-400 mt-2">A classic arcade game</p>
            </header>
             <div className="w-full max-w-4xl flex justify-end mb-2 px-2">
                 <button onClick={toggleMute} className="text-2xl" aria-label="Toggle sound">
                     {isMuted ? '🔇' : '🔊'}
                 </button>
            </div>
            <div 
                className="relative shadow-2xl shadow-cyan-500/20 border-2 border-cyan-500/50 rounded-lg overflow-hidden bg-slate-800"
                style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
            >
                <GameOverlay 
                    gameState={gameState} 
                    score={score} 
                    onStart={startGame} 
                    onRestart={handleRestart}
                    onResume={() => setGameState('playing')}
                    onGoToMainMenu={handleGoToMainMenu}
                />
                <HUD 
                    score={score} 
                    lives={lives} 
                    level={level} 
                    gameState={gameState}
                    onPauseToggle={handlePauseToggle}
                />
                {(gameState === 'playing' || gameState === 'paused') && (
                    <GameCanvas
                        key={gameId}
                        level={level}
                        lives={lives}
                        difficulty={difficulty}
                        gameState={gameState}
                        setScore={setScore}
                        setLives={setLives}
                        onGameOver={handleGameOver}
                        onLevelClear={handleLevelClear}
                    />
                )}
            </div>
            <footer className="mt-6 text-slate-500 text-sm text-center">
                <p>Move mouse to control paddle. Click to launch ball. Press <kbd className="font-sans border rounded px-1.5 py-0.5 border-slate-600 bg-slate-700">ESC</kbd> to pause.</p>
                <p>Destroy all the blocks to win!</p>
            </footer>
        </main>
    );
};

export default App;