export type BlockCategory =
  | 'events'
  | 'motion'
  | 'looks'
  | 'sound'
  | 'control'
  | 'sensing'
  | 'operators'
  | 'variables';

export type Lang = 'uz' | 'en';

export interface LocalizedText {
  uz: string;
  en: string;
}

export interface ScratchBlockNode {
  cat: BlockCategory;
  kind?: 'hat' | 'stack' | 'c-block' | 'c-else' | 'cap';
  text: LocalizedText;
  children?: ScratchBlockNode[];
  elseText?: LocalizedText;
  elseChildren?: ScratchBlockNode[];
}

export interface ScratchScriptStack {
  id: string;
  title: LocalizedText;
  blocks: ScratchBlockNode[];
}

export interface SpriteBlueprint {
  id: 'cat' | 'star' | 'meteor' | 'shield' | 'stage';
  name: LocalizedText;
  role: LocalizedText;
  image?: string;
  accentColor: string;
  summary: LocalizedText;
  scripts: ScratchScriptStack[];
}

export const CATEGORY_STYLES: Record<
  BlockCategory,
  { bg: string; border: string; label: LocalizedText; text: string }
> = {
  events: { bg: '#D99B00', border: '#B47F00', label: { uz: 'Hodisalar', en: 'Events' }, text: '#FFFFFF' },
  motion: { bg: '#3B82F6', border: '#2563EB', label: { uz: 'Harakat', en: 'Motion' }, text: '#FFFFFF' },
  looks: { bg: '#8B5CF6', border: '#7C3AED', label: { uz: 'Ko‘rinish', en: 'Looks' }, text: '#FFFFFF' },
  sound: { bg: '#C026D3', border: '#A21CAF', label: { uz: 'Ovoz', en: 'Sound' }, text: '#FFFFFF' },
  control: { bg: '#EA8C16', border: '#C9730B', label: { uz: 'Boshqaruv', en: 'Control' }, text: '#FFFFFF' },
  sensing: { bg: '#0EA5E9', border: '#0284C7', label: { uz: 'Sezish', en: 'Sensing' }, text: '#FFFFFF' },
  operators: { bg: '#22C55E', border: '#16A34A', label: { uz: 'Operatorlar', en: 'Operators' }, text: '#FFFFFF' },
  variables: { bg: '#F97316', border: '#EA580C', label: { uz: 'O‘zgaruvchilar', en: 'Variables' }, text: '#FFFFFF' },
};

