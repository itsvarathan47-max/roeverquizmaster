// Sound effects manager
// You will need to add sound files to the public/sounds directory

export class SoundManager {
    private static sounds: Record<string, HTMLAudioElement> = {};
    private static enabled: boolean = true;

    static preload() {
        const soundFiles = {
            correct: '/sounds/correct.mp3',
            incorrect: '/sounds/incorrect.mp3',
            tick: '/sounds/tick.mp3',
            join: '/sounds/join.mp3',
            complete: '/sounds/complete.mp3',
        };

        Object.entries(soundFiles).forEach(([key, path]) => {
            const audio = new Audio(path);
            audio.preload = 'auto';
            this.sounds[key] = audio;
        });
    }

    static play(sound: 'correct' | 'incorrect' | 'tick' | 'join' | 'complete') {
        if (!this.enabled || !this.sounds[sound]) return;

        // Reset and play
        const audio = this.sounds[sound];
        audio.currentTime = 0;
        audio.play().catch(e => console.error("Sound play failed:", e));
    }

    static toggle(enable: boolean) {
        this.enabled = enable;
    }
}
