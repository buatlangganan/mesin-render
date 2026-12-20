import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni (three.js)
import {createScene} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; speaker: string; scene: number; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const SPEAKER: Record<string, {label: string; color: string}> = {
  narator: {label: 'NARATOR', color: '#e8dcc8'},
  arga: {label: 'ARGA', color: '#f2c14e'},
  ibu: {label: 'IBU', color: '#7fd4f2'},
};

// Aturan keras layar/subtitle (2026-12-21): frasa pendek pembicara sama
// digabung jadi satu baris subtitle agar tampil 1,5-4 dtk, maks 2 baris.
type Line = {speaker: string; s: number; e: number; showS: number; showE: number; words: Word[]};
const LINES: Line[] = (() => {
  const grouped: {speaker: string; scene: number; s: number; e: number; words: Word[]}[] = [];
  for (const p of PHRASES) {
    const last = grouped[grouped.length - 1];
    if (last && last.speaker === p.speaker && last.scene === p.scene
        && p.e - last.s <= 3.55 && last.words.length + p.words.length <= 10) {
      last.e = p.e;
      last.words = [...last.words, ...p.words];
    } else {
      grouped.push({speaker: p.speaker, scene: p.scene, s: p.s, e: p.e, words: [...p.words]});
    }
  }
  return grouped.map((g, i) => {
    const showS = Math.max(0, g.s - 0.1);
    const nextS = i + 1 < grouped.length ? grouped[i + 1].s - 0.15 : 60;
    const showE = Math.min(nextS, showS + 4, Math.max(g.e + 0.4, showS + 1.5));
    return {speaker: g.speaker, s: g.s, e: g.e, showS, showE, words: g.words};
  });
})();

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
// Cross-dissolve 0,5 dtk (15 frame) tiap pindah waktu/lokasi, termasuk
// potongan telepon kos->dapur di dalam scene 5 (frame baru 1164).
const DISSOLVE_AT = [285, 510, 735, 975, 1164, 1350];
const DISSOLVE_LEN = 15;

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvas2Ref = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{renderFrame: (f: number) => void} | null>(null);
  const scene2Ref = useRef<{renderFrame: (f: number) => void} | null>(null);
  const {delayRender, continueRender} = useDelayRender();
  const dissolveB = DISSOLVE_AT.find((b) => frame >= b && frame < b + DISSOLVE_LEN);
  const dissolveK = dissolveB === undefined ? 0 : (frame - dissolveB + 1) / DISSOLVE_LEN;

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = sceneRef.current ?? createScene(canvasRef.current);
    sceneRef.current = scene;
    const handle = delayRender(`frame-${frame}`);
    try {
      // selama dissolve canvas bawah memutar scene lama (mundur 15 frame),
      // canvas atas scene baru yang memudar masuk
      scene.renderFrame(mapFrame(dissolveB === undefined ? frame : frame - DISSOLVE_LEN));
      if (dissolveB !== undefined && canvas2Ref.current) {
        const scene2 = scene2Ref.current ?? createScene(canvas2Ref.current);
        scene2Ref.current = scene2;
        scene2.renderFrame(mapFrame(frame));
      }
    } finally {
      continueRender(handle);
    }
  }, [frame, dissolveB, delayRender, continueRender]);

  const t = frame / 30;
  const line = LINES.find((l) => t >= l.showS && t < l.showE);
  const sp = line ? SPEAKER[line.speaker] : null;
  const titleIn = Math.min(1, 0.35 + frame / 26);
  const titleOut = frame < 150 ? 1 : Math.max(0, 1 - (frame - 150) / 20);
  const endIn = Math.max(0, Math.min(1, (frame - 1700) / 42));
  const grainSeed = (frame * 2654435761) % 997;

  return (
    <AbsoluteFill style={{backgroundColor: '#2b2340', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      <canvas
        ref={canvas2Ref}
        width={1080}
        height={1920}
        style={{
          position: 'absolute', top: 0, left: 0, width: 1080, height: 1920,
          opacity: dissolveK, display: dissolveB === undefined ? 'none' : 'block',
        }}
      />
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 55%, rgba(26,16,34,0.30) 100%)',
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.05, pointerEvents: 'none',
          backgroundImage: `repeating-conic-gradient(rgba(255,255,255,0.6) 0% 0.0001%, transparent 0.0002% 0.0003%)`,
          backgroundPosition: `${grainSeed}px ${grainSeed * 2}px`,
          mixBlendMode: 'overlay',
        }}
      />
      {/* kartu judul pembuka: satu-satunya elemen di zona Y0-250 */}
      <div
        style={{
          position: 'absolute', top: 70, left: 44, right: 44, textAlign: 'center',
          opacity: titleIn * titleOut,
          transform: `translateY(${(1 - titleIn) * -24}px)`,
        }}
      >
        <span
          style={{
            display: 'inline-block', background: 'rgba(255,248,232,0.95)', color: '#5d3a1a',
            fontSize: 56, fontWeight: 900, lineHeight: 1.18, padding: '20px 36px',
            borderRadius: 28, border: '4px solid rgba(168,104,52,0.95)',
            boxShadow: '0 10px 34px rgba(90,50,20,0.38)',
          }}
        >
          Rumah yang Selalu <span style={{color: '#b3541e'}}>Menungguku</span>
        </span>
      </div>
      {/* subtitle aturan keras: label tepat di atas box, box maks lebar 880,
          font 46 bold maks 2 baris, bg hitam 60%, radius 16, outline tipis.
          Label mulai Y1090; box 1 baris pusat ~Y1188, 2 baris pusat ~Y1217,
          tepi bawah box maks ~Y1293 (di atas batas Y1340). */}
      {line && sp ? (
        <div
          style={{
            position: 'absolute', top: 1090, left: 0, right: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
          }}
        >
          <span
            style={{
              display: 'inline-block', background: sp.color, color: '#2c2018',
              fontSize: 26, fontWeight: 900, letterSpacing: 3,
              padding: '4px 20px', borderRadius: 999, marginBottom: 8,
              boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
            }}
          >
            {sp.label}
          </span>
          <span
            style={{
              display: 'inline-block', maxWidth: 880, boxSizing: 'border-box', textAlign: 'center',
              background: 'rgba(0,0,0,0.60)',
              border: '1.5px solid rgba(255,255,255,0.35)',
              borderRadius: 16, padding: '16px 24px',
              fontSize: 46, fontWeight: 700, lineHeight: 1.25,
            }}
          >
            {line.words.map((w, i) => {
              const active = t >= w.s && t < w.e + 0.06;
              const spoken = t >= w.s;
              return (
                <span
                  key={i}
                  style={{
                    color: active ? sp.color : '#ffffff',
                    opacity: spoken ? 1 : 0.55,
                    display: 'inline-block',
                    transform: active ? 'scale(1.07)' : 'scale(1)',
                    marginRight: i < line.words.length - 1 ? 14 : 0,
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
