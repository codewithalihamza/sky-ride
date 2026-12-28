type Hair =
  | 'swept'
  | 'braids'
  | 'curls'
  | 'cap'
  | 'topknot'
  | 'bob'
  | 'mohawk'
  | 'beanie'
  | 'puffs'
  | 'quiff';
type Gear = 'pilot' | 'scarf' | 'pack' | 'hood' | 'vest';

interface RiderDesign {
  name: string;
  bio: string;
  cost: number;
  skin: number;
  hair: number;
  jacket: number;
  trim: number;
  cut: Hair;
  gear: Gear;
}

export const RIDERS: readonly RiderDesign[] = [
  {
    name: 'Zephyr',
    bio: 'A test pilot who chases the first light above the clouds.',
    cost: 0,
    skin: 0xdfa477,
    hair: 0x117bc5,
    jacket: 0x193553,
    trim: 0xff8745,
    cut: 'swept',
    gear: 'pilot',
  },
  {
    name: 'Zephyr - Solar',
    bio: 'Zephyr in a sunburst stunt-flight jacket.',
    cost: 120,
    skin: 0xdfa477,
    hair: 0x117bc5,
    jacket: 0xb64c1d,
    trim: 0xffd159,
    cut: 'swept',
    gear: 'pilot',
  },
  {
    name: 'Zephyr - Violet',
    bio: 'Zephyr in the twilight demonstration colors.',
    cost: 180,
    skin: 0xdfa477,
    hair: 0x117bc5,
    jacket: 0x6535a4,
    trim: 0x8effe5,
    cut: 'swept',
    gear: 'pilot',
  },
  {
    name: 'Aster',
    bio: 'A canopy ranger who can navigate by the sound of falling water.',
    cost: 240,
    skin: 0xa96043,
    hair: 0x292036,
    jacket: 0x257866,
    trim: 0xffbc58,
    cut: 'braids',
    gear: 'pack',
  },
  {
    name: 'Aster - Aurora',
    bio: 'Aster in an embroidered festival jacket.',
    cost: 320,
    skin: 0xa96043,
    hair: 0x292036,
    jacket: 0xa23e71,
    trim: 0x7af5ef,
    cut: 'braids',
    gear: 'pack',
  },
  {
    name: 'Pip',
    bio: 'A rooftop mechanic with a pocket full of spare bolts.',
    cost: 350,
    skin: 0xf5b891,
    hair: 0xa34c26,
    jacket: 0xd56b3e,
    trim: 0xf9e1a0,
    cut: 'curls',
    gear: 'vest',
  },
  {
    name: 'Mako',
    bio: 'A river courier who memorizes every bridge on the route.',
    cost: 375,
    skin: 0xc4885f,
    hair: 0x242b43,
    jacket: 0x247698,
    trim: 0xcaf063,
    cut: 'cap',
    gear: 'pack',
  },
  {
    name: 'Saffron',
    bio: 'A dune guide who reads the wind before each jump.',
    cost: 400,
    skin: 0xae6840,
    hair: 0x301c25,
    jacket: 0xc37229,
    trim: 0xffdc86,
    cut: 'topknot',
    gear: 'scarf',
  },
  {
    name: 'Nori',
    bio: 'A botanical illustrator collecting stories from the jungle.',
    cost: 425,
    skin: 0xf0ad83,
    hair: 0x22454b,
    jacket: 0x3b925a,
    trim: 0xffdb53,
    cut: 'bob',
    gear: 'pack',
  },
  {
    name: 'Vex',
    bio: 'A night-race DJ who takes corners on the downbeat.',
    cost: 450,
    skin: 0x864d37,
    hair: 0xdc4b8e,
    jacket: 0x533f91,
    trim: 0x68f8ed,
    cut: 'mohawk',
    gear: 'vest',
  },
  {
    name: 'Koa',
    bio: 'A mountain rescue rookie who never misses a radio check.',
    cost: 475,
    skin: 0xe3a275,
    hair: 0x41364b,
    jacket: 0x3b568e,
    trim: 0xff754e,
    cut: 'beanie',
    gear: 'hood',
  },
  {
    name: 'Luma',
    bio: 'A cloud cartographer who marks trails with little brass stars.',
    cost: 500,
    skin: 0x94553f,
    hair: 0x342441,
    jacket: 0x873965,
    trim: 0xffd483,
    cut: 'puffs',
    gear: 'scarf',
  },
  {
    name: 'Finch',
    bio: 'An air-show announcer who would rather be out on the course.',
    cost: 525,
    skin: 0xe4af83,
    hair: 0xcc852e,
    jacket: 0x318786,
    trim: 0xf9ece5,
    cut: 'quiff',
    gear: 'pilot',
  },
];
export const CHARACTER_COSTS = RIDERS.map((rider) => rider.cost);
export const CHARACTER_NAMES = RIDERS.map((rider) => rider.name);
