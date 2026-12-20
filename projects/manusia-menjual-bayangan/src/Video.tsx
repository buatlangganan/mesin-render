import React, {useEffect, useRef} from 'react';
import {AbsoluteFill, Audio, Img, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
// @ts-ignore - modul JS murni three.js
import {createScene, BEATS} from './scene.js';
import captions from './captions.json';

type Word = {w: string; s: number; e: number};
type Phrase = {text: string; s: number; e: number; words: Word[]};
const PHRASES = captions as Phrase[];
const GOLD = new Set(['bayangannya', 'bayanganmu."', 'kekayaan.', 'mengetuk', 'bayangannya.', 'harga', 'dirimu', 'sendiri.']);

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const smoother = (t: number) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const seg = (f: number, a: number, b: number) => smoother(ramp(f, a, b));
const back = (t: number) => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const blink = (f: number) => (f % 97) > 91;

type SpriteProps = {
  name: string; x: number; bottom: number; h: number;
  opacity?: number; flip?: boolean; rotate?: number; scaleY?: number;
  skewX?: number; filter?: string; z?: number;
};
const Sprite: React.FC<SpriteProps> = ({name, x, bottom, h, opacity = 1, flip, rotate = 0, scaleY = 1, skewX = 0, filter, z = 5}) => {
  const w = (h * 900) / 1080;
  if (opacity <= 0.01) return null;
  return (
    <Img
      src={staticFile(`sprites/${name}.png`)}
      style={{
        position: 'absolute', left: x - w / 2, top: 1920 - bottom - h, width: w, height: h,
        opacity, zIndex: z, filter,
        transform: `rotate(${rotate}deg) scaleX(${flip ? -1 : 1}) scaleY(${scaleY}) skewX(${skewX}deg)`,
        transformOrigin: '50% 100%',
      }}
    />
  );
};
const Contact: React.FC<{x: number; bottom: number; w: number; opacity?: number}> = ({x, bottom, w, opacity = 0.4}) => (
  <div style={{
    position: 'absolute', left: x - w / 2, top: 1920 - bottom - 26, width: w, height: 52,
    borderRadius: '50%', background: 'rgba(5,4,14,0.85)', opacity, zIndex: 4,
    filter: 'blur(6px)',
  }} />
);

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='240' height='240' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const f = frame;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<{renderFrame: (f: number) => void} | null>(null);
  const {delayRender, continueRender} = useDelayRender();

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = sceneRef.current ?? createScene(canvasRef.current);
    sceneRef.current = scene;
    const handle = delayRender(`frame-${frame}`);
    try { scene.renderFrame(frame); } finally { continueRender(handle); }
  }, [frame, delayRender, continueRender]);

  const t = f / 30;
  const phrase = PHRASES.find((p) => t >= p.s - 0.12 && t <= p.e + 0.35);
  const walk = (speed = 4) => `sila_walk${Math.floor(f / speed) % 8}`;
  const shadowWalk = `shadow_walk${Math.floor(f / 5) % 4}`;
  const idleBlink = blink(f) ? 'sila_blink' : 'sila_idle';

  const chars: React.ReactNode[] = [];

  if (f < BEATS.toko) {
    // ---- gang: sila jalan, bayangan berhenti lalu bangkit sendiri ----
    const walkP = seg(f, 10, 305);
    const silaX = lerp(185, 585, walkP);
    const silaBottom = 300 + Math.abs(Math.sin(f / 4 * Math.PI / 2)) * 6;
    const stopped = seg(f, 215, 250); // bayangan berhenti mengikuti
    const shadowX = lerp(silaX - 95, 345, stopped);
    const rise = seg(f, 255, 330); // bayangan bangkit tegak
    const shadowH = lerp(640, 610, rise);
    chars.push(<Contact key="cs" x={silaX} bottom={292} w={330} opacity={0.35} />);
    chars.push(
      <Sprite key="shadow" name={rise > 0.55 ? (f > 365 ? 'shadow_reach' : 'shadow_idle') : 'shadow_idle'}
        x={shadowX} bottom={288} h={shadowH} z={5}
        opacity={lerp(0.5, 0.96, rise)}
        scaleY={lerp(0.30, 1, rise)} skewX={lerp(-24, 0, rise)}
        rotate={Math.sin(f / 22) * 1.6 * rise} />
    );
    const silaPose = f < 290 ? walk() : f < 332 ? 'sila_look_back' : f < 372 ? 'sila_scared' : idleBlink;
    chars.push(
      <Sprite key="sila" name={silaPose} x={silaX} bottom={silaBottom} h={655} z={6}
        rotate={f >= 332 && f < 372 ? Math.sin(f * 1.4) * 1.8 : 0} />
    );
  } else if (f < BEATS.kaya) {
    // ---- interior toko: tawaran, bayangan lepas masuk toples ----
    const enter = back(ramp(f, BEATS.toko, BEATS.toko + 26));
    const detach = seg(f, 470, 560);
    const toJar = seg(f, 590, 692);
    const shadowX = lerp(lerp(430, 545, detach), 795, toJar);
    const shadowBottom = lerp(300, 745, toJar);
    const shadowH = lerp(600, 210, toJar);
    chars.push(<Contact key="cs" x={335} bottom={292} w={320} opacity={0.4} />);
    chars.push(<Contact key="ck" x={745} bottom={292} w={330} opacity={0.4} />);
    chars.push(
      <Sprite key="sila" name={f > 640 ? 'sila_rich' : f > 560 ? 'sila_point' : idleBlink}
        x={335} bottom={300} h={640 * enter} z={6} />
    );
    chars.push(
      <Sprite key="keeper" name={f >= 456 && f < 640 ? 'keeper_offer' : f >= 652 ? 'keeper_bow' : 'keeper_idle'}
        x={745} bottom={300} h={685 * enter} z={6}
        rotate={f >= 456 && f < 640 ? Math.sin(f / 16) * 1.4 : 0} />
    );
    chars.push(
      <Sprite key="shadow" name={detach > 0.4 && toJar < 0.3 ? 'shadow_reach' : 'shadow_idle'}
        x={shadowX} bottom={shadowBottom} h={shadowH} z={7}
        opacity={lerp(0.55, 0.97, detach) * (1 - seg(f, 668, 694))}
        scaleY={lerp(0.32, 1, detach)} skewX={lerp(-22, 0, detach)}
        rotate={Math.sin(f / 18) * 2.2} />
    );
    if (f > 660) { // kilau toples menyegel bayangan
      const g = seg(f, 660, 694) * (1 - seg(f, 700, 711));
      chars.push(
        <div key="jarGlow" style={{
          position: 'absolute', left: 795 - 190, top: 1920 - 1010, width: 380, height: 380,
          borderRadius: '50%', zIndex: 8, opacity: g,
          background: 'radial-gradient(circle, rgba(255,214,110,0.85) 0%, rgba(255,170,80,0.35) 45%, transparent 70%)',
        }} />
      );
    }
  } else if (f < BEATS.jendela) {
    // ---- kekayaan: sila merayakan, orang-orang menghormati ----
    const pop = back(ramp(f, BEATS.kaya, BEATS.kaya + 24));
    const bounce = Math.abs(Math.sin((f - BEATS.kaya) / 7)) * 26 * (1 - seg(f, 800, 847));
    chars.push(<Contact key="cs" x={540} bottom={292} w={350} opacity={0.35} />);
    const crowd: Array<[number, number, boolean]> = [[150, 455, false], [275, 385, false], [810, 395, true], [940, 465, true]];
    crowd.forEach(([x, h, flip], i) => {
      const bow = Math.sin(f / 13 + i * 1.7) * 7 + 9;
      chars.push(
        <Sprite key={`crowd${i}`} name={i % 2 ? 'sila_hello' : 'sila_idle'} x={x} bottom={300}
          h={h * pop} z={5} flip={flip} rotate={bow} opacity={0.92}
          filter="brightness(0.42) saturate(0.55) hue-rotate(24deg)" />
      );
      chars.push(<Contact key={`cc${i}`} x={x} bottom={292} w={h * 0.5} opacity={0.3} />);
    });
    chars.push(
      <Sprite key="sila" name={f > 812 ? idleBlink : 'sila_rich'} x={540}
        bottom={300 + bounce} h={680 * pop} z={7} rotate={Math.sin(f / 9) * 1.6} />
    );
  } else if (f < BEATS.pagi) {
    // ---- jendela malam: bayangan mengetuk dari luar ----
    const knockPhase = f > 878 && f < 1012 && Math.floor((f - 878) / 9) % 2 === 0;
    const grow = seg(f, 950, 1144);
    const shadowH = lerp(600, 735, grow);
    const shadowX = lerp(300, 345, grow) + (knockPhase ? Math.sin(f * 2.2) * 5 : 0);
    chars.push(
      <Sprite key="shadow" name={f > 1012 ? 'shadow_reach' : knockPhase ? 'shadow_knock' : 'shadow_idle'}
        x={shadowX} bottom={lerp(760, 700, grow)} h={shadowH} z={5}
        opacity={0.97} rotate={Math.sin(f / 20) * 1.8} />
    );
    // kilau kaca saat ketukan
    if (knockPhase) {
      chars.push(
        <div key="knockGlow" style={{
          position: 'absolute', left: 470, top: 560, width: 230, height: 230, borderRadius: '50%',
          zIndex: 6, opacity: 0.55,
          background: 'radial-gradient(circle, rgba(210,230,255,0.8) 0%, transparent 68%)',
        }} />
      );
    }
    const scared = f > 878 && f < 1060;
    chars.push(<Contact key="cs" x={810} bottom={330} w={300} opacity={0.45} />);
    chars.push(
      <Sprite key="sila" name={scared ? 'sila_scared' : 'sila_sad'} x={810}
        bottom={338} h={575} z={7} flip
        rotate={scared ? Math.sin(f * 1.5) * 1.7 : Math.sin(f / 24) * 1.2} />
    );
  } else {
    // ---- pagi: bayangan mengambil alih identitas sila ----
    const p = seg(f, BEATS.pagi, 1362);
    const colorize = seg(f, 1215, 1345);
    const fadeSila = seg(f, 1240, 1385);
    const frozen = f >= 1362;
    const walkName = frozen ? 'sila_hello' : walk();
    const shadowName = frozen ? 'shadow_reach' : shadowWalk;
    const heroX = lerp(330, 585, p);
    const heroBottom = 300 + (frozen ? 0 : Math.abs(Math.sin(f / 4 * Math.PI / 2)) * 6);
    // sila asli memudar jadi siluet di kiri
    chars.push(<Contact key="cs0" x={272} bottom={292} w={300} opacity={0.3 * (1 - fadeSila)} />);
    chars.push(
      <Sprite key="silaAsli" name="sila_sad" x={272} bottom={300 - fadeSila * 26}
        h={610} z={5} opacity={1 - fadeSila * 0.96}
        filter={`brightness(${lerp(1, 0.06, fadeSila)}) saturate(${lerp(1, 0, fadeSila)})`} />
    );
    // bayangan berjalan, perlahan berwarna menjadi sila
    chars.push(<Contact key="cs" x={heroX} bottom={292} w={335} opacity={0.38} />);
    chars.push(
      <Sprite key="shadowHero" name={shadowName} x={heroX} bottom={heroBottom} h={650} z={6}
        opacity={1 - colorize} />
    );
    chars.push(
      <Sprite key="silaHero" name={walkName} x={heroX} bottom={heroBottom} h={650} z={7}
        opacity={colorize} />
    );
    // orang-orang menyapa di tepi
    [[118, 385, false], [940, 450, true]].forEach(([x, h, flip], i) => {
      chars.push(
        <Sprite key={`sap${i}`} name="sila_hello" x={x as number} bottom={300} h={h as number}
          z={5} flip={flip as boolean} opacity={seg(f, 1160, 1210) * 0.95}
          rotate={Math.sin(f / 12 + i * 2) * 3}
          filter="brightness(0.55) saturate(0.7) hue-rotate(18deg)" />
      );
    });
  }

  // kata kinetik raksasa per beat
  const kinetic = (text: string, a: number, b: number, color: string, top = 300, size = 118) => {
    if (f < a || f > b) return null;
    const p = back(ramp(f, a, a + 14));
    const out = 1 - seg(f, b - 12, b);
    return (
      <div key={text} style={{
        position: 'absolute', top, left: 0, right: 0, textAlign: 'center', zIndex: 20,
        opacity: out, transform: `scale(${0.7 + p * 0.3}) rotate(-2deg)`,
        fontSize: size, fontWeight: 900, letterSpacing: 2, color,
        textShadow: `0 0 34px ${color}, 0 8px 0 rgba(8,6,18,0.85)`,
      }}>{text}</div>
    );
  };

  const dip = [BEATS.toko, BEATS.kaya, BEATS.jendela, BEATS.pagi]
    .reduce((acc, b) => Math.max(acc, 1 - Math.abs(f - b) / 7), 0);
  const grade = f < BEATS.toko ? 'rgba(60,40,140,0.20)' : f < BEATS.kaya ? 'rgba(120,50,140,0.18)'
    : f < BEATS.jendela ? 'rgba(255,170,60,0.14)' : f < BEATS.pagi ? 'rgba(30,40,110,0.22)'
    : 'rgba(255,210,130,0.12)';
  const titleIn = back(ramp(f, 6, 30));

  return (
    <AbsoluteFill style={{backgroundColor: '#0d1026', fontFamily: 'system-ui, sans-serif'}}>
      <canvas ref={canvasRef} width={1080} height={1920} style={{width: 1080, height: 1920}} />
      {chars}
      {/* color grading + vignette */}
      <AbsoluteFill style={{background: grade, mixBlendMode: 'overlay', pointerEvents: 'none', zIndex: 15}} />
      <AbsoluteFill style={{
        background: 'radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(6,4,16,0.5) 100%)',
        pointerEvents: 'none', zIndex: 16,
      }} />
      {kinetic('BAYANGANMU.', 596, 688, '#ff8fb0', 270, 112)}
      {kinetic('KAYA!', 722, 798, '#ffd94f', 250, 150)}
      {kinetic('TOK… TOK…', 884, 962, '#cfe4ff', 210, 84)}
      {kinetic('BUKAN DIA.', 1046, 1136, '#ff5fa2', 250, 122)}
      {/* judul hook */}
      <div style={{
        position: 'absolute', top: 76, left: 0, right: 0, textAlign: 'center', zIndex: 21,
        opacity: f < 150 ? titleIn : Math.max(0, 1 - (f - 150) / 18),
        transform: `translateY(${(1 - titleIn) * -30}px) scale(${0.92 + titleIn * 0.08})`,
      }}>
        <span style={{
          display: 'inline-block', background: 'rgba(13,10,28,0.92)', color: '#f6efce',
          fontSize: 47, fontWeight: 900, lineHeight: 1.18, padding: '20px 36px',
          borderRadius: 28, border: '5px solid #ffc94f', boxShadow: '0 10px 0 rgba(0,0,0,0.4)',
        }}>
          Manusia yang Menjual<br /><span style={{color: '#ffc94f'}}>Bayangannya</span> Sendiri
        </span>
      </div>
      {/* caption kata-per-kata */}
      {phrase ? (
        <div style={{position: 'absolute', bottom: 122, left: 34, right: 34, textAlign: 'center', zIndex: 22}}>
          <span style={{
            display: 'inline-block', background: 'rgba(10,8,24,0.84)', borderRadius: 24,
            padding: '15px 28px', fontSize: 46, fontWeight: 800, lineHeight: 1.28,
          }}>
            {phrase.words.map((w, i) => {
              const active = t >= w.s && t < w.e + 0.06;
              const spoken = t >= w.s;
              return (
                <span key={i} style={{
                  color: active ? '#ffd94f' : GOLD.has(w.w) && spoken ? '#ffe9a8' : '#ffffff',
                  opacity: spoken ? 1 : 0.45, display: 'inline-block',
                  transform: active ? 'scale(1.07)' : 'scale(1)',
                  marginRight: i < phrase.words.length - 1 ? 24 : 0,
                }}>{w.w}</span>
              );
            })}
          </span>
        </div>
      ) : null}
      {/* film grain deterministik + dip transisi */}
      <AbsoluteFill style={{
        backgroundImage: NOISE, opacity: 0.07, pointerEvents: 'none', zIndex: 24,
        transform: `translate(${(f * 37) % 90 - 45}px, ${(f * 53) % 90 - 45}px) scale(1.15)`,
      }} />
      <AbsoluteFill style={{background: '#05040e', opacity: clamp(dip) * 0.88, pointerEvents: 'none', zIndex: 25}} />
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
