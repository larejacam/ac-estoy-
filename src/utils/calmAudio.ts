import type { BreathAmbienceKind } from '../types/app';

/**
 * Motor de audio procedural sin archivos externos (Web Audio API).
 * - Ambientes aleatorios para respiración: viento, lluvia o agua.
 * - Latido lub-dub sutil y cálido a frecuencia fija tranquila (65 lpm).
 * - Sonidos diferenciados y agradables para cada minijuego.
 */

let sharedCtx: AudioContext | null = null;
let pinkNoiseBuffer: AudioBuffer | null = null;
let shortWhiteNoiseBuffer: AudioBuffer | null = null;

interface AmbienceNodes {
  kind: BreathAmbienceKind;
  sources: AudioBufferSourceNode[];
  oscillators: OscillatorNode[];
  mainFilter: BiquadFilterNode;
  secondaryFilter?: BiquadFilterNode;
  masterGain: GainNode;
}

let activeAmbience: AmbienceNodes | null = null;

export const BREATH_AMBIENCE_LABELS: Record<BreathAmbienceKind, string> = {
  wind: 'Viento suave',
  rain: 'Lluvia serena',
  water: 'Agua tranquila',
};

export function pickRandomBreathAmbience(exclude?: BreathAmbienceKind): BreathAmbienceKind {
  const options: BreathAmbienceKind[] = ['wind', 'rain', 'water'];
  const pool = exclude ? options.filter((o) => o !== exclude) : options;
  return pool[Math.floor(Math.random() * pool.length)];
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume();
  }
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBuffer && pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
    return pinkNoiseBuffer;
  }
  const length = ctx.sampleRate * 5;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, pink));
  }

  const fadeSamples = Math.floor(ctx.sampleRate * 0.1);
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    data[i] *= k;
    data[length - 1 - i] *= k;
  }

  pinkNoiseBuffer = buffer;
  return buffer;
}

function getShortNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (shortWhiteNoiseBuffer && shortWhiteNoiseBuffer.sampleRate === ctx.sampleRate) {
    return shortWhiteNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.15);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  shortWhiteNoiseBuffer = buffer;
  return buffer;
}

// ============================================================================
// AMBIENTE DE RESPIRACIÓN (Viento / Lluvia / Agua) y LATIDO 65 LPM
// ============================================================================

function computeAmbienceGain(kind: BreathAmbienceKind, volume: number): number {
  const safeVol = Math.max(0.05, Math.min(1, volume));
  if (kind === 'wind') return safeVol * 0.36;
  if (kind === 'rain') return safeVol * 0.32;
  return safeVol * 0.34;
}

