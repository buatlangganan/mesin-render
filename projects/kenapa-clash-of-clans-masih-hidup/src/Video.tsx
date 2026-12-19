import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js + kit toon cartoon_short)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set([
  'Clash', 'Clans', 'hidup', 'terus?', 'belas,', 'update:', 'baru,', 'event', 'clan', 'war.',
  'pensiun?', 'tim.', 'gampang', 'dalam', 'bertahun-tahun', 'nostalgia,', 'baru', 'awet',
  'dirawat,', 'bubar!',
]);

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
  const phrase = PHRASES.find((p) => t >= p.s - 0.12 && t <= p.e + 0.35);
  const titleIn = Math.min(1, 0.55 + frame / 20);

  return (
    <AbsoluteFill style={{backgroundColor: '#f2dfc4', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      {/* vignette lembut pengganti DOF berat */}
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(36,23,38,0.28) 100%)',
          pointerEvents: 'none',
        }}
      />
      {/* judul hook */}
      <div
        style={{
          position: 'absolute', top: 74, left: 0, right: 0, textAlign: 'center',
          opacity: frame < 105 ? titleIn : Math.max(0, 1 - (frame - 105) / 18),
          transform: `translateY(${(1 - titleIn) * -26}px) scale(${0.92 + titleIn * 0.08})`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: '#241726', color: '#fdf6e3',
            fontSize: 50, fontWeight: 900, lineHeight: 1.15, padding: '18px 34px',
            borderRadius: 28, border: '5px solid #f2c14e',
            boxShadow: '0 10px 0 rgba(36,23,38,0.35)',
          }}
        >
          Kenapa <span style={{color: '#f2c14e'}}>Clash of Clans</span> Masih Hidup Terus?
        </span>
      </div>
      {/* caption kata-per-kata sinkron suara */}
      {phrase ? (
        <div
          style={{
            position: 'absolute', bottom: 128, left: 36, right: 36, textAlign: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-block', background: 'rgba(36,23,38,0.82)',
              borderRadius: 24, padding: '15px 28px', fontSize: 46, fontWeight: 800,
              lineHeight: 1.25,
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
