import React, { useRef, useEffect, useCallback } from 'react';
import * as C from '../constants';
import type { Brick, Particle, PowerUp, Ball, Difficulty, GameState, ImpactFlash } from '../types';
import { LEVELS } from '../levels';
import { audioPlayer } from '../utils/audio';

interface GameCanvasProps {
  level: number;
  lives: number;
  difficulty: Difficulty;
  gameState: GameState;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setLives: React.Dispatch<React.SetStateAction<number>>;
  onGameOver: () => void;
  onLevelClear: () => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ level, lives, difficulty, gameState, setScore, setLives, onGameOver, onLevelClear }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  
  const paddleXRef = useRef<number>((C.CANVAS_WIDTH - C.PADDLE_WIDTH_NORMAL) / 2);
  const paddleWidthRef = useRef<number>(C.PADDLE_WIDTH_NORMAL);
  const ballSpeedRef = useRef<number>(C.BALL_SPEED_INTERMEDIATE);
  const ballsRef = useRef<Ball[]>([]);
  const bricksRef = useRef<Brick[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const impactFlashesRef = useRef<ImpactFlash[]>([]);
  const activePowerUpTimeouts = useRef<Map<string, number>>(new Map());
  const screenShakeRef = useRef({ intensity: 0, duration: 0 });

  useEffect(() => {
    switch (difficulty) {
        case 'beginner': ballSpeedRef.current = C.BALL_SPEED_BEGINNER; break;
        case 'intermediate': ballSpeedRef.current = C.BALL_SPEED_INTERMEDIATE; break;
        case 'hard': ballSpeedRef.current = C.BALL_SPEED_HARD; break;
    }
  }, [difficulty]);

  const createBricks = useCallback(() => {
    const currentLevelLayout = LEVELS[level - 1];
    if (!currentLevelLayout) return [];

    const newBricks: Brick[] = [];
    const levelRowCount = currentLevelLayout.length;
    const levelColumnCount = currentLevelLayout[0].length;
    
    const brickWidth = (C.CANVAS_WIDTH - C.BRICK_OFFSET_LEFT * 2 - (levelColumnCount -1) * C.BRICK_PADDING) / levelColumnCount;
    const brickHeight = C.BRICK_HEIGHT;

    for (let r = 0; r < levelRowCount; r++) {
      for (let c = 0; c < levelColumnCount; c++) {
        const brickType = currentLevelLayout[r][c];
        if (brickType > 0) {
            let type: Brick['type'] = 'normal';
            let color = C.BRICK_COLORS[(brickType - 1) % C.BRICK_COLORS.length];
            let health = 1;
            
            if (brickType === 7) { type = 'hard'; color = C.HARD_BRICK_COLOR; health = 2; }
            else if (brickType === 8) { type = 'indestructible'; color = C.INDESTRUCTIBLE_BRICK_COLOR; }
            else if (brickType === 9) { type = 'powerup'; color = C.POWERUP_BRICK_COLOR; }

            newBricks.push({
                x: c * (brickWidth + C.BRICK_PADDING) + C.BRICK_OFFSET_LEFT,
                y: r * (brickHeight + C.BRICK_PADDING) + C.BRICK_OFFSET_TOP,
                width: brickWidth,
                height: brickHeight,
                status: 1,
                color,
                type,
                health,
            });
        }
      }
    }
    bricksRef.current = newBricks;
  }, [level]);

  const resetBallAndPaddle = useCallback(() => {
    paddleWidthRef.current = C.PADDLE_WIDTH_NORMAL;
    paddleXRef.current = (C.CANVAS_WIDTH - paddleWidthRef.current) / 2;
    ballsRef.current = [{
      x: C.CANVAS_WIDTH / 2,
      y: C.CANVAS_HEIGHT - C.PADDLE_Y_OFFSET - C.PADDLE_HEIGHT - C.BALL_RADIUS,
      dx: 0,
      dy: 0,
      radius: C.BALL_RADIUS,
      status: 'held',
      trail: [],
    }];
    // Clear all active powerups on life loss
    activePowerUpTimeouts.current.forEach(timeoutId => clearTimeout(timeoutId));
    activePowerUpTimeouts.current.clear();
    powerUpsRef.current = [];
  }, []);

  useEffect(() => {
    createBricks();
    resetBallAndPaddle();
    
    return () => { // Cleanup timeouts on component unmount
      activePowerUpTimeouts.current.forEach(timeoutId => clearTimeout(timeoutId));
    };
  }, [createBricks, resetBallAndPaddle]);

  const createExplosion = (x: number, y: number, color: string) => {
    for (let i = 0; i < C.PARTICLE_COUNT; i++) {
        particlesRef.current.push({
            x,
            y,
            dx: (Math.random() - 0.5) * C.PARTICLE_SPEED_MULTIPLIER,
            dy: (Math.random() - 0.5) * C.PARTICLE_SPEED_MULTIPLIER,
            radius: Math.random() * 2 + 1,
            life: C.PARTICLE_LIFESPAN,
            color,
        });
    }
  };

  const createImpactFlash = (x: number, y: number, radius: number, color: string) => {
    impactFlashesRef.current.push({ x, y, radius, color, life: 10 });
  };

  const spawnPowerUp = (x: number, y: number) => {
    const types: PowerUp['type'][] = ['largePaddle', 'multiBall', 'penetratingBall'];
    const type = types[Math.floor(Math.random() * types.length)];
    let color = '#34d399'; // largePaddle
    if (type === 'multiBall') color = '#fb923c';
    if (type === 'penetratingBall') color = '#60a5fa'; // blue-400
    
    powerUpsRef.current.push({
        x, y, width: C.POWERUP_SIZE, height: C.POWERUP_SIZE, type, dy: C.POWERUP_SPEED, color,
    });
  };

  const activatePowerUp = (type: PowerUp['type']) => {
    audioPlayer.playPowerupCollect();
    const timeoutId = activePowerUpTimeouts.current.get(type);
    if(timeoutId) clearTimeout(timeoutId);

    if (type === 'largePaddle') {
        paddleWidthRef.current = C.PADDLE_WIDTH_LARGE;
        const newTimeout = setTimeout(() => {
            paddleWidthRef.current = C.PADDLE_WIDTH_NORMAL;
            activePowerUpTimeouts.current.delete(type);
        }, C.POWERUP_DURATION);
        activePowerUpTimeouts.current.set(type, newTimeout as unknown as number);
    } else if (type === 'multiBall' && ballsRef.current.length > 0) {
        const originalBall = ballsRef.current[0];
        if (originalBall.status === 'moving') {
          const angleOffset = Math.PI / 8; // 22.5 degrees
          const mag = Math.sqrt(originalBall.dx * originalBall.dx + originalBall.dy * originalBall.dy);

          const createNewBall = (angle: number) => ({
             ...originalBall,
             dx: Math.cos(angle) * mag,
             dy: Math.sin(angle) * mag,
             trail: []
          });

          ballsRef.current.push(createNewBall(Math.atan2(originalBall.dy, originalBall.dx) + angleOffset));
          ballsRef.current.push(createNewBall(Math.atan2(originalBall.dy, originalBall.dx) - angleOffset));
        }
    } else if (type === 'penetratingBall') {
        ballsRef.current.forEach(b => b.isPenetrating = true);
        const newTimeout = setTimeout(() => {
            ballsRef.current.forEach(b => b.isPenetrating = false);
            activePowerUpTimeouts.current.delete(type);
        }, C.POWERUP_DURATION);
        activePowerUpTimeouts.current.set(type, newTimeout as unknown as number);
    }
  };

  const triggerScreenShake = (intensity: number, duration: number) => {
      screenShakeRef.current = { intensity, duration };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      let newPaddleX = e.clientX - rect.left - paddleWidthRef.current / 2;
      if (newPaddleX < 0) newPaddleX = 0;
      if (newPaddleX > C.CANVAS_WIDTH - paddleWidthRef.current) newPaddleX = C.CANVAS_WIDTH - paddleWidthRef.current;
      paddleXRef.current = newPaddleX;
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const launchBall = () => {
        if (gameState !== 'playing') return;
        const heldBall = ballsRef.current.find(b => b.status === 'held');
        if (heldBall) {
            heldBall.status = 'moving';
            heldBall.dy = -ballSpeedRef.current;
            heldBall.dx = (Math.random() - 0.5) * 2; // Add slight horizontal randomness
        }
    };
    canvas.addEventListener('click', launchBall);
    return () => canvas.removeEventListener('click', launchBall);
  }, [gameState]);


  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)'; // Motion blur effect
    ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    const shake = screenShakeRef.current;
    const shakeX = shake.duration > 0 ? (Math.random() - 0.5) * shake.intensity : 0;
    const shakeY = shake.duration > 0 ? (Math.random() - 0.5) * shake.intensity : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    
    // Draw Paddle
    ctx.fillStyle = '#67e8f9';
    ctx.fillRect(paddleXRef.current, C.CANVAS_HEIGHT - C.PADDLE_Y_OFFSET - C.PADDLE_HEIGHT, paddleWidthRef.current, C.PADDLE_HEIGHT);

    // Draw Bricks
    bricksRef.current.forEach(brick => {
      if (brick.status === 1) {
        ctx.fillStyle = brick.color;
        if(brick.type === 'hard' && brick.health === 1) ctx.globalAlpha = 0.6;
        ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
        
        ctx.strokeStyle = '#1e293b'; // slate-800
        ctx.lineWidth = 2;
        ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);

        ctx.globalAlpha = 1;
      }
    });

    // Draw PowerUps
    powerUpsRef.current.forEach(powerUp => {
      ctx.shadowBlur = 20;
      ctx.shadowColor = powerUp.color;
      ctx.fillStyle = powerUp.color;
      ctx.fillRect(powerUp.x, powerUp.y, powerUp.width, powerUp.height);
      ctx.shadowBlur = 0;
    });

    // Draw Ball Trails
    ballsRef.current.forEach(ball => {
      ball.trail.forEach((p, index) => {
        const opacity = (index + 1) / ball.trail.length;
        ctx.globalAlpha = opacity * 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ball.radius * (index / ball.trail.length), 0, Math.PI * 2);
        ctx.fillStyle = ball.isPenetrating ? "#a78bfa" : "#f0f9ff";
        ctx.fill();
        ctx.closePath();
      });
    });
    ctx.globalAlpha = 1;

    // Draw Balls
    ballsRef.current.forEach(ball => {
        if (ball.isPenetrating) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = "#a78bfa";
        }
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = ball.isPenetrating ? "#a78bfa" : "#f0f9ff";
        ctx.fill();
        ctx.closePath();
        ctx.shadowBlur = 0;
    });

    // Draw Particles
    particlesRef.current.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / C.PARTICLE_LIFESPAN;
        ctx.fill();
        ctx.closePath();
    });
    
    // Draw Impact Flashes
    impactFlashesRef.current.forEach(flash => {
        ctx.beginPath();
        ctx.globalAlpha = flash.life / 10;
        ctx.arc(flash.x, flash.y, flash.radius * (1 - (flash.life/10)), 0, Math.PI * 2);
        ctx.fillStyle = flash.color;
        ctx.fill();
        ctx.closePath();
    });

    ctx.globalAlpha = 1;
    ctx.restore();
  }, []);

  const update = useCallback(() => {
    if (screenShakeRef.current.duration > 0) screenShakeRef.current.duration--;

    particlesRef.current.forEach((p, index) => {
      p.x += p.dx;
      p.y += p.dy;
      p.life--;
      if (p.life <= 0) particlesRef.current.splice(index, 1);
    });
    
    impactFlashesRef.current.forEach((f, index) => {
        f.life--;
        if (f.life <= 0) impactFlashesRef.current.splice(index, 1);
    });

    powerUpsRef.current.forEach((powerUp, index) => {
        powerUp.y += powerUp.dy;
        if (powerUp.y > C.CANVAS_HEIGHT) {
            powerUpsRef.current.splice(index, 1);
        } else if (
            powerUp.y + powerUp.height > C.CANVAS_HEIGHT - C.PADDLE_Y_OFFSET - C.PADDLE_HEIGHT &&
            powerUp.x + powerUp.width > paddleXRef.current &&
            powerUp.x < paddleXRef.current + paddleWidthRef.current
        ) {
            activatePowerUp(powerUp.type);
            powerUpsRef.current.splice(index, 1);
        }
    });

    ballsRef.current.forEach((ball, ballIndex) => {
        if (ball.status === 'held') {
          ball.x = paddleXRef.current + paddleWidthRef.current / 2;
          ball.y = C.CANVAS_HEIGHT - C.PADDLE_Y_OFFSET - C.PADDLE_HEIGHT - ball.radius;
          return;
        }

        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > 10) ball.trail.shift();

        ball.x += ball.dx;
        ball.y += ball.dy;

        if (ball.x + ball.radius > C.CANVAS_WIDTH || ball.x - ball.radius < 0) {
            ball.dx = -ball.dx;
            createImpactFlash(ball.x, ball.y, 20, '#67e8f9');
            ball.x = ball.x + ball.radius > C.CANVAS_WIDTH ? C.CANVAS_WIDTH - ball.radius : ball.radius;
        }
        if (ball.y - ball.radius < 0) {
            ball.dy = -ball.dy;
            createImpactFlash(ball.x, ball.y, 20, '#67e8f9');
            ball.y = ball.radius;
        }
        
        if (ball.y + ball.radius > C.CANVAS_HEIGHT) {
           ballsRef.current.splice(ballIndex, 1);
           return;
        }
    
        const paddleY = C.CANVAS_HEIGHT - C.PADDLE_Y_OFFSET - C.PADDLE_HEIGHT;
        if (
          ball.dy > 0 &&
          ball.y + ball.radius >= paddleY &&
          ball.y - ball.radius <= paddleY + C.PADDLE_HEIGHT &&
          ball.x + ball.radius >= paddleXRef.current &&
          ball.x - ball.radius <= paddleXRef.current + paddleWidthRef.current
        ) {
          const MAX_REFLECTION_ANGLE = (5 * Math.PI) / 12; // 75 degrees

          const paddleCenter = paddleXRef.current + paddleWidthRef.current / 2;
          const collidePoint = ball.x - paddleCenter;
          const normalizedCollidePoint = collidePoint / (paddleWidthRef.current / 2);

          const reflectionAngle = normalizedCollidePoint * MAX_REFLECTION_ANGLE;
          const speed = ballSpeedRef.current;

          ball.dx = speed * Math.sin(reflectionAngle);
          ball.dy = -speed * Math.cos(reflectionAngle);

          ball.y = paddleY - ball.radius; // Reposition ball to avoid sticking
          audioPlayer.playPaddleHit();
          createImpactFlash(ball.x, ball.y, 25, '#f0f9ff');
        }

        for (const brick of bricksRef.current) {
            if (brick.status === 1) {
                const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
                const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
                const distanceX = ball.x - closestX;
                const distanceY = ball.y - closestY;
                const distanceSquared = (distanceX * distanceX) + (distanceY * distanceY);

                if (distanceSquared < (ball.radius * ball.radius)) {
                    createImpactFlash(closestX, closestY, 30, brick.color);
                    let bounced = false;
                    if (!(ball.isPenetrating && brick.type !== 'indestructible')) {
                        const brickCenterX = brick.x + brick.width / 2;
                        const brickCenterY = brick.y + brick.height / 2;
                        const vecX = ball.x - brickCenterX;
                        const vecY = ball.y - brickCenterY;

                        if (Math.abs(vecX / brick.width) > Math.abs(vecY / brick.height)) {
                            ball.dx = -ball.dx;
                            ball.x = (vecX > 0) ? (brick.x + brick.width + ball.radius) : (brick.x - ball.radius);
                        } else {
                            ball.dy = -ball.dy;
                            ball.y = (vecY > 0) ? (brick.y + brick.height + ball.radius) : (brick.y - ball.radius);
                        }
                        bounced = true;
                    }
                    
                    if (brick.type === 'indestructible') {
                        audioPlayer.playHardBrickHit();
                    } else {
                        if (ball.isPenetrating) brick.health = 0;
                        else if (brick.type === 'hard') brick.health!--;
                        else brick.health = 0;
                        
                        if (brick.health! <= 0) {
                            brick.status = 0;
                            const scoreToAdd = brick.type === 'hard' ? 25 : 10;
                            setScore(prev => prev + scoreToAdd);
                            createExplosion(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color);
                            audioPlayer.playBrickBreak();
                            if (brick.type === 'powerup') {
                                spawnPowerUp(brick.x + brick.width / 2, brick.y + brick.height / 2);
                                audioPlayer.playPowerupSpawn();
                            }
                        } else {
                           audioPlayer.playHardBrickHit();
                        }
                    }
                    
                    if (bounced) break; 
                }
            }
        };
    });

    // Correctly check for level clear after all ball updates
    const breakableBricksLeft = bricksRef.current.filter(b => b.status === 1 && b.type !== 'indestructible').length;
    if (bricksRef.current.length > 0 && breakableBricksLeft === 0) {
        onLevelClear();
        return;
    }

    if (ballsRef.current.length === 0) {
      const newLives = lives - 1;
      setLives(newLives);
      audioPlayer.playLoseLife();
      triggerScreenShake(8, 20);
      if (newLives <= 0) {
        onGameOver();
        return;
      }
      resetBallAndPaddle();
    }

  }, [lives, setLives, onGameOver, resetBallAndPaddle, setScore, onLevelClear]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || gameState === 'paused') {
        if (animationFrameIdRef.current) {
            cancelAnimationFrame(animationFrameIdRef.current);
            animationFrameIdRef.current = null;
        }
        return;
    };
    
    const gameLoop = () => {
      update();
      draw(ctx);
      animationFrameIdRef.current = requestAnimationFrame(gameLoop);
    };
    gameLoop();

    return () => {
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
        animationFrameIdRef.current = null;
      }
    };
  }, [gameState, draw, update]);

  return <canvas ref={canvasRef} width={C.CANVAS_WIDTH} height={C.CANVAS_HEIGHT} />;
};

export default GameCanvas;