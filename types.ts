export type BrickType = 'normal' | 'hard' | 'indestructible' | 'powerup';

export interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  status: 1 | 0;
  color: string;
  type: BrickType;
  health?: number;
}

export type GameState = 'start' | 'playing' | 'paused' | 'gameOver' | 'win';
export type Difficulty = 'beginner' | 'intermediate' | 'hard';

export type PowerUpType = 'largePaddle' | 'multiBall' | 'penetratingBall';

export interface PowerUp {
  x: number;
  y: number;
  width: number;
  height: number;
  type: PowerUpType;
  dy: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  radius: number;
  life: number;
  color: string;
}

export interface Ball {
  x: number;
  y: number;
  dx: number;
  dy: number;
  radius: number;
  status: 'held' | 'moving';
  isPenetrating?: boolean;
  trail: { x: number; y: number }[];
}

export interface ImpactFlash {
    x: number;
    y: number;
    radius: number;
    life: number;
    color: string;
}