export const SPRITE_BLUEPRINTS: SpriteBlueprint[] = [
  {
    id: 'cat',
    name: { uz: 'Sariq Mushuk', en: 'Yellow Cat' },
    role: { uz: 'O‘yinchi (skafandrli mushuk)', en: 'Player (astronaut cat)' },
    image: '/src/assets/images/yellow_cat_astronaut_1797931484512.jpg',
    accentColor: '#F59E0B',
    summary: {
      uz: 'Sichqoncha yoki strelkalar bilan silliq harakatlanadi, faqat chap-o‘ngga buriladi, zarba olganda miltillab qisqa himoya beradi va yulduz olganda 110% kattalashadi.',
      en: 'Moves smoothly with mouse or arrow keys, rotates left-right only, flashes during invulnerability frames on hit, and pops to 110% scale on star pickup.',
    },
    scripts: [
      {
        id: 'cat-init-move',
        title: { uz: '1. Boshlash va silliq harakat', en: '1. Start & smooth movement' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'yashil bayroq bosilganda', en: 'when green flag clicked' } },
          { cat: 'motion', text: { uz: 'aylanish uslubi (chap-o‘ng) ga o‘rnatilsin', en: 'set rotation style [left-right v]' } },
          { cat: 'motion', text: { uz: 'x: (0) y: (-120) ga o‘tilsin', en: 'go to x: (0) y: (-120)' } },
          { cat: 'looks', text: { uz: 'o‘lcham (100) % ga o‘rnatilsin', en: 'set size to (100) %' } },
          { cat: 'looks', text: { uz: 'ko‘rsatilsin', en: 'show' } },
          { cat: 'variables', text: { uz: '[Tezlik v] ni (1) ga o‘rnatish', en: 'set [SpeedBoost v] to (1)' } },
          { cat: 'variables', text: { uz: '[Himoya v] ni (0) ga o‘rnatish', en: 'set [Invuln v] to (0)' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'takrorlash (toki [Vaqt] > (0) va [Jon] > (0))', en: 'repeat until <([Timer] < (1)) or ([Lives] < (1))>' },
            children: [
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar (o‘ng strelka bosilganmi?) unda', en: 'if <key [right arrow v] pressed?> then' },
                children: [
                  { cat: 'motion', text: { uz: '(90) yo‘nalishga qaralsin', en: 'point in direction (90)' } },
                  { cat: 'motion', text: { uz: 'x ni (8 * [Tezlik]) ga o‘zgartirish', en: 'change x by ((8) * [SpeedBoost])' } },
                ],
              },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar (chap strelka bosilganmi?) unda', en: 'if <key [left arrow v] pressed?> then' },
                children: [
                  { cat: 'motion', text: { uz: '(-90) yo‘nalishga qaralsin', en: 'point in direction (-90)' } },
                  { cat: 'motion', text: { uz: 'x ni (-8 * [Tezlik]) ga o‘zgartirish', en: 'change x by ((-8) * [SpeedBoost])' } },
                ],
              },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar (sichqoncha bosilganmi?) unda', en: 'if <mouse down?> then' },
                children: [
                  { cat: 'motion', text: { uz: '[sichqoncha ko‘rsatkichi v] tomonga qaralsin', en: 'point towards [mouse-pointer v]' } },
                  { cat: 'motion', text: { uz: '(sichqonchagacha masofa / 6) qadam yurilsin', en: 'move ((distance to [mouse-pointer v]) / (6)) steps' } },
                ],
              },
              { cat: 'motion', text: { uz: 'agar chetga tegsa, sakrasin', en: 'if on edge, bounce' } },
            ],
          },
        ],
      },
      {
        id: 'cat-feedback',
        title: { uz: '2. Ball olganda 110% → 100% effekt va zarba miltillashi', en: '2. Star pop (110% → 100%) & hit blink' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: '[YulduzOlindi v] xabarini qabul qilganda', en: 'when I receive [StarCaught v]' } },
          { cat: 'looks', text: { uz: 'o‘lcham (110) % ga o‘rnatilsin', en: 'set size to (110) %' } },
          { cat: 'looks', text: { uz: '[yorqinlik v] effektini (20) ga o‘zgartirish', en: 'change [brightness v] effect by (20)' } },
          { cat: 'control', text: { uz: '(0.12) soniya kutilsin', en: 'wait (0.12) secs' } },
          { cat: 'looks', text: { uz: 'o‘lcham (100) % ga o‘rnatilsin', en: 'set size to (100) %' } },
          { cat: 'looks', text: { uz: 'grafik effektlar tozalansin', en: 'clear graphic effects' } },
        ],
      },
      {
        id: 'cat-invuln',
        title: { uz: '3. Zarba va himoya (invulnerability)', en: '3. Hit blink & invulnerability' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: '[ZarbaTegdi v] xabarini qabul qilganda', en: 'when I receive [PlayerHit v]' } },
          { cat: 'variables', text: { uz: '[Himoya v] ni (1) ga o‘rnatish', en: 'set [Invuln v] to (1)' } },
          { cat: 'sound', text: { uz: '[boing / zarba v] ovozini boshlash', en: 'start sound [laser / hit v]' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: '(6) marta takrorlash', en: 'repeat (6)' },
            children: [
              { cat: 'looks', text: { uz: 'yashirilsin', en: 'hide' } },
              { cat: 'control', text: { uz: '(0.1) soniya kutilsin', en: 'wait (0.1) secs' } },
              { cat: 'looks', text: { uz: 'ko‘rsatilsin', en: 'show' } },
              { cat: 'control', text: { uz: '(0.1) soniya kutilsin', en: 'wait (0.1) secs' } },
            ],
          },
          { cat: 'variables', text: { uz: '[Himoya v] ni (0) ga o‘rnatish', en: 'set [Invuln v] to (0)' } },
        ],
      },
    ],
  },
  {
    id: 'star',
    name: { uz: 'Yulduz', en: 'Star' },
    role: { uz: 'Oddiy (+1) va oltin (+3 + tezlik) klonlar', en: 'Normal (+1) & golden (+3 + speed) clones' },
    image: '/src/assets/images/golden_star_sprite_1797931484198.jpg',
    accentColor: '#EAB308',
    summary: {
      uz: 'Har 0.8–1.2 soniyada yuqoridan yangi yulduz kloni paydo bo‘ladi. 20% ehtimol bilan oltin/kamalak yulduz tushadi (+3 ball va 2 soniya tezlik!).',
      en: 'Spawns a star clone from the top every 0.8–1.2s. 20% chance to spawn a golden/rainbow bonus star (+3 score and 2s speed boost).',
    },
    scripts: [
      {
        id: 'star-spawner',
        title: { uz: '1. Klon yaratuvchi (asosiy sprayt)', en: '1. Clone spawner (parent sprite)' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'yashil bayroq bosilganda', en: 'when green flag clicked' } },
          { cat: 'looks', text: { uz: 'yashirilsin', en: 'hide' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'har doim', en: 'forever' },
            children: [
              { cat: 'control', text: { uz: '(0.7) dan (1.2) gacha tasodifiy soniya kutilsin', en: 'wait (pick random (0.7) to (1.2)) secs' } },
              { cat: 'control', text: { uz: '[o‘zimdan v] klon yaratilsin', en: 'create clone of [myself v]' } },
            ],
          },
        ],
      },
      {
        id: 'star-clone',
        title: { uz: '2. Klon harakati, kombo va ball hisoblash', en: '2. Clone movement, combo & scoring' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'klon sifatida boshlanganda', en: 'when I start as a clone' } },
          { cat: 'motion', text: { uz: 'x: ((-210) dan (210) gacha) y: (170) ga o‘tilsin', en: 'go to x: (pick random (-210) to (210)) y: (170)' } },
          { cat: 'variables', text: { uz: '[Turi v] ni (1 dan 5 gacha tasodifiy) ga o‘rnatish', en: 'set [Kind v] to (pick random (1) to (5))' } },
          {
            cat: 'control',
            kind: 'c-else',
            text: { uz: 'agar <[Turi] = (5)> unda', en: 'if <[Kind] = (5)> then' },
            children: [
              { cat: 'looks', text: { uz: 'libosni [oltin_yulduz v] ga o‘zgartirish', en: 'switch costume to [golden_star v]' } },
              { cat: 'looks', text: { uz: 'o‘lcham (120) % ga o‘rnatilsin', en: 'set size to (120) %' } },
            ],
            elseText: { uz: 'aks holda', en: 'else' },
            elseChildren: [
              { cat: 'looks', text: { uz: 'libosni [oddiy_yulduz v] ga o‘zgartirish', en: 'switch costume to [yellow_star v]' } },
              { cat: 'looks', text: { uz: 'o‘lcham (95) % ga o‘rnatilsin', en: 'set size to (95) %' } },
            ],
          },
          { cat: 'looks', text: { uz: 'ko‘rsatilsin', en: 'show' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'takrorlash (toki <y koordinata < (-175)>)', en: 'repeat until <(y position) < (-175)>' },
            children: [
              { cat: 'motion', text: { uz: 'y ni (-4 - [Bosqich]) ga o‘zgartirish', en: 'change y by ((-4) - [Wave])' } },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar <[Sariq Mushuk v] ga tegdimi?> unda', en: 'if <touching [Yellow Cat v]?> then' },
                children: [
                  { cat: 'sound', text: { uz: '[collect v] ovozini boshlash', en: 'start sound [collect v]' } },
                  { cat: 'events', text: { uz: '[YulduzOlindi v] xabarini tarqatish', en: 'broadcast [StarCaught v]' } },
                  {
                    cat: 'control',
                    kind: 'c-else',
                    text: { uz: 'agar <[Turi] = (5)> unda', en: 'if <[Kind] = (5)> then' },
                    children: [
                      { cat: 'variables', text: { uz: '[Ball] ni (3 * [Kombo]) ga oshirish', en: 'change [Score v] by ((3) * [ComboMult])' } },
                      { cat: 'variables', text: { uz: '[Tezlik v] ni (1.5) ga o‘rnatish', en: 'set [SpeedBoost v] to (1.5)' } },
                    ],
                    elseText: { uz: 'aks holda', en: 'else' },
                    elseChildren: [
                      { cat: 'variables', text: { uz: '[Ball] ni (1 * [Kombo]) ga oshirish', en: 'change [Score v] by ((1) * [ComboMult])' } },
                    ],
                  },
                  { cat: 'control', kind: 'cap', text: { uz: 'ushbu klon o‘chirilsin', en: 'delete this clone' } },
                ],
              },
            ],
          },
          { cat: 'control', kind: 'cap', text: { uz: 'ushbu klon o‘chirilsin', en: 'delete this clone' } },
        ],
      },
    ],
  },
  {
    id: 'meteor',
    name: { uz: 'Meteorit', en: 'Meteorite' },
    role: { uz: 'Xavfli to‘siqlar (tezligi oshib boradi)', en: 'Accelerating asteroid hazards' },
    image: '/src/assets/images/meteorite_sprite_1797931485205.jpg',
    accentColor: '#EF4444',
    summary: {
      uz: 'Har 10 ballda va bosqich almashganda tezligi oshadi. Qalqon bo‘lsa zarbani qaytaradi; aks holda Jonni 1 taga kamaytirib miltillash himoyasini yoqadi.',
      en: 'Speeds up every 10 points and per wave. Blocked if Shield is active; otherwise subtracts 1 Life and triggers invulnerability blink.',
    },
    scripts: [
      {
        id: 'meteor-spawner',
        title: { uz: '1. Meteorit klonlarini chiqarish', en: '1. Meteorite clone spawner' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'yashil bayroq bosilganda', en: 'when green flag clicked' } },
          { cat: 'looks', text: { uz: 'yashirilsin', en: 'hide' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'har doim', en: 'forever' },
            children: [
              { cat: 'control', text: { uz: '(1.4 - ([Bosqich] * 0.2)) soniya kutilsin', en: 'wait ((1.4) - ([Wave] * (0.2))) secs' } },
              { cat: 'control', text: { uz: '[o‘zimdan v] klon yaratilsin', en: 'create clone of [myself v]' } },
            ],
          },
        ],
      },
      {
        id: 'meteor-clone',
        title: { uz: '2. Tushish, aylanish va qalqon tekshiruvi', en: '2. Falling, spinning & shield check' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'klon sifatida boshlanganda', en: 'when I start as a clone' } },
          { cat: 'motion', text: { uz: 'x: ((-210) dan (210) gacha) y: (175) ga o‘tilsin', en: 'go to x: (pick random (-210) to (210)) y: (175)' } },
          { cat: 'looks', text: { uz: 'o‘lcham (75 dan 110 gacha tasodifiy) % ga o‘rnatilsin', en: 'set size to (pick random (75) to (110)) %' } },
          { cat: 'looks', text: { uz: 'ko‘rsatilsin', en: 'show' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'takrorlash (toki <y koordinata < (-175)>)', en: 'repeat until <(y position) < (-175)>' },
            children: [
              { cat: 'motion', text: { uz: 'y ni (-4 - ([Ball] / 10) - [Bosqich]) ga o‘zgartirish', en: 'change y by (((-4) - (floor of ([Score] / (10)))) - [Wave])' } },
              { cat: 'motion', text: { uz: '(5) daraja o‘ngga burilsin', en: 'turn right (5) degrees' } },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar <[Sariq Mushuk v] ga tegdimi?> unda', en: 'if <touching [Yellow Cat v]?> then' },
                children: [
                  {
                    cat: 'control',
                    kind: 'c-else',
                    text: { uz: 'agar <[QalqonFaol] = (1)> unda', en: 'if <[ShieldActive] = (1)> then' },
                    children: [
                      { cat: 'variables', text: { uz: '[QalqonFaol v] ni (0) ga o‘rnatish', en: 'set [ShieldActive v] to (0)' } },
                      { cat: 'sound', text: { uz: '[clang / shield v] ovozini boshlash', en: 'start sound [bell / shield v]' } },
                    ],
                    elseText: { uz: 'aks holda', en: 'else' },
                    elseChildren: [
                      {
                        cat: 'control',
                        kind: 'c-block',
                        text: { uz: 'agar <[Himoya] = (0)> unda', en: 'if <[Invuln] = (0)> then' },
                        children: [
                          { cat: 'variables', text: { uz: '[Jon] ni (-1) ga o‘zgartirish', en: 'change [Lives v] by (-1)' } },
                          { cat: 'events', text: { uz: '[ZarbaTegdi v] xabarini tarqatish', en: 'broadcast [PlayerHit v]' } },
                        ],
                      },
                    ],
                  },
                  { cat: 'control', kind: 'cap', text: { uz: 'ushbu klon o‘chirilsin', en: 'delete this clone' } },
                ],
              },
            ],
          },
          { cat: 'control', kind: 'cap', text: { uz: 'ushbu klon o‘chirilsin', en: 'delete this clone' } },
        ],
      },
    ],
  },
  {
    id: 'shield',
    name: { uz: 'Qalqon', en: 'Shield' },
    role: { uz: 'Himoya bonusi (har 15 soniyada)', en: 'Energy shield pickup (every 15s)' },
    accentColor: '#38BDF8',
    summary: {
      uz: 'Har 15 soniyada bitta qalqon tushadi. Mushuk uni olsa, keyingi 1 ta meteorit zarbasini zararsiz qaytaradi.',
      en: 'Drops once every 15 seconds. Picking it up protects the cat from 1 incoming meteorite hit.',
    },
    scripts: [
      {
        id: 'shield-script',
        title: { uz: 'Har 15 soniyada qalqon tushirish', en: 'Spawn shield every 15 seconds' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'yashil bayroq bosilganda', en: 'when green flag clicked' } },
          { cat: 'variables', text: { uz: '[QalqonFaol v] ni (0) ga o‘rnatish', en: 'set [ShieldActive v] to (0)' } },
          { cat: 'looks', text: { uz: 'yashirilsin', en: 'hide' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'har doim', en: 'forever' },
            children: [
              { cat: 'control', text: { uz: '(15) soniya kutilsin', en: 'wait (15) secs' } },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar <[QalqonFaol] = (0)> unda', en: 'if <[ShieldActive] = (0)> then' },
                children: [
                  { cat: 'motion', text: { uz: 'x: ((-200) dan (200) gacha) y: (170) ga o‘tilsin', en: 'go to x: (pick random (-200) to (200)) y: (170)' } },
                  { cat: 'looks', text: { uz: 'ko‘rsatilsin', en: 'show' } },
                  {
                    cat: 'control',
                    kind: 'c-block',
                    text: { uz: 'takrorlash (toki <y < (-175)> yoki <[Sariq Mushuk v] ga tegdimi?>)', en: 'repeat until <<(y position) < (-175)> or <touching [Yellow Cat v]?>>' },
                    children: [
                      { cat: 'motion', text: { uz: 'y ni (-4) ga o‘zgartirish', en: 'change y by (-4)' } },
                    ],
                  },
                  {
                    cat: 'control',
                    kind: 'c-block',
                    text: { uz: 'agar <[Sariq Mushuk v] ga tegdimi?> unda', en: 'if <touching [Yellow Cat v]?> then' },
                    children: [
                      { cat: 'variables', text: { uz: '[QalqonFaol v] ni (1) ga o‘rnatish', en: 'set [ShieldActive v] to (1)' } },
                      { cat: 'sound', text: { uz: '[powerup v] ovozini boshlash', en: 'start sound [magic spell v]' } },
                    ],
                  },
                  { cat: 'looks', text: { uz: 'yashirilsin', en: 'hide' } },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'stage',
    name: { uz: 'Sahna (Stage)', en: 'Stage' },
    role: { uz: 'Taymer, Rekord, Bosqich va G‘alaba/Yutqazish', en: 'Timer, High Score, Waves & Game Over' },
    accentColor: '#10B981',
    summary: {
      uz: 'O‘yin o‘zgaruvchilarini nolga tushiradi, 45 soniyali taymerni yuritadi, bosqich o‘zgarganda fonni almashtiradi, rekordni yangilaydi va barcha skriptlarni to‘xtatadi.',
      en: 'Initializes variables, runs the 45s countdown, switches backdrops per wave, updates High Score, and triggers Win/Game Over cleanly.',
    },
    scripts: [
      {
        id: 'stage-main',
        title: { uz: '1. O‘yin boshqaruvchisi va 45 soniya taymer', en: '1. Game manager & 45s timer' },
        blocks: [
          { cat: 'events', kind: 'hat', text: { uz: 'yashil bayroq bosilganda', en: 'when green flag clicked' } },
          { cat: 'variables', text: { uz: '[Ball v] ni (0) ga o‘rnatish', en: 'set [Score v] to (0)' } },
          { cat: 'variables', text: { uz: '[Vaqt v] ni (45) ga o‘rnatish', en: 'set [Timer v] to (45)' } },
          { cat: 'variables', text: { uz: '[Jon v] ni (3) ga o‘rnatish', en: 'set [Lives v] to (3)' } },
          { cat: 'variables', text: { uz: '[Bosqich v] ni (1) ga o‘rnatish', en: 'set [Wave v] to (1)' } },
          { cat: 'variables', text: { uz: '[Kombo v] ni (1) ga o‘rnatish', en: 'set [ComboMult v] to (1)' } },
          { cat: 'looks', text: { uz: 'fonni [Kosmos_1 v] ga o‘zgartirish', en: 'switch backdrop to [Space_Wave1 v]' } },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'takrorlash (toki <[Vaqt] = (0)> yoki <[Jon] < (1)>)', en: 'repeat until <<[Timer] = (0)> or <[Lives] < (1)>>' },
            children: [
              { cat: 'control', text: { uz: '(1) soniya kutilsin', en: 'wait (1) secs' } },
              { cat: 'variables', text: { uz: '[Vaqt v] ni (-1) ga o‘zgartirish', en: 'change [Timer v] by (-1)' } },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar <[Vaqt] = (30)> unda', en: 'if <[Timer] = (30)> then' },
                children: [
                  { cat: 'variables', text: { uz: '[Bosqich v] ni (2) ga o‘rnatish', en: 'set [Wave v] to (2)' } },
                  { cat: 'looks', text: { uz: 'fonni [Kosmos_2 v] ga o‘zgartirish', en: 'switch backdrop to [Space_Wave2 v]' } },
                  { cat: 'events', text: { uz: '[TezlikOshdi v] xabarini tarqatish', en: 'broadcast [SpeedUp v]' } },
                ],
              },
              {
                cat: 'control',
                kind: 'c-block',
                text: { uz: 'agar <[Vaqt] = (15)> unda', en: 'if <[Timer] = (15)> then' },
                children: [
                  { cat: 'variables', text: { uz: '[Bosqich v] ni (3) ga o‘rnatish', en: 'set [Wave v] to (3)' } },
                  { cat: 'looks', text: { uz: 'fonni [Kosmos_3 v] ga o‘zgartirish', en: 'switch backdrop to [Space_Wave3 v]' } },
                  { cat: 'events', text: { uz: '[TezlikOshdi v] xabarini tarqatish', en: 'broadcast [SpeedUp v]' } },
                ],
              },
            ],
          },
          {
            cat: 'control',
            kind: 'c-block',
            text: { uz: 'agar <[Ball] > [Rekord]> unda', en: 'if <[Score] > [HighScore]> then' },
            children: [
              { cat: 'variables', text: { uz: '[Rekord v] ni [Ball] ga o‘rnatish', en: 'set [HighScore v] to [Score]' } },
            ],
          },
          { cat: 'events', text: { uz: '[OyinTugadi v] xabarini tarqatish', en: 'broadcast [GameOver v]' } },
          {
            cat: 'control',
            kind: 'c-else',
            text: { uz: 'agar <[Jon] > (0)> unda', en: 'if <[Lives] > (0)> then' },
            children: [
              { cat: 'looks', text: { uz: 'fonni [Galaba_Ekrani v] ga o‘zgartirish', en: 'switch backdrop to [Victory_Screen v]' } },
              { cat: 'sound', text: { uz: '[win v] ovozini oxirigacha ijro etish', en: 'play sound [win v] until done' } },
            ],
            elseText: { uz: 'aks holda', en: 'else' },
            elseChildren: [
              { cat: 'looks', text: { uz: 'fonni [Yutqazdingiz v] ga o‘zgartirish', en: 'switch backdrop to [GameOver_Screen v]' } },
            ],
          },
          { cat: 'control', kind: 'cap', text: { uz: '[barchasini v] to‘xtatish', en: 'stop [all v]' } },
        ],
      },
    ],
  },
];

