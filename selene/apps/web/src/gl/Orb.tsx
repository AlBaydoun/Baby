import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { diffDays, type Prediction } from '@selene/core';
import { PHASE_COLORS, hexToRgb01 } from '../theme';
import { createOrb, type OrbHandle } from './renderer';

/**
 * The ambient background.
 *
 * Every uniform is derived from the model, so the background is a readout, not
 * wallpaper: the surface gets choppier as the period approaches, the light
 * dims when the prediction is uncertain, and the colour is the current phase.
 */
export function Orb({ prediction, pulseToken }: { prediction: Prediction; pulseToken: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<OrbHandle | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!canvasRef.current) return;
    const orb = createOrb(canvasRef.current, { reducedMotion: !!reduced });
    handleRef.current = orb;
    if (!orb.ok) setFailed(true);
    return () => orb.destroy();
  }, [reduced]);

  const phase = prediction.phase;
  const colors = PHASE_COLORS[phase];

  useEffect(() => {
    const orb = handleRef.current;
    if (!orb?.ok) return;

    const daysToPeriod = diffDays(prediction.today, prediction.nextPeriod.date);
    // The late luteal phase is when things get physically unsettled, and it is
    // also when the model is least sure — both push the surface around.
    const closing = Math.max(0, 1 - Math.max(daysToPeriod, 0) / 9);
    const uncertainty = 1 - prediction.nextPeriod.confidence;
    const turbulence = Math.min(1, 0.12 + closing * 0.55 + uncertainty * 0.3);

    // What comes next, used for the rim light — the orb leans toward the phase
    // it is heading into.
    const nextPhase =
      phase === 'menstrual'
        ? 'follicular'
        : phase === 'follicular'
          ? 'fertile'
          : phase === 'fertile'
            ? 'ovulation'
            : phase === 'ovulation'
              ? 'luteal'
              : 'menstrual';

    orb.update({
      colorA: hexToRgb01(colors.bright),
      colorB: hexToRgb01(colors.deep),
      colorAccent: hexToRgb01(PHASE_COLORS[nextPhase].bright),
      turbulence,
      energy: prediction.hormones.estrogen,
      glow: prediction.nextPeriod.confidence,
      progress: prediction.phaseProgress,
    });
  }, [prediction, phase, colors]);

  useEffect(() => {
    if (pulseToken > 0) handleRef.current?.pulse();
  }, [pulseToken]);

  if (failed) {
    // No WebGL: a static two-stop nebula in the same phase colours. The app
    // loses the living surface, not its identity.
    return (
      <div
        className="orb-fallback"
        style={
          {
            '--fallback-a': colors.deep,
            '--fallback-b': colors.bright,
          } as React.CSSProperties
        }
        aria-hidden="true"
      />
    );
  }

  return <canvas ref={canvasRef} className="orb-canvas" aria-hidden="true" />;
}
