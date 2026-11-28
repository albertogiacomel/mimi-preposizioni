import { registerGameProfile } from '../shared/videogames-kit/src/index.js';
import { createIntegratedSettings, GameUIController } from '../shared/videogames-kit/src/integration.js';

export interface SharedUIHandle {
  controller: GameUIController;
  canSpeak: () => boolean;
  canPlaySound: () => boolean;
}

export function mountSharedUI({ onStopAudio }: { onStopAudio: () => void }): SharedUIHandle {
  registerGameProfile({
    gameId: 'mimi-preposizioni',
    channels: ['voice', 'effects'],
    defaults: {
      language: 'it',
      voice: true,
      effects: true,
      music: false
    },
    messages: {
      it: { normal: 'Con calma' },
      en: { normal: 'At your pace' }
    }
  });

  const settings = createIntegratedSettings('mimi-preposizioni', {
    onError: (error, operation) => {
      document.body.dataset.preferenceStorage = 'unavailable';
      window.dispatchEvent(
        new CustomEvent('preference-storage-error', {
          detail: { operation, message: error instanceof Error ? error.message : String(error) }
        })
      );
    }
  });

  const controls = document.getElementById('game-controls');
  if (!controls) throw new Error('Game controls mount missing: #game-controls');

  const controller = new GameUIController({
    gameId: 'mimi-preposizioni',
    settings,
    root: document.body,
    mount: controls,
    onOpen: onStopAudio
  });

  const update = () => {
    const snap = settings.getSnapshot();
    controls.lang = snap.language;
    if (snap.muted || !snap.voice) {
      onStopAudio();
    }
  };

  settings.subscribe(update);
  update();

  return {
    controller,
    canSpeak: () => {
      const snap = settings.getSnapshot();
      return !snap.muted && snap.voice;
    },
    canPlaySound: () => {
      const snap = settings.getSnapshot();
      return !snap.muted && snap.effects;
    }
  };
}