export interface VariableSpec {
  nameUz: string;
  nameEn: string;
  scope: string;
  startValue: string;
  purpose: string;
}

export const VARIABLE_SPECS: VariableSpec[] = [
  { nameUz: 'Ball', nameEn: 'Score', scope: 'Barcha spraytlar uchun', startValue: '0', purpose: 'Yig‘ilgan yulduzlar hisobi (+1 oddiy, +3 oltin).' },
  { nameUz: 'Vaqt', nameEn: 'Timer', scope: 'Barcha spraytlar uchun', startValue: '45', purpose: 'O‘yin davomiyligi (45 dan 0 gacha kamayadi).' },
  { nameUz: 'Jon', nameEn: 'Lives', scope: 'Barcha spraytlar uchun', startValue: '3', purpose: 'Meteorit tegsa 1 taga kamayadi (0 = Yutqazish).' },
  { nameUz: 'Rekord', nameEn: '☁ HighScore', scope: 'Bulutli yoki global', startValue: '0', purpose: 'Eng yuqori natijani saqlaydi.' },
  { nameUz: 'Bosqich', nameEn: 'Wave', scope: 'Barcha spraytlar uchun', startValue: '1', purpose: '1 → 2 (30s) → 3 (15s) tezlik va fon bosqichi.' },
  { nameUz: 'Kombo', nameEn: 'ComboMult', scope: 'Barcha spraytlar uchun', startValue: '1', purpose: '2s ichida 3 yulduz olinsa x2 ga aylanadi.' },
  { nameUz: 'Tezlik', nameEn: 'SpeedBoost', scope: 'Sariq Mushuk uchun', startValue: '1', purpose: 'Oltin yulduz olinganda 2s ga 1.5 bo‘ladi.' },
  { nameUz: 'QalqonFaol', nameEn: 'ShieldActive', scope: 'Barcha spraytlar uchun', startValue: '0', purpose: '1 bo‘lsa 1 ta meteorit zarbasini qaytaradi.' },
  { nameUz: 'Himoya', nameEn: 'Invuln', scope: 'Sariq Mushuk uchun', startValue: '0', purpose: 'Zarbadan keyingi qisqa miltillash himoyasi.' },
];

