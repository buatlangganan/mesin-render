import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set(['mendengar', 'pikiran', 'bocor.', 'panik.', 'sadar,', 'pura-pura', 'jujur,', 'tulus,', 'hangat']);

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
  // flash lembut saat hening pecah menuju sadar (scene 3 -> 4)
  const flash = frame >= 700 && frame <= 752
    ? Math.sin(((frame - 700) / 52) * Math.PI) * 0.45 : 0;
  // grain deterministik per frame
  const grainSeed = (frame * 2654435761) % 997;

  return (
    <AbsoluteFill style={{backgroundColor: '#a9d6ec', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(70,50,20,0.28) 100%)',
          pointerEvents: 'none',
        }}
      />
      {flash > 0 ? (
        <AbsoluteFill style={{background: `rgba(255,214,165,${flash})`, pointerEvents: 'none'}} />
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
          opacity: frame < 130 ? titleIn : Math.max(0, 1 - (frame - 130) / 20),
          transform: `translateY(${(1 - titleIn) * -24}px)`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: 'rgba(255,251,240,0.92)', color: '#274b63',
            fontSize: 47, fontWeight: 900, lineHeight: 1.22, padding: '20px 36px',
            borderRadius: 28, border: '4px solid rgba(242,165,65,0.9)',
            boxShadow: '0 10px 34px rgba(120,80,30,0.35)',
          }}
        >
          Bagaimana Jika Semua Orang Bisa Mendengar <span style={{color: '#e76f51'}}>Pikiranmu?</span>
        </span>
      </div>
      {/* caption kata-per-kata sinkron suara */}
      {phrase ? (
        <div style={{position: 'absolute', bottom: 140, left: 40, right: 40, textAlign: 'center'}}>
          <span
            style={{
              display: 'inline-block', background: 'rgba(39,55,72,0.86)',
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
                    color: active ? '#f2c14e' : GOLD.has(w.w) && spoken ? '#ffd98a' : '#ffffff',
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
