import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Flag, RotateCcw, Shield } from 'lucide-react';
import { SpaceGameStage } from './components/SpaceGameStage';
import { ScratchBlock } from './components/ScratchBlock';
import {
  BUILD_CHECKLIST,
  CATEGORY_STYLES,
  PROMPT_TEMPLATES,
  SPRITE_BLUEPRINTS,
  VARIABLE_SPECS,
  formatScriptToText,
  type BlockCategory,
  type Lang,
  type SpriteBlueprint,
} from './data/scratchBlueprints';

const CHECKLIST_KEY = 'yulduz_ovchisi_checklist_v1';

const CAT_LEGEND: BlockCategory[] = [
  'events',
  'motion',
  'looks',
  'sound',
  'control',
  'sensing',
  'variables',
];

const BROADCASTS = [
  { nameUz: 'YulduzOlindi', nameEn: 'StarCaught', desc: 'Yulduz tutilganda mushuk 110% kattalashib asl holiga qaytadi.' },
  { nameUz: 'ZarbaTegdi', nameEn: 'PlayerHit', desc: 'Meteorit tegsa 1 jon kamayib, mushuk miltillab himoya oladi.' },
  { nameUz: 'TezlikOshdi', nameEn: 'SpeedUp', desc: '30s va 15s da bosqich almashib fon va tezlik oshadi.' },
  { nameUz: 'OyinTugadi', nameEn: 'GameOver', desc: 'Vaqt = 0 yoki Jon = 0 bo‘lganda natija ekranini ochadi.' },
];

