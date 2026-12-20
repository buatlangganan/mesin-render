import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; speaker: string; scene: number; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const SPEAKER: Record<string, {label: string; color: string; bg: string}> = {
  narator: {label: 'NARATOR', color: '#e8dcc8', bg: 'rgba(58,48,38,0.90)'},
  arga: {label: 'ARGA', color: '#f2c14e', bg: 'rgba(44,54,38,0.92)'},
  ibu: {label: 'IBU', color: '#7fd4f2', bg: 'rgba(30,48,66,0.92)'},
};

// Scene gaya lama 55 dtk dipetakan piecewise ke 60 dtk agar dialog+narator muat:
// batas lama [0,9,16,26,35,43,55] -> baru [0,9.5,17,24.5,32.5,45,60]
const OLD_B = [0, 9, 16, 26, 35, 43, 55];
const NEW_B = [0, 9.5, 17, 24.5, 32.5, 45, 60];
const mapFrame = (frame: number) => {
  const t = frame / 30;
  for (let i = 0; i < NEW_B.length - 1; i++) {
    if (t <= NEW_B[i + 1]) {
      const k = (t - NEW_B[i]) / (NEW_B[i + 1] - NEW_B[i]);
      return Math.round((OLD_B[i] + k * (OLD_B[i + 1] - OLD_B[i])) * 30);
    }
  }
  return 1649;
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{renderFrame: (f: number) => void} | null>(null);
  const {delayRender, continueRender} = useDelayRender();
  const sceneFrame = mapFrame(frame);

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = sceneRef.current ?? createScene(canvasRef.current);
    sceneRef.current = scene;
    const handle = delayRender(`frame-${frame}`);
    try {
      scene.renderFrame(sceneFrame);
    } finally {
      continueRender(handle);
    }
  }, [frame, sceneFrame, delayRender, continueRender]);

  const t = frame / 30;
  const phrase = PHRASES.find((p) => t >= p.s - 0.12 && t <= p.e + 0.45);
  const sp = phrase ? SPEAKER[phrase.speaker] : null;
  const titleIn = Math.min(1, 0.35 + frame / 26);
  const titleOut = frame < 150 ? 1 : Math.max(0, 1 - (frame - 150) / 20);
  const endIn = Math.max(0, Math.min(1, (frame - 1700) / 42));
  const flash = frame >= 498 && frame <= 526
    ? Math.sin(((frame - 498) / 28) * Math.PI) * 0.30
    : frame >= 1148 && frame <= 1182
      ? Math.sin(((frame - 1148) / 34) * Math.PI) * 0.22 : 0;
  const grainSeed = (frame * 2654435761) % 997;

  return (
    <AbsoluteFill style={{backgroundColor: '#2b2340', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(26,16,34,0.30) 100%)',
          pointerEvents: 'none',
        }}
      />
      {flash > 0 ? (
        <AbsoluteFill style={{background: `rgba(255,226,190,${flash})`, pointerEvents: 'none'}} />
      ) : null}
      <AbsoluteFill
        style={{
          opacity: 0.05, pointerEvents: 'none',
          backgroundImage: `repeating-conic-gradient(rgba(255,255,255,0.6) 0% 0.0001%, transparent 0.0002% 0.0003%)`,
          backgroundPosition: `${grainSeed}px ${grainSeed * 2}px`,
          mixBlendMode: 'overlay',
        }}
      />
      <div
        style={{
          position: 'absolute', top: 78, left: 44, right: 44, textAlign: 'center',
          opacity: titleIn * titleOut,
          transform: `translateY(${(1 - titleIn) * -24}px)`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: 'rgba(255,248,232,0.95)', color: '#5d3a1a',
            fontSize: 58, fontWeight: 900, lineHeight: 1.18, padding: '22px 38px',
            borderRadius: 28, border: '4px solid rgba(168,104,52,0.95)',
            boxShadow: '0 10px 34px rgba(90,50,20,0.38)',
          }}
        >
          Rumah yang Selalu <span style={{color: '#b3541e'}}>Menungguku</span>
        </span>
      </div>
      {phrase && sp && frame < 1700 ? (
        <div style={{position: 'absolute', bottom: 128, left: 40, right: 40, textAlign: 'center'}}>
          <div style={{marginBottom: -18, position: 'relative', zIndex: 2}}>
            <span
              style={{
                display: 'inline-block', background: sp.color, color: '#2c2018',
                fontSize: 30, fontWeight: 900, letterSpacing: 3,
                padding: '6px 26px', borderRadius: 999,
                boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
              }}
            >
              {sp.label}
            </span>
          </div>
          <span
            style={{
              display: 'inline-block', background: sp.bg,
              border: `3px solid ${sp.color}`,
              borderRadius: 24, padding: '26px 30px 16px', fontSize: 48, fontWeight: 800, lineHeight: 1.28,
            }}
          >
            {phrase.words.map((w, i) => {
              const active = t >= w.s && t < w.e + 0.06;
              const spoken = t >= w.s;
              return (
                <span
                  key={i}
                  style={{
                    color: active ? sp.color : '#ffffff',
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
      {endIn > 0 ? (
        <div
          style={{
            position: 'absolute', top: 300, left: 60, right: 60, textAlign: 'center',
            opacity: endIn,
            transform: `translateY(${(1 - endIn) * 34}px) scale(${0.96 + endIn * 0.04})`,
          }}
        >
          <span
            style={{
              display: 'inline-block', background: 'rgba(255,246,224,0.96)', color: '#5d3a1a',
              fontSize: 64, fontWeight: 900, lineHeight: 1.22, padding: '34px 44px',
              borderRadius: 34, border: '5px solid rgba(179,84,30,0.95)',
              boxShadow: '0 16px 44px rgba(90,40,10,0.45)',
            }}
          >
            Rumah yang Selalu
            <br />
            <span style={{color: '#b3541e'}}>Menungguku</span>
            <div style={{fontSize: 34, fontWeight: 700, color: '#8a6a4a', marginTop: 16}}>
              sejauh apa pun merantau, ada yang menunggu pulang
            </div>
          </span>
        </div>
      ) : null}
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
