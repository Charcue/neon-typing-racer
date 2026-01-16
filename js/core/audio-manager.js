export class AudioManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.engineOsc = null;
        this.engineLFO = null;
        this.engineGain = null;
        this.isMuted = false;
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) return;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master Volume
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.5; // Default volume
        this.masterGain.connect(this.ctx.destination);

        this.setupEngineSound();
        this.isInitialized = true;
        console.log('Audio System Initialized');
    }

    resume() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    setupEngineSound() {
        // Engine Synth: Sawtooth + Lowpass Filter
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 50; // Base rumble

        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 400;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0; // Start silent

        // LFO for "rumble" texture
        this.engineLFO = this.ctx.createOscillator();
        this.engineLFO.frequency.value = 10; // 10Hz rattle
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 10; // Modulation depth

        this.engineLFO.connect(lfoGain);
        lfoGain.connect(this.engineOsc.frequency);

        // Chain: Osc -> Filter -> Gain -> Master
        this.engineOsc.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.masterGain);

        this.engineOsc.start();
        this.engineLFO.start();
    }

    stopEngine() {
        if (this.engineGain && this.ctx) {
            const t = this.ctx.currentTime;
            this.engineGain.gain.cancelScheduledValues(t);
            this.engineGain.gain.setValueAtTime(this.engineGain.gain.value, t);
            this.engineGain.gain.linearRampToValueAtTime(0, t + 1.0); // 1 second fade out
        }
    }

    updateEnginePitch(speed) {
        if (!this.ctx) return;

        // Speed ranges roughly 0 to 100
        const normalizedSpeed = Math.min(Math.max(speed, 0), 100) / 100;

        // Pitch: 50Hz -> 300Hz
        const targetFreq = 50 + (normalizedSpeed * 250);
        this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.1);

        // Filter: Opens up as you go faster (brighter sound)
        const targetFilter = 400 + (normalizedSpeed * 2000);
        this.engineFilter.frequency.setTargetAtTime(targetFilter, this.ctx.currentTime, 0.1);

        // Volume: Idle rumble to loud roar
        const targetVol = 0.1 + (normalizedSpeed * 0.4);
        this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.1);
    }

    playTypingSound() {
        if (!this.ctx) return;

        // Mechanical Click: Short noise burst + high sine beep
        const t = this.ctx.currentTime;

        // 1. Noise Burst (Key clack)
        const bufferSize = this.ctx.sampleRate * 0.05; // 50ms
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const noiseFilter = this.ctx.createBiquadFilter();
        noiseFilter.type = 'highpass';
        noiseFilter.frequency.value = 1000;

        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.5, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.masterGain);
        noise.start();

        // 2. Tonal "Ping" (Retro feel)
        const osc = this.ctx.createOscillator();
        osc.frequency.value = 800 + (Math.random() * 200); // Slight variation
        osc.type = 'triangle';

        const oscGain = this.ctx.createGain();
        oscGain.gain.setValueAtTime(0.1, t);
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

        osc.connect(oscGain);
        oscGain.connect(this.masterGain);
        osc.start();
        osc.stop(t + 0.1);
    }

    playSuccessSound() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;

        // Major Triad Arpeggio
        [0, 150, 300].forEach((delay, i) => {
            const osc = this.ctx.createOscillator();
            osc.type = 'square';
            // C5, E5, G5
            const freq = [523.25, 659.25, 783.99][i];
            osc.frequency.value = freq;

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.2, t + delay / 1000);
            gain.gain.exponentialRampToValueAtTime(0.001, t + delay / 1000 + 0.4);

            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t + delay / 1000);
            osc.stop(t + delay / 1000 + 0.5);
        });
    }

    playErrorSound() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;

        // Low buzz
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.3); // Pitch drop

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(t + 0.4);
    }

    playLevelUp() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;

        // Rising Sweep
        const osc = this.ctx.createOscillator();
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(2000, t + 1.0);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.3, t);
        gain.gain.linearRampToValueAtTime(0, t + 1.0);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(t + 1.2);
    }
}