export interface PromptTemplate {
  id: string;
  label: string;
  audience: string;
  text: string;
}

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'short-uz',
    label: 'Qisqa prompt (O‘zbekcha)',
    audience: 'O‘quvchilar va tez natija uchun',
    text: 'Scratch’da “Kosmosda sariq mushuk: Yulduz ovchisi” kosmik o‘yin skriptini yoz: mushuk sichqonchaga yoki strelkalarga silliq ergashsin (chap-o‘ng aylanish uslubi), yulduzlarni yig‘ib Ballni oshirsin (+1 oddiy, +3 oltin), meteoritlardan qochsin (Jon = 3, Vaqt = 45). Har 10 ballda meteoritlar tezligi oshsin, ovoz va yorug‘lik effekti bo‘lsin, oxirida G‘alaba yoki Yutqazdingiz ekrani chiqsin. Bloklarni spraytlar bo‘yicha ajratib ber.',
  },
  {
    id: 'full-en',
    label: 'English Prompt (Scratch 3.0)',
    audience: 'Accurate block-by-block export',
    text: 'Create a complete Scratch 3.0 arcade game blueprint called "Yellow Cat in Space: Star Rush". Include: smooth mouse/arrow movement with left-right rotation style, Score/Timer (45s)/Lives (3) variables, cloned stars (normal +1, bonus golden +3 + 2s speed boost), accelerating asteroid clones with brief invulnerability frames on hit, sound effects, combo multiplier (x2 after 3 stars in 2s), shield pickup every 15s, wave backdrop changes, cat scale pop (110% → 100%), high-score tracking, and clean Game Over / Victory / Restart logic. Provide exact block-by-block scripts per sprite.',
  },
];

