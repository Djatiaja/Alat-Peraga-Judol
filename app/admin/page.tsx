"use client";

import { useState, useEffect } from "react";
import {
  loadConfig,
  saveConfig,
  resetConfig,
  defaultConfig,
  type PeragaConfig,
} from "@/lib/config";
import Link from "next/link";

type Tab = "promo" | "slot" | "ads" | "narration" | "facts" | "helpline";

export default function AdminPage() {
  const [cfg, setCfg] = useState<PeragaConfig | null>(null);
  const [tab, setTab] = useState<Tab>("promo");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setCfg(loadConfig());
  }, []);

  function handleSave() {
    if (!cfg) return;
    saveConfig(cfg);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleReset() {
    if (!confirm("Reset semua pengaturan ke default?")) return;
    resetConfig();
    setCfg({ ...defaultConfig });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function update<K extends keyof PeragaConfig>(
    key: K,
    value: PeragaConfig[K],
  ) {
    setCfg((prev) => (prev ? { ...prev, [key]: value } : null));
  }

  if (!cfg)
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        Loading...
      </div>
    );

  const tabs: { key: Tab; label: string; icon: string }[] = [
    { key: "promo", label: "Promo", icon: "🎉" },
    { key: "slot", label: "Slot", icon: "🎰" },
    { key: "ads", label: "Iklan", icon: "📢" },
    { key: "narration", label: "Narasi", icon: "🎙️" },
    { key: "facts", label: "Fakta", icon: "⚖️" },
    { key: "helpline", label: "Bantuan", icon: "🆘" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-[#1a1a2e] px-4 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">
              <span className="text-accent">⚙️ ADMIN</span>{" "}
              <span className="text-gray-400">Panel</span>
            </h1>
            <p className="text-xs text-gray-500">
              Kelola konten demo peraga judol
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleReset}
              className="text-sm text-gray-500 hover:text-gray-300 border border-[#2a2a3e] rounded-lg px-3 py-1.5 transition"
            >
              🔄 Reset
            </button>
            <Link
              href={"/"}
              className="text-sm text-gray-500 hover:text-gray-300 border border-[#2a2a3e] rounded-lg px-3 py-1.5 transition"
            >
              ← Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition ${tab === t.key ? "bg-accent text-white" : "bg-[#1a1a2e] text-gray-400 hover:bg-[#2a2a3e]"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* ===== PROMO TAB ===== */}
        {tab === "promo" && (
          <div className="space-y-4">
            <Field
              label="Judul Promo"
              value={cfg.promo.title}
              onChange={(v) => update("promo", { ...cfg.promo, title: v })}
            />
            <Field
              label="Teks Bonus"
              value={cfg.promo.bonus}
              onChange={(v) => update("promo", { ...cfg.promo, bonus: v })}
            />
            <Field
              label="Deskripsi"
              value={cfg.promo.description}
              onChange={(v) =>
                update("promo", { ...cfg.promo, description: v })
              }
              textarea
            />
            <Field
              label="Countdown (detik)"
              value={String(cfg.promo.countdownSeconds)}
              onChange={(v) =>
                update("promo", {
                  ...cfg.promo,
                  countdownSeconds: parseInt(v) || 300,
                })
              }
              type="number"
            />
          </div>
        )}

        {/* ===== SLOT TAB ===== */}
        {tab === "slot" && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-2">
              Pengaturan mekanisme slot machine.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Biaya per Spin (Rp)"
                value={String(cfg.slot.spinCost)}
                onChange={(v) =>
                  update("slot", {
                    ...cfg.slot,
                    spinCost: parseInt(v) || 10000,
                  })
                }
                type="number"
              />
              <Field
                label="Perkalian Menang (x)"
                value={String(cfg.slot.winMultiplier)}
                onChange={(v) =>
                  update("slot", {
                    ...cfg.slot,
                    winMultiplier: parseFloat(v) || 1.5,
                  })
                }
                type="number"
              />
              <Field
                label="Perkalian Jackpot 💎 (x)"
                value={String(cfg.slot.jackpotMultiplier)}
                onChange={(v) =>
                  update("slot", {
                    ...cfg.slot,
                    jackpotMultiplier: parseFloat(v) || 2.5,
                  })
                }
                type="number"
              />
              <Field
                label="Win Rate Scene 2 (%)"
                value={String(cfg.slot.wrScene2)}
                onChange={(v) =>
                  update("slot", { ...cfg.slot, wrScene2: parseInt(v) || 70 })
                }
                type="number"
              />
              <Field
                label="Win Rate Scene 3 (%)"
                value={String(cfg.slot.wrScene3)}
                onChange={(v) =>
                  update("slot", { ...cfg.slot, wrScene3: parseInt(v) || 40 })
                }
                type="number"
              />
              <Field
                label="WR Turun per Spin (%)"
                value={String(cfg.slot.wrDecay)}
                onChange={(v) =>
                  update("slot", { ...cfg.slot, wrDecay: parseInt(v) || 8 })
                }
                type="number"
              />
              <Field
                label="WR Minimum (%)"
                value={String(cfg.slot.wrFloor)}
                onChange={(v) =>
                  update("slot", { ...cfg.slot, wrFloor: parseInt(v) || 3 })
                }
                type="number"
              />
              <Field
                label="WR Boost saat Saldo Rendah (%)"
                value={String(cfg.slot.wrBoost)}
                onChange={(v) =>
                  update("slot", { ...cfg.slot, wrBoost: parseInt(v) || 5 })
                }
                type="number"
              />
            </div>
            <div className="bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 text-xs text-gray-500">
              <p>
                💡 <b>Perkalian Menang</b> = taruhan × multiplier. Misal:
                taruhan 10rb × 1.5 = menang 15rb
              </p>
              <p>
                💡 <b>WR Turun</b> = win rate berkurang tiap spin. Dari{" "}
                {cfg.slot.wrScene2}% → {cfg.slot.wrFloor}% butuh ~
                {Math.ceil(
                  (cfg.slot.wrScene2 - cfg.slot.wrFloor) / cfg.slot.wrDecay,
                )}{" "}
                spin
              </p>
              <p>
                💡 <b>WR Boost</b> = win rate naik saat saldo mendekati 0
                (membuat pemain yakin &quot;hampir menang&quot;). Aktif saat
                saldo {"<"} 20%
              </p>
            </div>
          </div>
        )}

        {/* ===== ADS TAB ===== */}
        {tab === "ads" && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-2">
              Iklan/testimonial palsu yang muncul di halaman promo. Satu per
              baris.
            </p>
            <textarea
              className="w-full bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 text-sm text-gray-200 focus:border-accent focus:outline-none transition h-48"
              value={cfg.ads.join("\n")}
              onChange={(e) =>
                update("ads", e.target.value.split("\n").filter(Boolean))
              }
            />
          </div>
        )}

        {/* ===== NARRATION TAB ===== */}
        {tab === "narration" && (
          <div className="space-y-6">
            {(["scene2", "scene3", "scene4"] as const).map((key) => {
              const labels = {
                scene2: "Scene 2: Jebakan + Ilusi",
                scene3: "Scene 3: Terbongkar",
                scene4: "Scene 4: Spiral",
              };
              return (
                <div key={key}>
                  <h3 className="text-sm font-bold text-gray-300 mb-2">
                    {labels[key]}
                  </h3>
                  <textarea
                    className="w-full bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 text-sm text-gray-200 focus:border-accent focus:outline-none transition h-32"
                    value={cfg.narration[key].join("\n")}
                    onChange={(e) =>
                      update("narration", {
                        ...cfg.narration,
                        [key]: e.target.value.split("\n").filter(Boolean),
                      })
                    }
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* ===== FACTS TAB ===== */}
        {tab === "facts" && (
          <div className="space-y-4">
            <p className="text-sm text-gray-400 mb-2">
              Fakta hukum yang ditampilkan di akhir demo. Satu per baris.
            </p>
            <textarea
              className="w-full bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-4 text-sm text-gray-200 focus:border-accent focus:outline-none transition h-48"
              value={cfg.facts.join("\n")}
              onChange={(e) =>
                update("facts", e.target.value.split("\n").filter(Boolean))
              }
            />
          </div>
        )}

        {/* ===== HELPLINE TAB ===== */}
        {tab === "helpline" && (
          <div className="space-y-4">
            <Field
              label="Judul"
              value={cfg.helpline.title}
              onChange={(v) =>
                update("helpline", { ...cfg.helpline, title: v })
              }
            />
            <Field
              label="Nomor Telepon"
              value={cfg.helpline.number}
              onChange={(v) =>
                update("helpline", { ...cfg.helpline, number: v })
              }
            />
            <Field
              label="Website"
              value={cfg.helpline.website}
              onChange={(v) =>
                update("helpline", { ...cfg.helpline, website: v })
              }
            />
          </div>
        )}

        {/* Save button */}
        <div className="mt-8 flex items-center gap-4">
          <button
            onClick={handleSave}
            className="bg-accent hover:bg-[#e0264c] text-white font-bold py-3 px-8 rounded-full transition text-lg"
          >
            💾 Simpan Perubahan
          </button>
          {saved && (
            <span className="text-green-400 text-sm font-bold animate-pulse">
              ✅ Tersimpan!
            </span>
          )}
        </div>
      </main>
    </div>
  );
}

// Reusable field component
function Field({
  label,
  value,
  onChange,
  type = "text",
  textarea = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  textarea?: boolean;
}) {
  const cls =
    "w-full bg-[#0f0f1a] border border-[#2a2a3e] rounded-xl p-3 text-sm text-gray-200 focus:border-accent focus:outline-none transition";
  return (
    <div>
      <label className="block text-sm font-bold text-gray-300 mb-1">
        {label}
      </label>
      {textarea ? (
        <textarea
          className={`${cls} h-24`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type={type}
          className={cls}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
