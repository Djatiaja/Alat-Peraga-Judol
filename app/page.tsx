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
  const [s2, setS2] = useState({ reels: ['🍒','🍋','🍊'] as string[], spinning: false, saldo: 100000, depo: 0, putaran: 0, menang: 0, auto: false, wr: 70, msg: '', won: false });
  const [s3, setS3] = useState({ reels: ['🍒','🍋','🍊'] as string[], spinning: false, saldo: 100000, depo: 0, putaran: 0, menang: 0, auto: false, wr: 40, msg: '', won: false });
  const [s5Depo, setS5Depo] = useState(0);
  const [s5Win, setS5Win] = useState(0);
  const [s5Steps, setS5Steps] = useState<{d:number;w:number}[]>([]);
  const [s5C, setS5C] = useState(0);
  const [n2, setN2] = useState(0);
  const [n3, setN3] = useState(0);
  const [n4, setN4] = useState(0);
  const [n5, setN5] = useState(0);
  const [rollCount, setRollCount] = useState(1);
  const ar2 = useRef<ReturnType<typeof setInterval>|null>(null);
  const ar3 = useRef<ReturnType<typeof setInterval>|null>(null);

  useEffect(() => {
    const c = loadConfig();
    setCfg(c);
    setCountdown(c.promo.countdownSeconds);
    setS2(p => ({ ...p, wr: c.slot.wrScene2 }));
    setS3(p => ({ ...p, wr: c.slot.wrScene3 }));
    setScene(1);
  }, []);

  useEffect(() => {
    if (scene !== 1 || countdown <= 0) return;
    const t = setInterval(() => setCountdown(p => p > 0 ? p - 1 : 0), 1000);
    return () => clearInterval(t);
  }, [scene, countdown]);

  useEffect(() => () => {
    if (ar2.current) clearInterval(ar2.current);
    if (ar3.current) clearInterval(ar3.current);
  }, []);

  function fmtTime(s: number) {
    return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  }

  // ---- SLOT LOGIC ----
  type SlotSt = typeof s2;
  type SlotSet = React.Dispatch<React.SetStateAction<SlotSt>>;

  const ROLLS_PER_SPIN = 10;

  function doSpin(st: SlotSt, set: SlotSet, n: number = 1) {
    if (!cfg || st.spinning || st.saldo < cfg.slot.spinCost * n) return;
    set({ ...st, spinning: true, msg: '', won: false });

    // Run N rolls, animate only last few
    const results: { prize: number; reels: string[]; wrUsed: number }[] = [];
    let curWR = st.wr;
    for (let i = 0; i < n; i++) {
      const wrUsed = curWR;
      const win = Math.random() * 100 < curWR;
      let reels: string[];
      let prize = 0;
      if (win) {
        const sym = rs();
        reels = [sym, sym, sym];
        prize = sym === '💎'
          ? cfg.slot.spinCost * cfg.slot.jackpotMultiplier
          : cfg.slot.spinCost * cfg.slot.winMultiplier;
      } else {
        do { reels = [rs(), rs(), rs()]; } while (reels[0]===reels[1] && reels[1]===reels[2]);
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
        set(p => ({ ...p, reels: toShow[i].reels }));
      }
      if (idx >= toShow.length) {
        clearInterval(iv);
        const totalPrize = results.reduce((s, r) => s + r.prize, 0);
        const totalCost = cfg!.slot.spinCost * n;
        const wins = results.filter(r => r.prize > 0);
        const winCount = wins.length;
        const lastReels = results[results.length - 1].reels;
        const lastWon = results[results.length - 1].prize > 0;
        // Build win breakdown: group by symbol
        const winGroups: Record<string, { count: number; prize: number }> = {};
        wins.forEach(w => {
          const sym = w.reels[0];
          if (!winGroups[sym]) winGroups[sym] = { count: 0, prize: 0 };
          winGroups[sym].count++;
          winGroups[sym].prize += w.prize;
        });
        const breakdown = Object.entries(winGroups).map(([sym, g]) => `${sym} ${g.count}x (Rp ${g.prize.toLocaleString('id-ID')})`).join(' + ');
        set(p => ({
          ...p, reels: lastReels, spinning: false,
          saldo: p.saldo - totalCost + totalPrize,
          putaran: p.putaran + n,
          menang: p.menang + winCount,
          wr: curWR,
          msg: winCount > 0
            ? `🎉 ${winCount}x MENANG dari ${n} spin! ${breakdown} | Total: Rp ${totalPrize.toLocaleString('id-ID')}`
            : `💀 ${n} spin, ${winCount} menang. WR: ${st.wr.toFixed(1)}%`,
          won: lastWon,
        }));
      }
    }, 100);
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
      }, 1500); // longer interval to allow 10-roll batch to complete
    }
  }

  function topUp(amt: number, set: SlotSet) {
    const turnover = 20; // syarat turnover WD (sesuai marquee promo)
    set(p => ({
      ...p,
      saldo: p.saldo + amt,
      depo: p.depo + amt,
      msg: `⚠️ +Rp ${amt.toLocaleString('id-ID')} masuk saldo! Tapi uang ini TIDAK BISA ditarik — syarat WD: turnover ${turnover}x = harus main Rp ${(amt * turnover).toLocaleString('id-ID')} dulu.`,
      won: false,
    }));
  }

  function goNext() {
    if (scene===2 && ar2.current) { clearInterval(ar2.current); ar2.current=null; setS2(p=>({...p,auto:false})); }
    if (scene===3 && ar3.current) { clearInterval(ar3.current); ar3.current=null; setS3(p=>({...p,auto:false})); }
    setScene(p => Math.min(p+1,6));
  }

  function spiralSpin() {
    if (!cfg) return;
    const wr = Math.max(cfg.slot.wrFloor, cfg.slot.wrScene3 - s5C * cfg.slot.wrDecay);
    const win = Math.random() * 100 < wr;
    const prize = win ? cfg.slot.spinCost * cfg.slot.winMultiplier : 0;
    setS5Depo(p => p + cfg!.slot.spinCost);
    setS5Win(p => p - cfg!.slot.spinCost + prize);
    setS5Steps(p => [...p, { d: cfg!.slot.spinCost, w: prize }]);
    setS5C(p => p + 1);
  }
  function spiralDepo(amt: number) {
    setS5Depo(p => p + amt);
    setS5Win(p => p + amt);
  }

  if (!cfg) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;

  const totalDepo = s2.depo + s3.depo + s5Depo;
  const sisa = s2.saldo + s3.saldo + s5Win;
  const totalLoss = totalDepo - sisa;

  // ---- Sub-components ----
  function Narration({ texts, step, onAdv }: { texts: string[]; step: number; onAdv: () => void }) {
    return (
      <div onClick={onAdv} className="bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 mb-4 text-center max-w-lg mx-auto cursor-pointer hover:border-accent/40 transition">
        <p className="text-sm md:text-base text-gray-300 italic">🎙️ {texts[Math.min(step, texts.length-1)]}</p>
        <p className="text-xs text-gray-600 mt-1">klik untuk lanjut</p>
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
    return (
      <div className="flex flex-col items-center gap-4 w-full">
        <div className="flex gap-2 justify-center">
          {st.reels.map((s, i) => (
            <div key={i} className={`slot-reel ${st.spinning?'spinning':''} ${!st.spinning && st.reels[0]===st.reels[1] && st.reels[1]===st.reels[2] && st.putaran>0 ? 'won' : ''}`}>{s}</div>
          ))}
        </div>
        {st.msg && <p className={`text-lg font-bold ${st.won ? 'text-gold' : 'text-gray-400'}`}>{st.msg}</p>}
        <div className="flex flex-wrap gap-2 justify-center text-sm">
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💰 Saldo: <b className="text-gold">Rp {st.saldo.toLocaleString('id-ID')}</b></span>
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">🎰 Putaran: <b>{st.putaran}</b></span>
          <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">🏆 Menang: <b className="text-green-400">{st.menang}x</b></span>
          {showWR && <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">📊 Win Rate: <b className="text-accent">{st.wr.toFixed(1)}%</b></span>}
        </div>
        <div className="flex flex-wrap gap-2 justify-center items-center">
          <select value={rollCount} onChange={e => onRollCountChange(Number(e.target.value))} disabled={st.spinning||st.auto}
            className="bg-[#1a1a2e] border border-[#2a2a3e] text-gray-300 font-bold py-2 px-3 rounded-full text-sm appearance-none cursor-pointer disabled:opacity-40">
            <option value={1}>1x</option>
            <option value={10}>10x</option>
          </select>
          <button onClick={onSpin} disabled={st.spinning||st.saldo<cost} className="bg-accent hover:bg-[#e0264c] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-full transition">
            {st.saldo<cost ? '💸 Saldo Habis!' : `🎰 ${rollCount}x SPIN (Rp ${cost.toLocaleString('id-ID')})`}
          </button>
          <button onClick={onAuto} className={`font-bold py-2 px-4 rounded-full transition ${st.auto ? 'bg-purple text-white' : 'bg-[#1a1a2e] text-gray-300 hover:bg-[#2a2a3e]'}`}>
            {st.auto ? '⏸️ Stop' : '▶️ Auto'}
          </button>
          <button onClick={() => topUp(50000,set)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +50rb</button>
          <button onClick={() => topUp(100000,set)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +100rb</button>
        </div>
      </div>
    );
  }

  function goScene(i: number) {
    if (i <= scene) {
      if (scene===2 && ar2.current) { clearInterval(ar2.current); ar2.current=null; setS2(p=>({...p,auto:false})); }
      if (scene===3 && ar3.current) { clearInterval(ar3.current); ar3.current=null; setS3(p=>({...p,auto:false})); }
      setScene(i);
    }
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Particles */}
      <div className="particles">
        {Array.from({length:30},(_,i)=>(
          <div key={i} className="particle" style={{left:`${(i*3.33)%100}%`,animationDelay:`${i*0.5}s`,animationDuration:`${15+(i%10)}s`,width:`${2+(i%3)}px`,height:`${2+(i%3)}px`}} />
        ))}
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-[#1a1a2e]">
        <h1 className="text-lg font-bold"><span className="text-accent">PERAGA</span> <span className="text-gray-400">JUDOL</span></h1>
        <div className="flex gap-2 text-sm">
          {[1,2,3,4,5,6].map(i=>(
            <button key={i} onClick={()=>goScene(i)} className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${scene===i?'bg-accent text-white':i<=scene?'bg-[#1a1a2e] text-gray-300 hover:bg-[#2a2a3e]':'bg-[#0f0f1a] text-gray-600 cursor-not-allowed'}`}>{i}</button>
          ))}
        </div>
      </nav>

      <main className="relative z-10 max-w-3xl mx-auto px-4 py-6">
        <div className="scene-enter" key={scene}>

          {/* ====== SCENE 1: PROMO ====== */}
          {scene===1 && (
            <div className="flex flex-col items-center gap-6 py-8">
              <div className="text-7xl animate-bounce">🎰</div>
              <h2 className="text-3xl md:text-5xl font-black text-center gradient-text">{cfg.promo.title}</h2>
              <div className="bg-accent/20 border-2 border-accent rounded-2xl p-6 text-center w-full pulse-glow">
                <p className="text-5xl md:text-7xl font-black text-accent">{cfg.promo.bonus}</p>
                <p className="text-gray-300 mt-2 text-sm md:text-base">{cfg.promo.description}</p>
              </div>
              <div className="text-center">
                <p className="text-gray-400 text-sm mb-1">Promo berakhir dalam:</p>
                <div className={`text-4xl font-mono font-black ${countdown<60?'text-accent countdown-pulse':'text-gold'}`}>{fmtTime(countdown)}</div>
              </div>
              <div className="w-full space-y-2">
                {cfg.ads.map((ad,i)=>(
                  <div key={i} className="bg-[#0f0f1a] border border-[#1a1a2e] rounded-lg px-4 py-2 text-sm text-gray-300">{ad}</div>
                ))}
              </div>
              <button onClick={goNext} className="bg-accent hover:bg-[#e0264c] text-white font-black text-xl py-4 px-10 rounded-full pulse-glow transition transform hover:scale-105">🎁 KLAIM BONUS SEKARANG!</button>
              <div className="marquee-container w-full bg-[#0a0a12] rounded-lg py-2 mt-4">
                <div className="marquee-content text-xs text-gray-600">⚠️ Syarat & Ketentuan berlaku. Bonus memiliki turnover 20x. Maksimal bonus Rp 1.000.000. Ini adalah DEMO EDUKASI — bukan situs judi sungguhan. ⚠️</div>
              </div>
            </div>
          )}

          {/* ====== SCENE 2: JEBAKAN ====== */}
          {scene===2 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-accent">🪤 JEBAKAN</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Setelah menerima bonus, Anda mulai bermain. Rasakan betapa MUDAHNYA menang di awal...</p>
              <Narration texts={cfg.narration.scene2} step={n2} onAdv={()=>setN2(p=>Math.min(p+1,cfg.narration.scene2.length-1))} />
              <SlotUI st={s2} set={setS2} ref={ar2} showWR={false} rollCount={rollCount} onRollCountChange={setRollCount}
                onSpin={()=>{doSpin(s2,setS2,rollCount);setN2(p=>Math.min(p+1,cfg.narration.scene2.length-1));}}
                onAuto={()=>toggleAuto(s2,setS2,ar2,rollCount)} />
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lanjut →</button>
            </div>
          )}

          {/* ====== SCENE 3: ILUSI ====== */}
          {scene===3 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-purple">🌀 ILUSI</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Anda mulai kalah lebih sering. Tapi &quot;pasti giliran menang berikutnya&quot;...</p>
              <Narration texts={cfg.narration.scene3} step={n3} onAdv={()=>setN3(p=>Math.min(p+1,cfg.narration.scene3.length-1))} />
              <SlotUI st={s3} set={setS3} ref={ar3} showWR={true} rollCount={rollCount} onRollCountChange={setRollCount}
                onSpin={()=>{doSpin(s3,setS3,rollCount);setN3(p=>Math.min(p+1,cfg.narration.scene3.length-1));}}
                onAuto={()=>toggleAuto(s3,setS3,ar3,rollCount)} />
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lanjut →</button>
            </div>
          )}

          {/* ====== SCENE 4: TERBONGKAR ====== */}
          {scene===4 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-accent">🔍 TERBONGKAR</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Ini yang sebenarnya terjadi di balik layar...</p>
              <Narration texts={cfg.narration.scene4} step={n4} onAdv={()=>setN4(p=>Math.min(p+1,cfg.narration.scene4.length-1))} />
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
                  <p className="text-gray-500 text-xs mt-2">Anda menang terus,<br/>tertarik untuk lanjut</p>
                </div>
                <div className="bg-red-900/30 border border-red-700 rounded-xl p-4 text-center">
                  <p className="text-accent text-3xl font-black">{cfg.slot.wrFloor}%</p>
                  <p className="text-red-300 text-sm mt-1">Win Rate Sekarang</p>
                  <p className="text-gray-500 text-xs mt-2">Anda hampir<br/>selalu kalah</p>
                </div>
              </div>
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lanjut →</button>
            </div>
          )}

          {/* ====== SCENE 5: SPIRAL ====== */}
          {scene===5 && (
            <div className="flex flex-col items-center gap-4 py-4">
              <h2 className="text-2xl md:text-3xl font-black text-accent">🌀 SPIRAL DEPOSIT</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Anda terjebak dalam siklus deposit. Terus top-up berharap balik modal...</p>
              <Narration texts={cfg.narration.scene5} step={n5} onAdv={()=>setN5(p=>Math.min(p+1,cfg.narration.scene5.length-1))} />
              {/* Spiral bars */}
              <div className="flex items-end gap-1 h-48 w-full max-w-lg justify-center">
                {s5Steps.length === 0 ? (
                  <p className="text-gray-600 text-sm">Tekan SPIN untuk mulai...</p>
                ) : s5Steps.slice(-20).map((s, i) => {
                  const h = Math.max(10, Math.abs(s.w - s.d) / 1000);
                  const won = s.w > 0;
                  return (
                    <div key={i} className="spiral-bar w-4 md:w-6 rounded-t" style={{ height: `${Math.min(h, 180)}px`, background: won ? '#22c55e' : '#ff2d55' }} />
                  );
                })}
              </div>
              {/* Stats */}
              <div className="flex flex-wrap gap-3 justify-center text-sm">
                <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💸 Total Deposit: <b className="text-accent">Rp {s5Depo.toLocaleString('id-ID')}</b></span>
                <span className="bg-[#1a1a2e] rounded-lg px-3 py-2">💰 Sisa Saldo: <b className={s5Win>0?'text-green-400':'text-accent'}>Rp {s5Win.toLocaleString('id-ID')}</b></span>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <button onClick={spiralSpin} className="bg-accent hover:bg-[#e0264c] text-white font-bold py-2 px-6 rounded-full transition">🎰 SPIN (Rp {(cfg.slot.spinCost/1000).toFixed(0)}rb)</button>
                <button onClick={()=>spiralDepo(50000)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +50rb</button>
                <button onClick={()=>spiralDepo(100000)} className="bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-4 rounded-full transition">💳 +100rb</button>
              </div>
              <button onClick={goNext} className="mt-4 bg-[#1a1a2e] hover:bg-[#2a2a3e] text-gray-300 font-bold py-2 px-8 rounded-full transition">Lihat Realita →</button>
            </div>
          )}

          {/* ====== SCENE 6: REALITA ====== */}
          {scene===6 && (
            <div className="flex flex-col items-center gap-6 py-8">
              <h2 className="text-3xl md:text-4xl font-black text-accent text-center">💔 REALITA</h2>
              <p className="text-gray-400 text-sm text-center max-w-md">Ini bukan tentang menang atau kalah. Ini tentang seluruh hidup Anda yang hancur.</p>

              {/* Dashboard */}
              <div className="bg-[#0f0f1a] border border-[#2a2a3e] rounded-2xl p-6 w-full max-w-lg">
                <h3 className="text-lg font-bold text-center mb-4 text-gray-300">📊 Dashboard Kerugian</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-gray-400">Total Deposit:</span><b className="text-accent">Rp {totalDepo.toLocaleString('id-ID')}</b></div>
                  <div className="flex justify-between"><span className="text-gray-400">Uang Tersisa:</span><b className={sisa>0?'text-green-400':'text-accent'}>Rp {sisa.toLocaleString('id-ID')}</b></div>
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
              <button onClick={()=>window.location.reload()} className="bg-purple hover:bg-[#5a52e0] text-white font-bold py-3 px-8 rounded-full transition text-lg">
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
