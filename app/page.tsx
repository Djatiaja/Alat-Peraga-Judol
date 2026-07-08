'use client';

import { useState, useEffect, useRef } from 'react';
import { loadConfig, type PeragaConfig } from '@/lib/config';

const SYMBOLS = ['🍒', '🍋', '🍊', '💎', '7️⃣', '⭐', '🔔'];
function rs() { return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]; }

// ============================================================
// MAIN
// ============================================================
export default function Home() {
  const [scene, setScene] = useState(0);
  const [cfg, setCfg] = useState<PeragaConfig | null>(null);
  const [countdown, setCountdown] = useState(300);
  // Merged scene 2 (jebakan + ilusi)
  const [slot, setSlot] = useState({ reels: ['🍒','🍋','🍊'] as string[], spinning: false, saldo: 100000, depo: 0, putaran: 0, menang: 0, auto: false, wr: 70, msg: '', won: false });
  // Scene 4 (spiral)
  const [s4Depo, setS4Depo] = useState(0);
  const [s4Win, setS4Win] = useState(0);
  const [s4Steps, setS4Steps] = useState<{d:number;w:number}[]>([]);
  const [s4C, setS4C] = useState(0);
  // Narration steps
  const [n2, setN2] = useState(0);
  const [n3, setN3] = useState(0);
  const [n4, setN4] = useState(0);
  const [rollCount, setRollCount] = useState(1);
  // Player indicators
  const [trust, setTrust] = useState(75);
  const [addiction, setAddiction] = useState(20);
  const [showIndicators, setShowIndicators] = useState(false);
  // Refs
  const ar2 = useRef<ReturnType<typeof setInterval>|null>(null);
  const spinPhase = useRef(0);

  useEffect(() => {
    const c = loadConfig();
    setCfg(c);
    setCountdown(c.promo.countdownSeconds);
    setSlot(p => ({ ...p, wr: c.slot.wrScene2 }));
    setScene(1);
  }, []);

  useEffect(() => {
    if (scene !== 1 || countdown <= 0) return;
    const t = setInterval(() => setCountdown(p => p > 0 ? p - 1 : 0), 1000);
    return () => clearInterval(t);
  }, [scene, countdown]);

  useEffect(() => () => {
    if (ar2.current) clearInterval(ar2.current);
  }, []);

  function fmtTime(s: number) {
    return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }

  // ---- SLOT LOGIC ----
  type SlotSt = typeof slot;
  type SlotSet = React.Dispatch<React.SetStateAction<SlotSt>>;

  function doSpin(st: SlotSt, set: SlotSet, n: number = 1) {
    if (!cfg || st.spinning || st.saldo < cfg.slot.spinCost * n) return;
    set({ ...st, spinning: true, msg: '', won: false });

    // Run N rolls
    const results: { prize: number; reels: string[]; wrUsed: number }[] = [];
    let curWR = st.wr;
    for (let i = 0; i < n; i++) {
      const balanceRatio = st.saldo / 100000;
      const boost = balanceRatio < 0.2 ? cfg.slot.wrBoost * (1 - balanceRatio / 0.2) : 0;
      const effectiveWR = Math.min(95, curWR + boost);
      const wrUsed = effectiveWR;
      const win = Math.random() * 100 < effectiveWR;
      let reels: string[];
      let prize = 0;
      if (win) {
        const sym = rs();
        reels = [sym, sym, sym];
        prize = sym === '💎'
          ? cfg.slot.spinCost * cfg.slot.jackpotMultiplier
          : cfg.slot.spinCost * cfg.slot.winMultiplier;
      } else {
        const nearSym = rs();
        let diffSym: string;
        do { diffSym = rs(); } while (diffSym === nearSym);
        reels = [nearSym, nearSym, diffSym];
      }
      results.push({ prize, reels, wrUsed });
      curWR = Math.max(cfg.slot.wrFloor, curWR - cfg.slot.wrDecay);
    }

    // Animate last results (max 5)
    const toShow = results.slice(-Math.min(n, 5));
    let idx = 0;
    const iv = setInterval(() => {
      const i = idx;
      idx++;
      if (i < toShow.length) {
        // Sequential reel reveal animation
        const targetReels = toShow[i].reels;
        set(p => ({ ...p, reels: ['❓','❓','❓'], reelRevealed: [false,false,false] }));
        setTimeout(() => {
          set(p => ({ ...p, reels: [targetReels[0], '❓', '❓'], reelRevealed: [true,false,false] }));
        }, 500);
        setTimeout(() => {
          set(p => ({ ...p, reels: [targetReels[0], targetReels[1], '❓'], reelRevealed: [true,true,false] }));
        }, 1000);
        setTimeout(() => {
          set(p => ({ ...p, reels: targetReels, reelRevealed: [true,true,true] }));
        }, 1500);
      }
      if (idx >= toShow.length) {
        clearInterval(iv);
        setTimeout(() => {
          const totalPrize = results.reduce((s, r) => s + r.prize, 0);
          const totalCost = cfg!.slot.spinCost * n;
          const wins = results.filter(r => r.prize > 0);
          const winCount = wins.length;
          const lastReels = results[results.length - 1].reels;
          const lastWon = results[results.length - 1].prize > 0;
          const winGroups: Record<string, { count: number; prize: number }> = {};
          wins.forEach(w => {
            const sym = w.reels[0];
            if (!winGroups[sym]) winGroups[sym] = { count: 0, prize: 0 };
            winGroups[sym].count++;
            winGroups[sym].prize += w.prize;
          });
          const breakdown = Object.entries(winGroups).map(([sym, g]) => `${sym} ${g.count}x (Rp ${g.prize.toLocaleString('id-ID')})`).join(' + ');
          spinPhase.current += n;
          set(p => {
            const newSaldo = p.saldo - totalCost + totalPrize;
            const newWR = Math.max(cfg!.slot.wrFloor, p.wr - cfg!.slot.wrDecay * n);
            // Update indicators
            if (winCount > 0) {
              setTrust(prev => Math.min(100, prev + winCount * 5));
              setAddiction(prev => Math.min(100, prev + 2));
            } else {
              setTrust(prev => Math.max(0, prev - n * 3));
              setAddiction(prev => Math.min(100, prev + n * 5));
            }
            if (newSaldo < 30000 && newSaldo > 0) {
              setAddiction(prev => Math.min(100, prev + 5));
            }
            return {
              ...p, reels: lastReels, spinning: false,
              saldo: newSaldo,
              putaran: p.putaran + n,
              menang: p.menang + winCount,
              wr: newWR,
              reelRevealed: [true,true,true],
              msg: winCount > 0
                ? `🎉 ${winCount}x MENANG dari ${n} spin! ${breakdown} | Total: Rp ${totalPrize.toLocaleString('id-ID')}`
                : `💀 ${n} spin, ${winCount} menang.`,
              won: lastWon,
            };
          });
        }, 1800);
      }
    }, 2500);
  }

  function toggleAuto(st: SlotSt, set: SlotSet, ref: React.MutableRefObject<ReturnType<typeof setInterval>|null>, n: number) {
    if (st.auto) {
      if (ref.current) clearInterval(ref.current);
      ref.current = null;
      set(p => ({ ...p, auto: false }));
    } else {
      const cost = (cfg?.slot.spinCost ?? 10000) * n;
      set(p => ({ ...p, auto: true }));
      ref.current = setInterval(() => {
        set(p => {
          if (p.saldo < cost) { if (ref.current) clearInterval(ref.current); ref.current = null; return { ...p, auto: false }; }
          if (!p.spinning) doSpin(p, set, n);
          return p;
        });
      }, 4000);
    }
  }

  function topUp(amt: number, set: SlotSet) {
    const turnover = 20;
    set(p => ({
      ...p,
      saldo: p.saldo + amt,
      depo: p.depo + amt,
      msg: `⚠️ +Rp ${amt.toLocaleString('id-ID')} masuk saldo! Tapi uang ini TIDAK BISA ditarik — syarat WD: turnover ${turnover}x = harus main Rp ${(amt * turnover).toLocaleString('id-ID')} dulu.`,
      won: false,
    }));
    setAddiction(prev => Math.min(100, prev + 8));
  }

  function goNext() {
    if (scene === 2 && ar2.current) { clearInterval(ar2.current); ar2.current = null; setSlot(p => ({ ...p, auto: false })); }
    setScene(p => Math.min(p + 1, 5));
  }

  function spiralSpin() {
    if (!cfg) return;
    const wr = Math.max(cfg.slot.wrFloor, cfg.slot.wrScene3 - s4C * cfg.slot.wrDecay);
    const win = Math.random() * 100 < wr;
    const prize = win ? cfg.slot.spinCost * cfg.slot.winMultiplier : 0;
    setS4Depo(p => p + cfg!.slot.spinCost);
    setS4Win(p => p - cfg!.slot.spinCost + prize);
    setS4Steps(p => [...p, { d: cfg!.slot.spinCost, w: prize }]);
    setS4C(p => p + 1);
    setAddiction(prev => Math.min(100, prev + 3));
  }
  function spiralDepo(amt: number) {
    setS4Depo(p => p + amt);
    setS4Win(p => p + amt);
    setAddiction(prev => Math.min(100, prev + 8));
  }

  if (!cfg) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;

  const totalDepo = slot.depo + s4Depo;
  const sisa = slot.saldo + s4Win;
  const totalLoss = totalDepo - sisa;

  // ---- Sub-components ----
  function Narration({ texts, step, onAdv }: { texts: string[]; step: number; onAdv: () => void }) {
    return (
      <div onClick={onAdv} className="bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 mb-4 text-center max-w-lg mx-auto cursor-pointer hover:border-accent/40 transition">
        <p className="text-sm md:text-base text-gray-300 italic">🎙️ {texts[Math.min(step, texts.length - 1)]}</p>
        <p className="text-xs text-gray-600 mt-1">klik untuk lanjut</p>
      </div>
    );
  }

  function PlayerIndicators() {
    return (
      <div className="indicator-panel">
        <h3 className="text-sm font-bold text-gray-300 mb-3 text-center">🧠 Psikologi Pemain</h3>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Kepercayaan</span>
              <span className={`font-bold ${trust > 50 ? 'text-green-400' : trust > 20 ? 'text-yellow-400' : 'text-red-400'}`}>{trust}%</span>
            </div>
            <div className="indicator-bar"><div className="indicator-fill" style={{ width: `${trust}%`, background: trust > 50 ? '#22c55e' : trust > 20 ? '#eab308' : '#ef4444' }} /></div>
            <p className="text-[10px] text-gray-600 mt-0.5">{trust > 60 ? 'Saya pasti bisa menang!' : trust > 30 ? 'Mungkin masih ada harapan...' : 'Saya sudah tidak percaya...'}</p>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Kecanduan</span>
              <span className={`font-bold ${addiction > 70 ? 'text-red-400' : addiction > 40 ? 'text-yellow-400' : 'text-green-400'}`}>{addiction}%</span>
            </div>
            <div className="indicator-bar"><div className="indicator-fill" style={{ width: `${addiction}%`, background: addiction > 70 ? '#ef4444' : addiction > 40 ? '#eab308' : '#22c55e' }} /></div>
            <p className="text-[10px] text-gray-600 mt-0.5">{addiction > 70 ? 'Saya HARUS main lagi!' : addiction > 40 ? 'Mungkin satu kali lagi...' : 'Masih bisa berhenti.'}</p>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-gray-400">Harapan Balik Modal</span>
              <span className={`font-bold ${addiction > 60 && trust < 40 ? 'text-red-400' : 'text-purple'}`}>
                {Math.min(100, Math.round(addiction * 0.7 + (100 - trust) * 0.3))}%
              </span>
            </div>
            <div className="indicator-bar">
              <div className="indicator-fill" style={{
                width: `${Math.min(100, Math.round(addiction * 0.7 + (100 - trust) * 0.3))}%`,
                background: '#6c63ff'
              }} />
            </div>
            <p className="text-[10px] text-gray-600 mt-0.5">
              {addiction > 60 && trust < 40 ? 'Ini sudah jebakan...' : addiction > 40 ? 'Pasti giliran menang berikutnya!' : 'Masih aman.'}
            </p>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-[#2a2a3e] text-[10px] text-gray-600 text-center">
          Deposit: <span className="text-accent font-bold">Rp {slot.depo.toLocaleString('id-ID')}</span> | Spin: <span className="text-gray-400 font-bold">{slot.putaran}x</span>
        </div>
      </div>
    );
  }

  function SlotUI({ st, set, ref, showWR, onSpin, onAuto, rollCount, onRollCountChange }: {
    st: SlotSt; set: SlotSet;
    ref: React.MutableRefObject<ReturnType<typeof setInterval>|null>;
    showWR: boolean; onSpin: () => void; onAuto: () => void;
    rollCount: number; onRollCountChange: (n: number) => void;
  }) {
    const cost = (cfg?.slot.spinCost ?? 10000) * rollCount;
    const balanceRatio = st.saldo / 100000;
    const boost = balanceRatio < 0.2 ? (cfg?.slot.wrBoost ?? 0) * (1 - balanceRatio / 0.2) : 0;
    const effectiveWR = Math.min(95, st.wr + boost);
    return (
      <div className="flex flex-col items-center gap-4 w-full">
        <div className="flex gap-2 justify-center">
          {st.reels.map((s, i) => (
            <div key={i} className={`slot-reel ${st.spinning ? 'spinning' : ''} ${!st.spinning && (st as any).reelRevealed?.[i] ? 'revealed' : ''} ${!st.spinning && st.reels[0] === st.reels[1] && st.reels[1] === st.reels[2] && st.putaran > 0 ? 'won' : ''}`}>{s}</div>
          ))}
        </div>
        {st.msg && <p className={`text-lg font-bold ${st.won ? 'text-gold' : 'text-gray-400'}`}>{st.msg}</p>}
        <div className="flex flex-wrap gap-2 justify-center text-sm">
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💰 Saldo: <b className="text-gold">Rp {st.saldo.toLocaleString('id-ID')}</b></span>
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">🎰 Putaran: <b>{st.putaran}</b></span>
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">🏆 Menang: <b className="text-green-400">{st.menang}x</b></span>
          {showWR && (
            <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">
              📊 Win Rate: <b className="text-accent">{effectiveWR.toFixed(1)}%</b>
              {boost > 0 && <span className="text-green-400 text-xs ml-1">(+{boost.toFixed(1)}% boost)</span>}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 justify-center items-center">
          <select value={rollCount} onChange={e => onRollCountChange(Number(e.target.value))} disabled={st.spinning || st.auto}
            className="bg-[#1a1a2e] border border-[#2a2a3e] text-gray-300 font-bold py-2 px-3 rounded-full text-sm appearance-none cursor-pointer disabled:opacity-40">
            <option value={1}>1x</option>
            <option value={10}>10x</option>
          </select>
          <button onClick={onSpin} disabled={st.spinning || st.saldo < cost} className="bg-accent hover:bg-[#e0264c] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-full transition">
            {st.saldo < cost ? '💸 Saldo Habis!' : `🎰 ${rollCount}x SPIN (Rp ${cost.toLocaleString('id-ID')})`}
          </button>
          <button onClick={onAuto} className={`font-bold py-2 px-4 rounded-full transition ${st.auto ? 'bg-purple text-white' : 'bg-[#1a1a2e] text-gray-300 hover:bg-[#2a2a3e]'}`}>
            {st.auto ? '⏸️ Stop' : '▶️ Auto'}
          </button>
          <button onClick={() => topUp(50000, set)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +50rb</button>
          <button onClick={() => topUp(100000, set)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +100rb</button>
        </div>
      </div>
    );
  }

  function goScene(i: number) {
    if (i <= scene) {
      if (scene === 2 && ar2.current) { clearInterval(ar2.current); ar2.current = null; setSlot(p => ({ ...p, auto: false })); }
      setScene(i);
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Particles */}
      <div className="particles">
        {Array.from({ length: 30 }, (_, i) => (
          <div key={i} className="particle" style={{ left: `${(i * 3.33) % 100}%`, animationDelay: `${i * 0.5}s`, animationDuration: `${15 + (i % 10)}s`, width: `${2 + (i % 3)}px`, height: `${2 + (i % 3)}px` }} />
        ))}
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-[#1a1a2e]">
        <h1 className="text-lg font-bold"><span className="text-accent">PERAGA</span> <span className="text-gray-400">JUDOL</span></h1>
        <div className="flex gap-2 text-sm">
          {[1, 2, 3, 4, 5].map(i => (
            <button key={i} onClick={() => goScene(i)} className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${scene === i ? 'bg-accent text-white' : i <= scene ? 'bg-[#1a1a2e] text-gray-300 hover:bg-[#2a2a3e]' : 'bg-[#0f0f1a] text-gray-600 cursor-not-allowed'}`}>{i}</button>
          ))}
        </div>
      </nav>

      {/* Indicator toggle button (visible on scene 2 only) */}
      {scene === 2 && (
        <button
          onClick={() => setShowIndicators(p => !p)}
          className="indicator-toggle"
          title="Lihat indikator psikologi pemain"
        >
          🧠
        </button>
      )}

      {/* Indicator panel overlay */}
      {scene === 2 && showIndicators && <PlayerIndicators />}

      <main className="relative z-10 max-w-3xl mx-auto px-4 py-6">
        <div className="scene-enter" key={scene}>

          {/* ====== SCENE 1: PROMO ====== */}
          {scene === 1 && (
            <div className="flex flex-col items-center gap-6 py-8">
              <div className="text-7xl animate-bounce">🎰</div>
              <h2 className="text-3xl md:text-5xl font-black text-center gradient-text">{cfg.promo.title}</h2>
              <div className="bg-accent/20 border-2 border-accent rounded-2xl p-6 text-center w-full pulse-glow">
                <p className="text-5xl md:text-7xl font-black text-accent">{cfg.promo.bonus}</p>
                <p className="text-gray-300 mt-2 text-sm md:text-base">{cfg.promo.description}</p>
              </div>
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-1">Promo berakhir dalam:</p>
                <div className={`text-4xl font-mono font-black ${countdown < 60 ? 'text-accent countdown-pulse' : 'text-gold'}`}>{fmtTime(countdown)}</div>
              </div>
              <div className="w-full space-y-2">
                {cfg.ads.map((ad, i) => (
                  <div key={i} className="bg-[#0f0f1a] border border-[#1a1a2e] rounded-lg px-4 py-2 text-sm text-gray-300">{ad}</div>
                ))}
              </div>
              <button onClick={goNext} className="bg-accent hover:bg-[#e0264c] text-white font-black text-xl py-4 px-10 rounded-full pulse-glow transition transform hover:scale-105">🎁 KLAIM BONUS SEKARANG!</button>
              <div className="marquee-container w-full bg-[#0a0a12] rounded-lg py-2 mt-4">
                <div className="marquee-content text-xs text-gray-600">⚠️ Syarat & Ketentuan berlaku. Bonus memiliki turnover 20x. Maksimal bonus Rp 1.000.000. Ini adalah DEMO EDUKASI — bukan situs judi sungguhan. ⚠️</div>
              </div>
            </div>
          )}

          {/* ====== SCENE 2: JEBAKAN + ILUSI (merged) ====== */}
          {scene === 2 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black">
                <span className="text-accent">🪤 JEBAKAN</span>
                <span className="text-gray-500 mx-2">→</span>
                <span className="text-purple">🌀 ILUSI</span>
              </h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Rasakan betapa MUDAHNYA menang di awal... lalu perlahan terjebak dalam ilusi &quot;pasti menang berikutnya&quot;.</p>
              <Narration texts={cfg.narration.scene2} step={n2} onAdv={() => setN2(p => Math.min(p + 1, cfg.narration.scene2.length - 1))} />
              <SlotUI st={slot} set={setSlot} ref={ar2} showWR={true} rollCount={rollCount} onRollCountChange={setRollCount}
                onSpin={() => { doSpin(slot, setSlot, rollCount); setN2(p => Math.min(p + 1, cfg.narration.scene2.length - 1)); }}
                onAuto={() => toggleAuto(slot, setSlot, ar2, rollCount)} />
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lanjut →</button>
            </div>
          )}

          {/* ====== SCENE 3: TERBONGKAR ====== */}
          {scene === 3 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-accent">🔍 TERBONGKAR</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Ini yang sebenarnya terjadi di balik layar...</p>
              <Narration texts={cfg.narration.scene3} step={n3} onAdv={() => setN3(p => Math.min(p + 1, cfg.narration.scene3.length - 1))} />
              <div className="code-block w-full max-w-lg text-left">
                <div className="text-gray-500 mb-2">// === SISTEM MANIPULASI WIN RATE ===</div>
                <div><span className="code-keyword">let</span> winRate = <span className="code-number">{cfg.slot.wrScene2}</span>; <span className="code-comment">// awal: korban menang terus</span></div>
                <div className="mt-2"><span className="code-keyword">function</span> <span className="code-string">spin</span>() {'{'}</div>
                <div className="ml-4"><span className="code-keyword">if</span> (putaran {'>'} <span className="code-number">3</span>) {'{'}</div>
                <div className="ml-8">winRate -= <span className="code-number">{cfg.slot.wrDecay}</span>; <span className="code-comment">// turunkan peluang</span></div>
                <div className="ml-4">{'}'}</div>
                <div className="ml-4"><span className="code-keyword">const</span> win = <span className="code-string">Math</span>.random() * <span className="code-number">100</span> {'<'} winRate;</div>
                <div className="ml-4"><span className="code-keyword">if</span> (win) <span className="code-string">tampilkan</span>(<span className="code-string">&quot;MENANG!&quot;</span>);</div>
                <div className="ml-4"><span className="code-keyword">else</span> <span className="code-string">tampilkan</span>(<span className="code-string">&quot;KALAH&quot;</span>);</div>
                <div>{'}'}</div>
                <div className="mt-2"><span className="code-comment">// 🚨 Win rate awal: <span className="code-number">{cfg.slot.wrScene2}%</span> → sekarang: <span className="code-number">{cfg.slot.wrFloor}%</span></span></div>
                <div><span className="code-comment">// 🚨 Anda TIDAK PERNAH punya peluang menang!</span></div>
              </div>
              <div className="grid grid-cols-2 gap-4 w-full max-w-lg">
                <div className="bg-green-900/30 border border-green-700 rounded-xl p-4 text-center">
                  <p className="text-green-400 text-3xl font-black">{cfg.slot.wrScene2}%</p>
                  <p className="text-green-300 text-sm mt-1">Win Rate Awal</p>
                  <p className="text-gray-500 text-xs mt-2">Anda menang terus,<br />tertarik untuk lanjut</p>
                </div>
                <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 text-center">
                  <p className="text-accent text-3xl font-black">{cfg.slot.wrFloor}%</p>
                  <p className="text-red-300 text-sm mt-1">Win Rate Sekarang</p>
                  <p className="text-gray-500 text-xs mt-2">Anda hampir<br />selalu kalah</p>
                </div>
              </div>
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lanjut →</button>
            </div>
          )}

          {/* ====== SCENE 4: SPIRAL ====== */}
          {scene === 4 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-accent">🌀 SPIRAL DEPOSIT</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Anda terjebak dalam siklus deposit. Terus top-up berharap balik modal...</p>
              <Narration texts={cfg.narration.scene4} step={n4} onAdv={() => setN4(p => Math.min(p + 1, cfg.narration.scene4.length - 1))} />
              {/* Spiral bars */}
              <div className="flex items-end gap-1 h-48 w-full max-w-lg justify-center">
                {s4Steps.length === 0 ? (
                  <p className="text-gray-600 text-sm">Tekan SPIN untuk mulai...</p>
                ) : s4Steps.slice(-20).map((s, i) => {
                  const h = Math.max(10, Math.abs(s.w - s.d) / 1000);
                  const won = s.w > 0;
                  return (
                    <div key={i} className="spiral-bar w-4 md:w-6 rounded-t" style={{ height: `${Math.min(h, 180)}px`, background: won ? '#22c55e' : '#ff2d55' }} />
                  );
                })}
              </div>
              {/* Stats */}
              <div className="flex flex-wrap gap-3 justify-center text-sm">
                <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💸 Total Deposit: <b className="text-accent">Rp {s4Depo.toLocaleString('id-ID')}</b></span>
                <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💰 Sisa Saldo: <b className={s4Win > 0 ? 'text-green-400' : 'text-accent'}>Rp {s4Win.toLocaleString('id-ID')}</b></span>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <button onClick={spiralSpin} className="bg-accent hover:bg-[#e0264c] text-white font-bold py-2 px-6 rounded-full transition">🎰 SPIN (Rp {(cfg.slot.spinCost / 1000).toFixed(0)}rb)</button>
                <button onClick={() => spiralDepo(50000)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +50rb</button>
                <button onClick={() => spiralDepo(100000)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +100rb</button>
              </div>
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lihat Realita →</button>
            </div>
          )}

          {/* ====== SCENE 5: REALITA ====== */}
          {scene === 5 && (
            <div className="flex flex-col items-center gap-6 py-8">
              <h2 className="text-3xl md:text-4xl font-black text-accent text-center">💔 REALITA</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Ini bukan tentang menang atau kalah. Ini tentang seluruh hidup Anda yang hancur.</p>

              {/* Dashboard */}
              <div className="bg-[#0f0f1a] border border-[#2a2a3e] rounded-2xl p-6 w-full max-w-lg">
                <h3 className="text-lg font-bold text-center mb-4 text-gray-300">📊 Dashboard Kerugian</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-gray-400">Total Deposit:</span><b className="text-accent">Rp {totalDepo.toLocaleString('id-ID')}</b></div>
                  <div className="flex justify-between"><span className="text-gray-400">Uang Tersisa:</span><b className={sisa > 0 ? 'text-green-400' : 'text-accent'}>Rp {sisa.toLocaleString('id-ID')}</b></div>
                  <div className="border-t border-[#2a2a3e] pt-3 flex justify-between"><span className="text-gray-300 font-bold">Total Kerugian:</span><b className="text-accent text-lg">Rp {totalLoss.toLocaleString('id-ID')}</b></div>
                </div>
              </div>

              {/* Loss spiral visualization */}
              <div className="w-full max-w-lg">
                <div className="h-4 bg-[#1a1a2e] rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, Math.max(5, (sisa / Math.max(1, totalDepo)) * 100))}%` }} />
                </div>
                <p className="text-xs text-gray-500 text-center mt-1">Uang tersisa: {totalDepo > 0 ? ((sisa / totalDepo) * 100).toFixed(1) : 0}% dari total deposit</p>
              </div>

              {/* Fakta Hukum */}
              <div className="bg-red-900/20 border border-red-800 rounded-2xl p-5 w-full max-w-lg">
                <h3 className="text-lg font-bold text-accent mb-3">⚖️ Fakta Hukum</h3>
                <ul className="space-y-2 text-sm text-gray-300">
                  {cfg.facts.map((f, i) => (
                    <li key={i} className="flex gap-2"><span className="text-accent">•</span>{f}</li>
                  ))}
                </ul>
              </div>

              {/* Helpline */}
              <div className="bg-[#0f0f1a] border border-purple rounded-2xl p-5 w-full max-w-lg text-center">
                <h3 className="text-lg font-bold text-purple mb-2">{cfg.helpline.title}</h3>
                <p className="text-2xl font-black text-gold">{cfg.helpline.number}</p>
                <p className="text-sm text-gray-400 mt-1">{cfg.helpline.website}</p>
              </div>

              {/* Restart */}
              <button onClick={() => window.location.reload()} className="bg-purple hover:bg-[#5a52e0] text-white font-bold py-3 px-8 rounded-full transition text-lg">
                🔄 Ulangi Demo
              </button>
              <a href="/admin" className="text-sm text-gray-500 hover:text-gray-300 underline transition">⚙️ Admin Panel</a>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
