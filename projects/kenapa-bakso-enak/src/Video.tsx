import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set(['seenak', 'gurihnya', 'kenyal', 'pedas,', 'wangi,', 'segar.', 'panas:', 'nikmat', 'hangat', 'paham.', 'nambah']);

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
  const flash = frame >= 190 && frame <= 222
    ? Math.sin(((frame - 190) / 32) * Math.PI) * 0.32
    : frame >= 1178 && frame <= 1196
      ? Math.sin(((frame - 1178) / 18) * Math.PI) * 0.26 : 0;
  const grainSeed = (frame * 2654435761) % 997;

  return (
    <AbsoluteFill style={{backgroundColor: '#2b2340', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(30,16,40,0.30) 100%)',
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
      {/* judul hook claim-safe */}
      <div
        style={{
          position: 'absolute', top: 84, left: 40, right: 40, textAlign: 'center',
          opacity: frame < 176 ? titleIn : Math.max(0, 1 - (frame - 176) / 18),
          transform: `translateY(${(1 - titleIn) * -24}px)`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: 'rgba(255,251,240,0.94)', color: '#7a3b12',
            fontSize: 56, fontWeight: 900, lineHeight: 1.2, padding: '20px 40px',
            borderRadius: 28, border: '4px solid rgba(214,90,32,0.95)',
            boxShadow: '0 10px 34px rgba(120,60,20,0.38)',
          }}
        >
          Kenapa Bakso <span style={{color: '#c62f24'}}>Enak?</span>
        </span>
      </div>
      {/* caption kata-per-kata sinkron suara, kata kunci gold */}
      {phrase ? (
        <div style={{position: 'absolute', bottom: 140, left: 40, right: 40, textAlign: 'center'}}>
          <span
            style={{
              display: 'inline-block', background: 'rgba(39,45,60,0.88)',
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