export function startBreathAmbience(
  kind: BreathAmbienceKind = 'rain',
  volume = 0.55
): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (activeAmbience && activeAmbience.kind === kind) {
    setAmbienceVolume(volume);
    return true;
  }

  if (activeAmbience) {
    stopBreathAmbienceImmediate();
  }

  try {
    const now = ctx.currentTime;
    const sources: AudioBufferSourceNode[] = [];
    const oscillators: OscillatorNode[] = [];
    const masterGain = ctx.createGain();
    const targetGain = computeAmbienceGain(kind, volume);

    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.exponentialRampToValueAtTime(targetGain, now + 0.5);
    masterGain.connect(ctx.destination);

    if (kind === 'wind') {
      // Viento sereno: ruido rosa pasado por filtro pasabanda + pasabajos con modulación lenta
      const source = ctx.createBufferSource();
      source.buffer = getPinkNoiseBuffer(ctx);
      source.loop = true;

      const mainFilter = ctx.createBiquadFilter();
      mainFilter.type = 'lowpass';
      mainFilter.frequency.setValueAtTime(340, now);
      mainFilter.Q.setValueAtTime(0.8, now);

      const windSweep = ctx.createBiquadFilter();
      windSweep.type = 'bandpass';
      windSweep.frequency.setValueAtTime(290, now);
      windSweep.Q.setValueAtTime(0.65, now);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(0.14, now);
      lfoGain.gain.setValueAtTime(95, now);
      lfo.connect(lfoGain);
      lfoGain.connect(windSweep.frequency);
      lfo.start(now);
      oscillators.push(lfo);

      source.connect(windSweep);
      windSweep.connect(mainFilter);
      mainFilter.connect(masterGain);
      source.start(now);
      sources.push(source);

      activeAmbience = { kind, sources, oscillators, mainFilter, secondaryFilter: windSweep, masterGain };
      return true;
    }

    if (kind === 'rain') {
      // Lluvia suave: cuerpo cálido + capa fina de llovizna filtrada
      const bodySource = ctx.createBufferSource();
      bodySource.buffer = getPinkNoiseBuffer(ctx);
      bodySource.loop = true;

      const mainFilter = ctx.createBiquadFilter();
      mainFilter.type = 'lowpass';
      mainFilter.frequency.setValueAtTime(980, now);
      mainFilter.Q.setValueAtTime(0.5, now);

      const bodyGain = ctx.createGain();
      bodyGain.gain.setValueAtTime(0.75, now);

      bodySource.connect(mainFilter);
      mainFilter.connect(bodyGain);
      bodyGain.connect(masterGain);
      bodySource.start(now);
      sources.push(bodySource);

      const mistSource = ctx.createBufferSource();
      mistSource.buffer = getPinkNoiseBuffer(ctx);
      mistSource.loop = true;

      const mistFilter = ctx.createBiquadFilter();
      mistFilter.type = 'bandpass';
      mistFilter.frequency.setValueAtTime(2350, now);
      mistFilter.Q.setValueAtTime(0.7, now);

      const mistGain = ctx.createGain();
      mistGain.gain.setValueAtTime(0.35, now);

      mistSource.connect(mistFilter);
      mistFilter.connect(mistGain);
      mistGain.connect(masterGain);
      mistSource.start(now, 1.3);
      sources.push(mistSource);

      activeAmbience = { kind, sources, oscillators, mainFilter, secondaryFilter: mistFilter, masterGain };
      return true;
    }

    // Agua tranquila: corriente grave + murmullo suave de arroyo modulado
    const deepStream = ctx.createBufferSource();
    deepStream.buffer = getPinkNoiseBuffer(ctx);
    deepStream.loop = true;

    const mainFilter = ctx.createBiquadFilter();
    mainFilter.type = 'lowpass';
    mainFilter.frequency.setValueAtTime(420, now);
    mainFilter.Q.setValueAtTime(0.9, now);

    const brookSource = ctx.createBufferSource();
    brookSource.buffer = getPinkNoiseBuffer(ctx);
    brookSource.loop = true;

    const brookFilter = ctx.createBiquadFilter();
    brookFilter.type = 'bandpass';
    brookFilter.frequency.setValueAtTime(780, now);
    brookFilter.Q.setValueAtTime(2.2, now);

    const brookLfo = ctx.createOscillator();
    const brookLfoGain = ctx.createGain();
    brookLfo.type = 'sine';
    brookLfo.frequency.setValueAtTime(0.24, now);
    brookLfoGain.gain.setValueAtTime(190, now);
    brookLfo.connect(brookLfoGain);
    brookLfoGain.connect(brookFilter.frequency);
    brookLfo.start(now);
    oscillators.push(brookLfo);

    const brookGain = ctx.createGain();
    brookGain.gain.setValueAtTime(0.55, now);

    deepStream.connect(mainFilter);
    mainFilter.connect(masterGain);
    brookSource.connect(brookFilter);
    brookFilter.connect(brookGain);
    brookGain.connect(masterGain);

    deepStream.start(now);
    brookSource.start(now, 2.1);
    sources.push(deepStream, brookSource);

    activeAmbience = { kind, sources, oscillators, mainFilter, secondaryFilter: brookFilter, masterGain };
    return true;
  } catch {
    return false;
  }
}

export function updateBreathAmbiencePhase(
  phase: 'inhale' | 'hold' | 'exhale' | 'rest'
): void {
  if (!activeAmbience || !sharedCtx) return;
  try {
    const now = sharedCtx.currentTime;
    const freq = activeAmbience.mainFilter.frequency;
    freq.cancelScheduledValues(now);
    freq.setValueAtTime(Math.max(180, freq.value), now);

    const ranges: Record<BreathAmbienceKind, { high: number; mid: number; low: number }> = {
      wind: { high: 620, mid: 440, low: 250 },
      rain: { high: 1280, mid: 980, low: 680 },
      water: { high: 680, mid: 490, low: 330 },
    };
    const r = ranges[activeAmbience.kind];

    if (phase === 'inhale') {
      freq.exponentialRampToValueAtTime(r.high, now + 3.5);
    } else if (phase === 'hold') {
      freq.exponentialRampToValueAtTime(r.mid, now + 1.8);
    } else if (phase === 'exhale') {
      freq.exponentialRampToValueAtTime(r.low, now + 5.2);
    } else {
      freq.exponentialRampToValueAtTime(r.low, now + 1.2);
    }
  } catch {
    // ignore
  }
}

export function setAmbienceVolume(volume: number): void {
  if (!activeAmbience || !sharedCtx) return;
  try {
    const now = sharedCtx.currentTime;
    const targetGain = computeAmbienceGain(activeAmbience.kind, volume);
    activeAmbience.masterGain.gain.setTargetAtTime(targetGain, now, 0.08);
  } catch {
    // ignore
  }
}

function cleanupAmbienceNodes(nodes: AmbienceNodes): void {
  for (const s of nodes.sources) {
    try {
      s.stop();
      s.disconnect();
    } catch {
      // ignore
    }
  }
  for (const o of nodes.oscillators) {
    try {
      o.stop();
      o.disconnect();
    } catch {
      // ignore
    }
  }
  try {
    nodes.mainFilter.disconnect();
    nodes.secondaryFilter?.disconnect();
    nodes.masterGain.disconnect();
  } catch {
    // ignore
  }
}