export const BUILD_CHECKLIST: Array<{ id: string; title: string; detail: string }> = [
  { id: 'c1', title: 'O‘zgaruvchilarni yarating', detail: 'Ball, Vaqt, Jon, Rekord, Bosqich, Kombo, Tezlik, QalqonFaol, Himoya' },
  { id: 'c2', title: '4 ta Xabar (Broadcast) yarating', detail: 'YulduzOlindi, ZarbaTegdi, TezlikOshdi, OyinTugadi' },
  { id: 'c3', title: 'Sariq Mushuk spraytini sozlang', detail: 'Chap-o‘ng aylanish, strelka/sichqoncha harakati, 110% effekt va miltillash' },
  { id: 'c4', title: 'Yulduz klonlarini qo‘shing', detail: 'Oddiy sariq (+1) va oltin libosli (+3 + 2s tezlik) klonlar' },
  { id: 'c5', title: 'Meteorit klonlarini qo‘shing', detail: 'Har 10 ballda tezlashish, aylanish va qalqon tekshiruvi' },
  { id: 'c6', title: 'Qalqon bonus sprayti', detail: 'Har 15 soniyada paydo bo‘lib 1 ta zarbani qaytaradi' },
  { id: 'c7', title: 'Sahna taymeri va natija ekranlari', detail: '45s taymer, 30s/15s fon almashishi, Rekord va Qayta boshlash' },
];

export function formatScriptToText(blocks: ScratchBlockNode[], lang: Lang, indent = 0): string {
  const pad = '  '.repeat(indent);
  const lines: string[] = [];
  for (const b of blocks) {
    lines.push(`${pad}${b.text[lang]}`);
    if (b.children && b.children.length > 0) {
      lines.push(formatScriptToText(b.children, lang, indent + 1));
    }
    if (b.elseText) {
      lines.push(`${pad}${b.elseText[lang]}`);
      if (b.elseChildren && b.elseChildren.length > 0) {
        lines.push(formatScriptToText(b.elseChildren, lang, indent + 1));
      }
    }
    if (b.kind === 'c-block' || b.kind === 'c-else') {
      lines.push(`${pad}${lang === 'uz' ? 'tugash' : 'end'}`);
    }
  }
  return lines.join('\n');
}
