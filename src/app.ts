import {
  PREPOSITIONS,
  PREPOSITION_KEYS,
  type PrepositionKey,
  type GameMode,
  createInitialState,
  pickRandomPreposition,
  validateAnswer,
  loadStars,
  saveStars
} from './core.js';
import {
  unlockAudio,
  stopAllAudio,
  configureAudioChannels,
  playSuccessSound,
  playWrongSound,
  playPopSound,
  playMeowSound,
  speakText
} from './audio.js';
import { mountSharedUI, type SharedUIHandle } from './site-ui.js';

class MimiApp {
  private state = createInitialState();
  private sharedUI!: SharedUIHandle;
  private confettiParticles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    rotation: number;
    rotSpeed: number;
    alpha: number;
  }> = [];

  private confettiCanvas!: HTMLCanvasElement;
  private confettiCtx!: CanvasRenderingContext2D;

  public init(): void {
    this.sharedUI = mountSharedUI({
      onStopAudio: () => stopAllAudio()
    });

    // Synchronize audio configuration
    setInterval(() => {
      configureAudioChannels({
        sound: this.sharedUI.canPlaySound(),
        voice: this.sharedUI.canSpeak()
      });
    }, 250);

    this.state.stars = loadStars();
    this.setupElements();
    this.setupConfetti();
    this.setMode('explore');
    this.updateStarsDisplay();

    // Unlock audio on first touch/click
    const unlockHandler = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', unlockHandler);
    };
    window.addEventListener('pointerdown', unlockHandler, { once: true });
  }

  private setupElements(): void {
    // Mode tabs
    document.getElementById('btn-mode-explore')?.addEventListener('click', () => this.setMode('explore'));
    document.getElementById('btn-mode-quiz')?.addEventListener('click', () => this.setMode('quiz'));
    document.getElementById('btn-mode-place')?.addEventListener('click', () => this.setMode('place'));

    // Audio buttons
    document.getElementById('btn-speak-en')?.addEventListener('click', () => this.speakCurrent(true));
    document.getElementById('btn-speak-it')?.addEventListener('click', () => this.speakCurrent(false));

    // Cat character click
    const cat = document.getElementById('cat');
    cat?.addEventListener('click', () => this.meowAndBounce());
    cat?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.meowAndBounce();
      }
    });

    // Preposition buttons
    PREPOSITION_KEYS.forEach((key) => {
      const cardId = 'card-' + key.replace(/\s+/g, '-');
      const card = document.getElementById(cardId);
      card?.addEventListener('click', () => this.handleCardClick(key));

      const spot = document.querySelector(`.spot-${key.replace(/\s+/g, '-')}`);
      spot?.addEventListener('click', () => this.handleHotspotClick(key));
    });
  }

  public setMode(mode: GameMode): void {
    this.state.mode = mode;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    const activeMode = document.getElementById(`btn-mode-${mode}`);
    activeMode?.classList.add('active');
    activeMode?.setAttribute('aria-pressed', 'true');

    const stage = document.getElementById('stage');

    if (mode === 'explore') {
      stage?.classList.remove('hotspots-active');
      this.moveMimiTo(this.state.currentPrep);
      this.speakCurrent(true);
    } else if (mode === 'quiz') {
      stage?.classList.remove('hotspots-active');
      this.startQuizRound();
    } else if (mode === 'place') {
      stage?.classList.add('hotspots-active');
      this.startPlaceMission();
    }
  }

  public moveMimiTo(key: PrepositionKey): void {
    const cat = document.getElementById('cat');
    const boxSec = document.getElementById('box-secondary');
    const boxRim = document.getElementById('box-rim');
    if (!cat) return;

    PREPOSITION_KEYS.forEach((k) => cat.classList.remove(PREPOSITIONS[k].posClass));

    const target = PREPOSITIONS[key];
    cat.classList.add(target.posClass);
    this.state.currentPrep = key;

    if (boxSec) {
      if (key === 'between') {
        boxSec.classList.add('visible');
      } else {
        boxSec.classList.remove('visible');
      }
    }

    if (boxRim) {
      boxRim.style.display = key === 'in' ? 'block' : 'none';
    }

    this.updateBanner(target);
    playPopSound();
  }

  private updateBanner(data: typeof PREPOSITIONS[PrepositionKey]): void {
    const hlEn = document.getElementById('hl-word-en');
    const hlIt = document.getElementById('hl-word-it');
    const textEn = document.getElementById('text-en');
    const textIt = document.getElementById('text-it');

    if (hlEn) hlEn.textContent = data.enWord;
    if (hlIt) hlIt.textContent = data.itWord;
    if (textEn) {
      textEn.innerHTML = `The cat is <span class="highlight-word">${data.enWord}</span> the box${data.key === 'between' ? 'es' : ''}!`;
    }
    if (textIt) {
      textIt.innerHTML = `Il gatto è <span class="highlight-word">${data.itWord}</span> la scatola${data.key === 'between' ? 'le' : ''}!`;
    }

    document.querySelectorAll('.prep-card').forEach((c) => c.classList.remove('selected'));
    const activeCard = document.getElementById('card-' + data.key.replace(/\s+/g, '-'));
    activeCard?.classList.add('selected');
  }

  public speakCurrent(isEnglish = true): void {
    if (!this.sharedUI.canSpeak()) return;
    const data = PREPOSITIONS[this.state.currentPrep];
    if (isEnglish) {
      speakText(data.enSentence, 'en-US');
    } else {
      speakText(data.itSentence, 'it-IT');
    }
  }

  public meowAndBounce(): void {
    playMeowSound();
    const cat = document.getElementById('cat');
    if (cat) {
      cat.style.transform += ' scale(1.18) rotate(4deg)';
      setTimeout(() => {
        cat.style.transform = '';
      }, 250);
    }
  }

  private startQuizRound(): void {
    this.state.targetPrep = pickRandomPreposition(this.state.targetPrep);
    this.moveMimiTo(this.state.targetPrep);

    const textEn = document.getElementById('text-en');
    const textIt = document.getElementById('text-it');
    if (textEn) textEn.innerHTML = `Where is Mimi? <span class="highlight-word">???</span>`;
    if (textIt) textIt.innerHTML = `Dov'è Mimi? Tocca la parola giusta! 🐾`;

    document.querySelectorAll('.prep-card').forEach((c) => c.classList.remove('selected'));
    speakText('Where is Mimi?', 'en-US');
  }

  private startPlaceMission(): void {
    this.state.targetPrep = pickRandomPreposition(this.state.targetPrep);
    const data = PREPOSITIONS[this.state.targetPrep];

    const textEn = document.getElementById('text-en');
    const textIt = document.getElementById('text-it');
    if (textEn) textEn.innerHTML = `Put Mimi <span class="highlight-word">${data.enWord}</span> the box!`;
    if (textIt) textIt.innerHTML = `Metti Mimi <span class="highlight-word">${data.itWord}</span> la scatola!`;

    const boxSec = document.getElementById('box-secondary');
    if (boxSec) {
      if (this.state.targetPrep === 'between') {
        boxSec.classList.add('visible');
      } else {
        boxSec.classList.remove('visible');
      }
    }

    speakText(`Put Mimi ${data.enWord.toLowerCase()} the box!`, 'en-US');
  }

  private handleCardClick(key: PrepositionKey): void {
    if (this.state.mode === 'explore') {
      this.moveMimiTo(key);
      this.speakCurrent(true);
    } else if (this.state.mode === 'quiz') {
      if (this.state.targetPrep && validateAnswer(key, this.state.targetPrep)) {
        this.giveReward(true);
        setTimeout(() => {
          if (this.state.mode === 'quiz') this.startQuizRound();
        }, 1800);
      } else {
        this.giveReward(false);
      }
    } else if (this.state.mode === 'place') {
      this.handleHotspotClick(key);
    }
  }

  private handleHotspotClick(key: PrepositionKey): void {
    if (this.state.mode !== 'place') return;
    if (this.state.targetPrep && validateAnswer(key, this.state.targetPrep)) {
      this.moveMimiTo(key);
      this.giveReward(true);
      setTimeout(() => {
        if (this.state.mode === 'place') this.startPlaceMission();
      }, 2000);
    } else {
      this.giveReward(false);
    }
  }

  private giveReward(isCorrect: boolean): void {
    const fb = document.getElementById('feedback');
    const fbText = document.getElementById('feedback-text');
    const fbIcon = document.getElementById('feedback-icon');

    if (!fb || !fbText || !fbIcon) return;

    if (isCorrect) {
      this.state.stars += 1;
      saveStars(this.state.stars);
      this.updateStarsDisplay();
      playSuccessSound();
      this.launchConfetti();

      fb.classList.remove('wrong');
      fb.classList.add('show');
      fbIcon.textContent = '🌟';
      fbText.textContent = 'BRAVISSIMO! GREAT JOB! ⭐';
      speakText('Great job! Bravissimo!', 'en-US');

      setTimeout(() => fb.classList.remove('show'), 1500);
    } else {
      playWrongSound();
      fb.classList.add('wrong');
      fb.classList.add('show');
      fbIcon.textContent = '💡';
      fbText.textContent = 'RIPROVA! TRY AGAIN!';
      setTimeout(() => fb.classList.remove('show'), 1200);
    }
  }

  private updateStarsDisplay(): void {
    const el = document.getElementById('star-count');
    if (el) el.textContent = String(this.state.stars);
  }

  private setupConfetti(): void {
    this.confettiCanvas = document.getElementById('confetti-canvas') as HTMLCanvasElement;
    this.confettiCtx = this.confettiCanvas.getContext('2d')!;

    const resize = () => {
      this.confettiCanvas.width = window.innerWidth;
      this.confettiCanvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    const loop = () => {
      this.updateConfetti();
      requestAnimationFrame(loop);
    };
    loop();
  }

  private launchConfetti(): void {
    const colors = ['#ff5964', '#ffd166', '#06d6a0', '#118ab2', '#9d4edd', '#ff9f1c'];
    let rngState = (0x9e3779b9 + this.confettiParticles.length) | 0;
    const next = () => {
      rngState = (rngState + 0x6d2b79f5) | 0;
      let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < 70; i++) {
      this.confettiParticles.push({
        x: this.confettiCanvas.width / 2 + (next() * 200 - 100),
        y: this.confettiCanvas.height * 0.45,
        vx: (next() - 0.5) * 16,
        vy: (next() - 0.9) * 14,
        size: next() * 9 + 6,
        color: colors[Math.floor(next() * colors.length)] ?? '#ffd166',
        rotation: next() * 360,
        rotSpeed: (next() - 0.5) * 12,
        alpha: 1
      });
    }
  }

  private updateConfetti(): void {
    this.confettiCtx.clearRect(0, 0, this.confettiCanvas.width, this.confettiCanvas.height);
    for (let i = this.confettiParticles.length - 1; i >= 0; i--) {
      const p = this.confettiParticles[i];
      if (!p) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.4;
      p.rotation += p.rotSpeed;
      p.alpha -= 0.015;

      this.confettiCtx.save();
      this.confettiCtx.translate(p.x, p.y);
      this.confettiCtx.rotate((p.rotation * Math.PI) / 180);
      this.confettiCtx.fillStyle = p.color;
      this.confettiCtx.globalAlpha = Math.max(0, p.alpha);
      this.confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      this.confettiCtx.restore();

      if (p.alpha <= 0 || p.y > this.confettiCanvas.height) {
        this.confettiParticles.splice(i, 1);
      }
    }
  }
}

// Bootstrap
window.addEventListener('DOMContentLoaded', () => {
  const app = new MimiApp();
  app.init();
});
