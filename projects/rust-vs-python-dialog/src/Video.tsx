import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {speaker: string; text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set(['Python', 'Rust', 'print,', 'aman', 'AI,', 'rajanya.', 'juaranya.', 'compile', 'kencang', 'sepeda', 'balap,', 'kebutuhan', 'keduanya']);

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{renderFrame: (f: number) => void} | null>(null);
  const {delayRender, continueRender} = useDelayRender();

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = sceneRef.current ?? createScene(canvasRef.current);
    sceneRef.current = scene;
    const handle = delayRender(`frame-${frame}`);
    try {
      scene.renderFrame(frame);
    } finally {
      continueRender(handle);
    }
  }, [frame, delayRender, continueRender]);

  const t = frame / 30;
  const phrase = PHRASES.find((p) => t >= p.s - 0.12 && t <= p.e + 0.5);
  const titleIn = Math.min(1, 0.4 + frame / 24);
  // flash lembut whip pan (112-140) & match cut pagar (578)
  const flash = [196, 330, 492, 652, 774, 906, 1014].some((c) => frame >= c - 14 && frame <= c + 14)
    ? Math.sin(((frame % 28) / 28) * Math.PI) * 0.22 : 0;
  const grainSeed = (frame * 2654435761) % 997;

  return (
    <AbsoluteFill style={{backgroundColor: '#141a2e', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(8,10,24,0.34) 100%)',
          pointerEvents: 'none',
        }}
      />
      {flash > 0 ? (
        <AbsoluteFill style={{background: `rgba(255,214,170,${flash})`, pointerEvents: 'none'}} />
      ) : null}
      <AbsoluteFill
        style={{
          opacity: 0.05, pointerEvents: 'none',
          backgroundImage: `repeating-conic-gradient(rgba(255,255,255,0.6) 0% 0.0001%, transparent 0.0002% 0.0003%)`,
          backgroundPosition: `${grainSeed}px ${grainSeed * 2}px`,
          mixBlendMode: 'overlay',
        }}
      />
      {/* judul hook */}
      <div
        style={{
          position: 'absolute', top: 84, left: 40, right: 40, textAlign: 'center',
          opacity: frame < 180 ? titleIn : Math.max(0, 1 - (frame - 180) / 18),
          transform: `translateY(${(1 - titleIn) * -24}px)`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: 'rgba(20,26,46,0.94)', color: '#ff8a3d',
            fontSize: 56, fontWeight: 900, lineHeight: 1.2, padding: '20px 40px',
            borderRadius: 28, border: '4px solid rgba(120,160,230,0.95)',
            boxShadow: '0 10px 34px rgba(10,16,40,0.5)',
          }}
        >
          Rust <span style={{color: '#f4f6ff'}}>vs</span> <span style={{color: '#ffd94d'}}>Python?</span>
        </span>
      </div>
      {/* caption kata-per-kata sinkron suara, kata kunci gold */}
      {phrase ? (
        <div style={{position: 'absolute', bottom: 140, left: 40, right: 40, textAlign: 'center'}}>
          <div style={{marginBottom: 12, textAlign: phrase.speaker === 'kenzo' ? 'right' : phrase.speaker === 'sila' ? 'left' : 'center'}}>
            <span style={{
              display: 'inline-block', fontSize: 34, fontWeight: 900, letterSpacing: 2,
              padding: '8px 26px', borderRadius: 999,
              background: phrase.speaker === 'kenzo' ? '#0e3a4a' : phrase.speaker === 'both' ? '#14532d' : '#4a3a0e',
              color: phrase.speaker === 'kenzo' ? '#22c8f0' : phrase.speaker === 'both' ? '#8ae8a8' : '#f2c14e',
              border: `3px solid ${phrase.speaker === 'kenzo' ? '#22c8f0' : phrase.speaker === 'both' ? '#8ae8a8' : '#f2c14e'}`,
            }}>
              {phrase.speaker === 'kenzo' ? 'KENZO' : phrase.speaker === 'both' ? 'SILA + KENZO' : 'SILA'}
            </span>
          </div>
          <span
            style={{
              display: 'inline-block', background: 'rgba(39,45,60,0.88)',
              border: `3px solid ${phrase.speaker === 'kenzo' ? 'rgba(34,200,240,0.8)' : phrase.speaker === 'both' ? 'rgba(138,232,168,0.8)' : 'rgba(242,193,78,0.8)'}`,
              borderRadius: 24, padding: '16px 30px', fontSize: 48, fontWeight: 800, lineHeight: 1.28,
            }}
          >
            {phrase.words.map((w, i) => {
              const active = t >= w.s && t < w.e + 0.06;
              const spoken = t >= w.s;
              return (
                <span
                  key={i}
                  style={{
                    color: active ? (phrase.speaker === 'kenzo' ? '#22c8f0' : phrase.speaker === 'both' ? '#8ae8a8' : '#f2c14e') : GOLD.has(w.w) && spoken ? '#ffd98a' : '#ffffff',
                    opacity: spoken ? 1 : 0.45,
                    display: 'inline-block',
                    transform: active ? 'scale(1.07)' : 'scale(1)',
                    marginRight: i < phrase.words.length - 1 ? 24 : 0,
                  }}
                >
                  {w.w}
                </span>
              );
            })}
          </span>
        </div>
      ) : null}
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