export default function App() {
  const startGameRef = useRef<(() => void) | null>(null);
  const [selectedSpriteId, setSelectedSpriteId] = useState<SpriteBlueprint['id']>('cat');
  const [blockLang, setBlockLang] = useState<Lang>('uz');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(CHECKLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage errors
    }
  }, [checkedIds]);

  const activeSprite = SPRITE_BLUEPRINTS.find((s) => s.id === selectedSpriteId) ?? SPRITE_BLUEPRINTS[0];

  const handleCopy = (id: string, text: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleHeaderStart = () => {
    const el = document.getElementById('oyin');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      startGameRef.current?.();
    }, 220);
  };

  const completedCount = checkedIds.length;

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F1F5F9]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0B1220]/92 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#oyin"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Yulduz Ovchisi
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#oyin" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              O‘yin
            </a>
            <a href="#bloklar" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Blok-sxema
            </a>
            <a href="#ozgaruvchilar" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              O‘zgaruvchilar
            </a>
            <a href="#dars" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Dars rejasi
            </a>
          </nav>

          <button
            type="button"
            onClick={handleHeaderStart}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flag className="w-3.5 h-3.5 fill-emerald-700 text-emerald-700" />
            O‘yinni boshlash
          </button>
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 py-8 sm:py-10 flex flex-col gap-16">
        {/* Section 1: Playable Game Workspace */}
        <section id="oyin" className="scroll-mt-20">
          <div className="mb-6 max-w-2xl">
            <p className="text-xs font-medium text-amber-300 mb-2">
              Scratch 3.0 arkada loyihasi · Jonli sinov va blok-sxema
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-white leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Kosmosda sariq mushuk: Yulduz ovchisi
            </h1>
            <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed">
              O‘yinni avval shu yerda o‘ynab ko‘ring, so‘ng pastdagi tayyor Scratch 3.0 bloklarini spraytlar bo‘yicha nusxalab o‘z loyihangizga ko‘chiring.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive Game Canvas */}
            <div className="lg:col-span-8">
              <SpaceGameStage onStartRequestRef={startGameRef} />
            </div>

            {/* Right Reference Column: Key Sprites */}
            <aside className="lg:col-span-4 flex flex-col gap-4">
              <div className="rounded-2xl bg-[#131C30] border border-slate-700/60 p-5 flex flex-col gap-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">Asosiy spraytlar</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    O‘yindagi har bir qahramon va bonusni bosib blok-sxemasini oching.
                  </p>
                </div>

                <div className="flex flex-col divide-y divide-slate-800">
                  {SPRITE_BLUEPRINTS.slice(0, 3).map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setSelectedSpriteId(sp.id);
                        document.getElementById('bloklar')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0 text-left group cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-700/80 bg-[#0B1220] shrink-0">
                        {sp.image && (
                          <img
                            src={sp.image}
                            alt={sp.name.uz}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white group-hover:text-amber-300 transition-colors">
                          {sp.name.uz}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                          {sp.role.uz}
                        </div>
                      </div>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpriteId('shield');
                      document.getElementById('bloklar')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex items-start gap-3.5 py-3.5 text-left group cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-xl border border-sky-500/40 bg-sky-500/12 flex items-center justify-center shrink-0">
                      <Shield className="w-7 h-7 text-sky-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                        Qalqon (Shield)
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                        Har 15 soniyada tushadi — 1 ta meteorit zarbasini qaytaradi.
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#131C30] border border-slate-700/60 p-5">
                <h3 className="font-display text-base font-semibold text-white">4 ta qiziqarli qo‘shimcha</h3>
                <ul className="mt-3 space-y-2.5 text-xs text-slate-300 leading-relaxed">
                  <li>
                    <strong className="text-white">Kombo tizimi:</strong> 2 soniya ichida 3 ta yulduz olinsa x2 ball.
                  </li>
                  <li>
                    <strong className="text-white">Qalqon:</strong> Har 15 soniyada bitta himoya orb tushadi.
                  </li>
                  <li>
                    <strong className="text-white">Bosqich to‘lqini:</strong> 30s va 15s da fon o‘zgarib, «Tezlik oshdi!» chiqadi.
                  </li>
                  <li>
                    <strong className="text-white">Vizual javob:</strong> Yulduz olganda mushuk 110% → 100% kattalashadi.
                  </li>
                </ul>
              </div>
            </aside>
          </div>
        </section>

        {/* Section 2: Interactive Scratch 3.0 Block-by-Block Scripts */}
        <section id="bloklar" className="scroll-mt-20 pt-4 border-t border-slate-800/80">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium text-amber-300 mb-1.5">To‘liq blok-sxema · 5 ta sprayt</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Spraytlar bo‘yicha Scratch 3.0 bloklari
              </h2>
            </div>

            {/* Block Language Segmented Toggle */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#131C30] border border-slate-700/70 self-start">
              <button
                type="button"
                onClick={() => setBlockLang('uz')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  blockLang === 'uz' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                O‘zbekcha bloklar
              </button>
              <button
                type="button"
                onClick={() => setBlockLang('en')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  blockLang === 'en' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                English Scratch 3.0
              </button>
            </div>
          </div>

          {/* Sprite Selector Tabs */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            {SPRITE_BLUEPRINTS.map((sprite) => {
              const active = sprite.id === selectedSpriteId;
              return (
                <button
                  key={sprite.id}
                  type="button"
                  onClick={() => setSelectedSpriteId(sprite.id)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1E293B] border-amber-400/80 text-white'
                      : 'bg-[#131C30] border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                  }`}
                >
                  {sprite.name[blockLang]}
                </button>
              );
            })}
          </div>

          {/* Active Sprite Blueprint Container */}
          <div className="rounded-2xl bg-[#131C30] border border-slate-700/60 overflow-hidden">
            {/* Sprite Header */}
            <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {activeSprite.image ? (
                  <img
                    src={activeSprite.image}
                    alt={activeSprite.name[blockLang]}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-xl object-cover border border-slate-700 shrink-0"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-xl border border-slate-700 flex items-center justify-center shrink-0 font-display font-bold text-lg text-white"
                    style={{ backgroundColor: `${activeSprite.accentColor}22` }}
                  >
                    {activeSprite.name[blockLang].slice(0, 1)}
                  </div>
                )}
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {activeSprite.name[blockLang]}
                  </h3>
                  <p className="text-sm text-slate-300 mt-0.5 max-w-2xl">
                    {activeSprite.summary[blockLang]}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const full = activeSprite.scripts
                    .map((st) => `=== ${st.title[blockLang]} ===\n${formatScriptToText(st.blocks, blockLang)}`)
                    .join('\n\n');
                  handleCopy(`sprite-${activeSprite.id}`, full);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1220] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center shrink-0"
              >
                {copiedId === `sprite-${activeSprite.id}` ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    Nusxalandi
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Hammasini nusxalash
                  </>
                )}
              </button>
            </div>

            {/* Category Color Key */}
            <div className="px-6 py-3 bg-[#0E1628] border-b border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
              <span className="font-medium text-slate-300">Blok ranglari:</span>
              {CAT_LEGEND.map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: CATEGORY_STYLES[cat].bg }}
                  />
                  <span>{CATEGORY_STYLES[cat].label[blockLang]}</span>
                </span>
              ))}
            </div>

            {/* Stacks Grid */}
            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {activeSprite.scripts.map((stack) => {
                const plainText = formatScriptToText(stack.blocks, blockLang);
                return (
                  <div
                    key={stack.id}
                    className="flex flex-col gap-3 rounded-xl bg-[#0B1220] border border-slate-800 p-4 overflow-x-auto"
                  >
                    <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
                      <h4 className="text-sm font-semibold text-slate-100">{stack.title[blockLang]}</h4>
                      <button
                        type="button"
                        onClick={() => handleCopy(stack.id, plainText)}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {copiedId === stack.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Tayyor
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Nusxa
                          </>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-col gap-1 min-w-0">
                      {stack.blocks.map((block, i) => (
                        <ScratchBlock key={i} block={block} lang={blockLang} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Variables & Broadcasts Table */}
        <section id="ozgaruvchilar" className="scroll-mt-20 pt-4 border-t border-slate-800/80">
          <div className="mb-6">
            <p className="text-xs font-medium text-amber-300 mb-1.5">Loyiha tuzilishi</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              O‘zgaruvchilar va Xabarlar (Broadcast)
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 rounded-2xl bg-[#131C30] border border-slate-700/60 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                    <th className="py-3.5 px-5">O‘zgaruvchi</th>
                    <th className="py-3.5 px-4">English</th>
                    <th className="py-3.5 px-4">Qiymat</th>
                    <th className="py-3.5 px-5">Vazifasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {VARIABLE_SPECS.map((v) => (
                    <tr key={v.nameUz} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-5 font-mono font-semibold text-amber-300 whitespace-nowrap">
                        {v.nameUz}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                        {v.nameEn}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-200 tabular-nums whitespace-nowrap">
                        {v.startValue}
                      </td>
                      <td className="py-3 px-5 text-xs sm:text-sm text-slate-300">
                        {v.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 rounded-2xl bg-[#131C30] border border-slate-700/60 p-5">
              <h3 className="font-display text-lg font-semibold text-white mb-4">Xabarlar (Broadcast)</h3>
              <div className="flex flex-col divide-y divide-slate-800">
                {BROADCASTS.map((br) => (
                  <div key={br.nameUz} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-sky-300">{br.nameUz}</span>
                      <span className="font-mono text-[11px] text-slate-500">{br.nameEn}</span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{br.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Classroom Build Checklist & Copyable Prompts */}
        <section id="dars" className="scroll-mt-20 pt-4 border-t border-slate-800/80">
          <div className="mb-6">
            <p className="text-xs font-medium text-amber-300 mb-1.5">O‘quvchilar va darslar uchun</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Qadam-baqadam yig‘ish ro‘yxati va tayyor promptlar
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Checklist */}
            <div className="lg:col-span-6 rounded-2xl bg-[#131C30] border border-slate-700/60 p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">Scratch’da yig‘ish bosqichlari</h3>
                  <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                    Bajarildi: {completedCount} / {BUILD_CHECKLIST.length}
                  </p>
                </div>
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIds([])}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Tozalash
                  </button>
                )}
              </div>

              <div className="h-1.5 w-full bg-[#0B1220] rounded-full overflow-hidden mb-5">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${(completedCount / BUILD_CHECKLIST.length) * 100}%` }}
                />
              </div>

              <div className="flex flex-col divide-y divide-slate-800">
                {BUILD_CHECKLIST.map((step, index) => {
                  const done = checkedIds.includes(step.id);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => toggleChecklist(step.id)}
                      className="py-3 first:pt-0 last:pb-0 flex items-start gap-3 text-left group cursor-pointer"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                            : 'bg-[#0B1220] border-slate-600 group-hover:border-amber-400'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <div className={`text-sm font-medium ${done ? 'text-slate-400 line-through' : 'text-white'}`}>
                          0{index + 1}. {step.title}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{step.detail}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prompt Cards */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              {PROMPT_TEMPLATES.map((pt) => (
                <div
                  key={pt.id}
                  className="rounded-2xl bg-[#131C30] border border-slate-700/60 p-6 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">{pt.label}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{pt.audience}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(pt.id, pt.text)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1220] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {copiedId === pt.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" /> Nusxalandi
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Nusxalash
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed bg-[#0B1220] border border-slate-800 rounded-xl p-4">
                    {pt.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 mt-12">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>Kosmosda sariq mushuk: Yulduz ovchisi · Scratch 3.0 o‘quv studiyasi</span>
          <span>Rekord va bosqichlar brauzeringizda avtomatik saqlanadi.</span>
        </div>
      </footer>
    </div>
  );
}
