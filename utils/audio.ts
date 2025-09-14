class AudioPlayer {
  private audioContext: AudioContext | null = null;
  private isMuted: boolean = false;

  public initialize() {
    if (!this.audioContext && typeof window !== 'undefined') {
      try {
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      } catch(e) {
        console.error("Web Audio API is not supported in this browser");
      }
    }
  }

  public toggleMute(muted: boolean) {
    this.isMuted = muted;
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  private playSound(freq: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.2) {
    if (!this.audioContext || this.isMuted) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, this.audioContext.currentTime);
    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  public playPaddleHit() {
    this.playSound(261.63, 0.1, 'square');
  }

  public playBrickBreak() {
    this.playSound(440.00, 0.1, 'triangle');
  }
  
  public playHardBrickHit() {
    this.playSound(110.00, 0.1, 'sawtooth');
  }

  public playPowerupSpawn() {
    this.playSound(523.25, 0.2, 'sine');
  }
  
  public playPowerupCollect() {
    this.playSound(659.25, 0.3, 'sine', 0.3);
  }

  public playLoseLife() {
    this.playSound(130.81, 0.5, 'sawtooth', 0.3);
  }
}

export const audioPlayer = new AudioPlayer();