function stopBreathAmbienceImmediate(): void {
  if (!activeAmbience) return;
  const nodes = activeAmbience;
  activeAmbience = null;
  cleanupAmbienceNodes(nodes);
}

export function stopBreathAmbience(): void {
  if (!activeAmbience || !sharedCtx) return;
  const nodes = activeAmbience;
  activeAmbience = null;
  try {
    const now = sharedCtx.currentTime;
    nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    window.setTimeout(() => {
      cleanupAmbienceNodes(nodes);
    }, 320);
  } catch {
    cleanupAmbienceNodes(nodes);
  }
}

/**
 * Latido sutil, grave y cálido sincronizado al pulso tranquilo de 65 bpm.
 */
export function playHeartbeatLubDub(volume = 0.6): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const safeVol = Math.max(0.08, Math.min(1, volume));
  const now = ctx.currentTime;

  const triggerThump = (offset: number, startFreq: number, endFreq: number, peakGain: number) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now + offset);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + 0.11);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, now + offset);

    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.linearRampToValueAtTime(peakGain * safeVol, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + offset);
    osc.stop(now + offset + 0.17);
  };

  triggerThump(0, 64, 39, 0.34);
  triggerThump(0.24, 52, 35, 0.22);
}

// ============================================================================
// SONIDOS DISTINTOS POR MINIJUEGO (volumen agradable, nunca estridente)
// ============================================================================

/** Dados: golpe seco/suave de madera o piedra al rodar y caer */
export function playDiceWoodRoll(masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.1, Math.min(1, masterVolume));
  const now = ctx.currentTime;

  const clack = (offset: number, toneHz: number, level: number) => {
    const noise = ctx.createBufferSource();
    noise.buffer = getShortNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(toneHz * 2.4, now + offset);
    bp.Q.setValueAtTime(2.5, now + offset);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now + offset);
    nGain.gain.linearRampToValueAtTime(0.16 * level * vol, now + offset + 0.005);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now + offset);
    noise.stop(now + offset + 0.055);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(toneHz, now + offset);
    osc.frequency.exponentialRampToValueAtTime(toneHz * 0.58, now + offset + 0.055);
    oGain.gain.setValueAtTime(0.001, now + offset);
    oGain.gain.linearRampToValueAtTime(0.18 * level * vol, now + offset + 0.006);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);

    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.08);
  };

  clack(0, 210, 0.75);
  clack(0.09, 245, 0.6);
  clack(0.22, 175, 1.0);
  clack(0.29, 155, 0.85);
}

/** Burbujas: pop suave y redondo */
export function playBubblePop(seed = 0, masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.1, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const base = 390 + (seed % 5) * 52;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.55, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore
  }
}

/** Lienzo de luz: tono armónico muy suave */
export function playLightStrokeTone(freq = 330, masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.1, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09 * vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {
    // ignore
  }
}

/** Interruptor / Palanca táctil: chasquido limpio de traba */
export function playTactileSwitch(on: boolean, masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.1, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 310 : 250, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 520 : 170, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // ignore
  }
}

/** Esferas armónicas / Ondas Plus / Constelación: resonancia cálida */
export function playHarmonicOrb(freq = 329.63, masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.1, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.25, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.48);
    overtone.stop(now + 0.48);
  } catch {
    // ignore
  }
}

/** Datos guau: destello suave de dos notas al saltar de tarjeta */
export function playCuriosityChime(seed = 0, masterVolume = 0.7): void {
  const notes = [392.0, 440.0, 493.88, 523.25, 587.33];
  const base = notes[seed % notes.length];
  playHarmonicOrb(base, masterVolume * 0.7);
}

/**
 * Recordatorio de medicación: campanita cálida doble + pulso suave moderado.
 * Avisa con claridad sin sonar a alarma de pánico ni sobresaltar.
 */
export function playMedicationReminderChime(masterVolume = 0.75): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.15, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const playBell = (offset: number, freq: number, peak: number, dur: number) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + offset);
      overGain.gain.setValueAtTime(0.14, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak * vol, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      overtone.start(now + offset);
      osc.stop(now + offset + dur + 0.04);
      overtone.stop(now + offset + dur + 0.04);
    };

    playBell(0, 523.25, 0.22, 0.55); // Do5 cálido
    playBell(0.24, 659.25, 0.24, 0.72); // Mi5 amable
    playBell(0.62, 587.33, 0.16, 0.68); // Re5 suave de cierre
  } catch {
    // ignore
  }
}

/**
 * Hito de caminata: acorde sereno ascendente (Do5 -> Sol5) sin estridencias.
 */
export function playWalkMilestoneChime(masterVolume = 0.7): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0.15, Math.min(1, masterVolume));
  try {
    const now = ctx.currentTime;
    const tone = (offset: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(0.18 * vol, now + offset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + dur + 0.03);
    };
    tone(0, 523.25, 0.45);
    tone(0.18, 659.25, 0.5);
    tone(0.36, 783.99, 0.75);
  } catch {
    // ignore
  }
}
