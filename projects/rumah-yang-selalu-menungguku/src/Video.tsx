import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set(['merantau', 'ibu', 'rindu', 'kosong', 'hangat', 'pulang', 'pelukannya', 'menungguku']);
const norm = (w: string) => w.toLowerCase().replace(/[^a-z]/g, '');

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
  const titleIn = Math.min(1, 0.35 + frame / 26);
  const titleOut = frame < 168 ? 1 : Math.max(0, 1 - (frame - 168) / 20);
  // kartu akhir muncul saat crane pull-back senja
  const endIn = Math.max(0, Math.min(1, (frame - 1548) / 42));
  // kilau lembut transisi: match cut jendela bus (480), particle dissolve hujan (1170)
  const flash = frame >= 468 && frame <= 496
    ? Math.sin(((frame - 468) / 28) * Math.PI) * 0.30
    : frame >= 1158 && frame <= 1192
      ? Math.sin(((frame - 1158) / 34) * Math.PI) * 0.22 : 0;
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
      {/* judul hook awal */}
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
      {/* caption kata-per-kata sinkron suara, kata kunci gold */}
      {phrase && frame < 1548 ? (
        <div style={{position: 'absolute', bottom: 138, left: 40, right: 40, textAlign: 'center'}}>
          <span
            style={{
              display: 'inline-block', background: 'rgba(34,38,52,0.88)',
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
                    color: active ? '#f2c14e' : GOLD.has(norm(w.w)) && spoken ? '#ffd98a' : '#ffffff',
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
      {/* kartu akhir */}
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
