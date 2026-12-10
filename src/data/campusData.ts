export type CategoryId = 'adm' | 'dep' | 'hal' | 'stu';

export interface FloorInfo {
  floor: number;
  label: string;
  shortLabel: string;
  note?: string;
}

export interface CampusLocation {
  id: string;
  name: string;
  floor: number;
  category: CategoryId;
  description: string;
  /** 3D position relative to building center (X: West- to East+, Z: North- to South+) */
  pos: { x: number; z: number };
  wing: 'North' | 'South' | 'East' | 'West' | 'Courtyard' | 'Entrance';
}

export interface CampusFacility {
  id: string;
  title: string;
  description: string;
  tag: string;
}

export interface RouteStep {
  iconType: 'start' | 'walk' | 'lift' | 'stairs' | 'tip' | 'arrive';
  text: string;
}

export interface ComputedRoute {
  from: CampusLocation;
  to: CampusLocation;
  preferLift: boolean;
  sameLocation: boolean;
  floorDelta: number;
  direction: 'up' | 'down' | 'same';
  minutes: number;
  summary: string;
  meta: string;
  loFloor: number;
  hiFloor: number;
  steps: RouteStep[];
}

export const CAMPUS_INFO = {
  name: 'Bangalore Institute of Technology',
  shortName: 'BIT Campus Navigator',
  address: 'K.R. Road, V.V. Puram, Bengaluru 560004',
  highlights: [
    'Est. 1979',
    'Autonomous since 2023',
    'VTU affiliated',
    '≈ 5.3 acres',
    'NBA & NAAC accredited',
  ],
  coordinates: {
    lat: 12.9551694,
    lng: 77.5742917,
  },
  mapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=12.9551694,77.5742917',
  mapsSearchUrl:
    'https://www.google.com/maps/search/?api=1&query=12.9551694,77.5742917',
  disclaimer:
    'Public college listings sometimes disagree (for example on campus area and hostel locations), so only details that appear consistently are shown. Floor allocations come from a BIT campus tour and can change. Times are walking estimates. Confirm with the registration desk near the main entrance.',
};

export const CATEGORIES: Record<CategoryId, string> = {
  adm: 'Admin & services',
  dep: 'Departments',
  hal: 'Halls & training',
  stu: 'Student life',
};

export const floorName = (f: number): string => {
  if (f === 0) return 'Ground floor';
  if (f === 1) return '1st floor';
  if (f === 2) return '2nd floor';
  if (f === 3) return '3rd floor';
  return `${f}th floor`;
};

export const FLOORS: FloorInfo[] = [
  { floor: 0, label: 'Ground floor', shortLabel: 'G', note: 'Also has some laboratories and staff rooms.' },
  { floor: 1, label: '1st floor', shortLabel: '1', note: 'Some staff rooms may be on other floors due to space.' },
  { floor: 2, label: '2nd floor', shortLabel: '2' },
  { floor: 3, label: '3rd floor', shortLabel: '3' },
  { floor: 4, label: '4th floor', shortLabel: '4' },
  { floor: 5, label: '5th floor', shortLabel: '5' },
  { floor: 6, label: '6th floor', shortLabel: '6' },
  { floor: 7, label: '7th floor', shortLabel: '7' },
];

/**
 * Architectural coordinates for the 8-story rectangular courtyard building:
 * - Outer footprint: X in [-20.5, 20.5], Z in [-16.5, 16.5]
 * - Central open Quadrangle: X in [-10.5, 10.5], Z in [-7.5, 7.5]
 * - Corridor ring: width 2.4 around courtyard
 * - Lift & Staircase Core Tower: North-East courtyard junction at (7.8, -5.6)
 */
export const LIFT_CORE_POS = { x: 8.6, z: -5.8 };
export const STAIR_CORE_POS = { x: -11.4, z: 8.6 };

export const LOCATIONS: CampusLocation[] = [
  {
    id: 'entry',
    name: 'Main Entrance',
    floor: 0,
    category: 'adm',
    description: 'Main entry to the BIT building.',
    pos: { x: 0, z: 16.2 },
    wing: 'Entrance',
  },
  {
    id: 'reg',
    name: 'Registration & Information Desk',
    floor: 0,
    category: 'adm',
    description: 'Near the entrance. Gives visitors directions to floors and facilities.',
    pos: { x: -4.8, z: 12.6 },
    wing: 'South',
  },
  {
    id: 'quad',
    name: 'Quadrangle',
    floor: 0,
    category: 'stu',
    description: 'Central open area for fests, cultural events and student activities.',
    pos: { x: 0, z: 0 },
    wing: 'Courtyard',
  },
  {
    id: 'lib',
    name: 'Library',
    floor: 0,
    category: 'stu',
    description: 'Book-borrowing library on the ground floor.',
    pos: { x: -16.4, z: 1.5 },
    wing: 'West',
  },
  {
    id: 'dlib',
    name: 'Digital Library',
    floor: 0,
    category: 'stu',
    description: 'Digital library with 26 computers.',
    pos: { x: -16.4, z: -8.0 },
    wing: 'West',
  },
  {
    id: 'sport',
    name: 'Sports & Physical Education Centre',
    floor: 0,
    category: 'stu',
    description: 'Table tennis, chess, carrom and other indoor games.',
    pos: { x: 16.4, z: 0 },
    wing: 'East',
  },
  {
    id: 'can',
    name: 'BIT Canteen',
    floor: 0,
    category: 'stu',
    description: 'Canteen near the main gate. More food options are within or near the campus.',
    pos: { x: 14.5, z: 13.4 },
    wing: 'South',
  },
  {
    id: 'civil',
    name: 'Civil Engineering Dept (Staff Room)',
    floor: 1,
    category: 'dep',
    description: 'Civil Engineering staff room, with classrooms and other academic spaces.',
    pos: { x: -16.4, z: 3.0 },
    wing: 'West',
  },
  {
    id: 'fyc',
    name: 'First-Year Classrooms',
    floor: 2,
    category: 'dep',
    description: 'Classrooms for first-year students.',
    pos: { x: -16.4, z: -2.0 },
    wing: 'West',
  },
  {
    id: 'tpc',
    name: 'Training & Placement Centre',
    floor: 2,
    category: 'hal',
    description: 'Training and placement activities.',
    pos: { x: -3.5, z: -13.2 },
    wing: 'North',
  },
  {
    id: 'sem',
    name: 'Seminar Hall',
    floor: 2,
    category: 'hal',
    description: 'Main seminar hall.',
    pos: { x: 16.4, z: 1.5 },
    wing: 'East',
  },
  {
    id: 'trh',
    name: 'Training Hall',
    floor: 2,
    category: 'hal',
    description: 'Training hall.',
    pos: { x: 0, z: 13.2 },
    wing: 'South',
  },
  {
    id: 'conf',
    name: 'Conference Rooms (2)',
    floor: 2,
    category: 'hal',
    description: 'Two conference rooms used for interviews and placement activities.',
    pos: { x: 8.5, z: -13.2 },
    wing: 'North',
  },
  {
    id: 'math',
    name: 'Dept of Mathematics',
    floor: 3,
    category: 'dep',
    description: 'Mathematics department and classrooms.',
    pos: { x: -16.4, z: 2.5 },
    wing: 'West',
  },
  {
    id: 'chem',
    name: 'Dept of Chemistry',
    floor: 3,
    category: 'dep',
    description: 'Chemistry department and classrooms.',
    pos: { x: 16.4, z: -2.5 },
    wing: 'East',
  },
  {
    id: 'ece',
    name: 'Electronics & Communication (ECE)',
    floor: 4,
    category: 'dep',
    description: 'ECE department, classes and laboratories.',
    pos: { x: -16.4, z: 0 },
    wing: 'West',
  },
  {
    id: 'eee',
    name: 'Electrical & Electronics (EEE)',
    floor: 4,
    category: 'dep',
    description: 'EEE department, electrical classes and laboratories.',
    pos: { x: 16.4, z: 0 },
    wing: 'East',
  },
  {
    id: 'cse',
    name: 'Computer Science & Engg (CSE)',
    floor: 5,
    category: 'dep',
    description: 'CSE department and computer science laboratories.',
    pos: { x: 0, z: -13.2 },
    wing: 'North',
  },
  {
    id: 'ise',
    name: 'Information Science & Engg (ISE)',
    floor: 6,
    category: 'dep',
    description: 'ISE department, classrooms and facilities.',
    pos: { x: -16.4, z: 0 },
    wing: 'West',
  },
  {
    id: 'mca',
    name: 'MCA Department',
    floor: 6,
    category: 'dep',
    description: 'Master of Computer Applications classrooms and facilities.',
    pos: { x: 0, z: 13.2 },
    wing: 'South',
  },
  {
    id: 'aiml',
    name: 'AI & Machine Learning (AI/ML)',
    floor: 7,
    category: 'dep',
    description: 'AI/ML department, classrooms and laboratories.',
    pos: { x: 0, z: -13.2 },
    wing: 'North',
  },
  {
    id: 'cssp',
    name: 'Computer Science Specialization',
    floor: 7,
    category: 'dep',
    description: 'Computer science specialization classes and labs.',
    pos: { x: -16.4, z: 0 },
    wing: 'West',
  },
  {
    id: 'rob',
    name: 'Robotics',
    floor: 7,
    category: 'dep',
    description: 'Robotics laboratories and classes.',
    pos: { x: 16.4, z: 0 },
    wing: 'East',
  },
  {
    id: 'aisem',
    name: 'AI/ML Seminar Hall',
    floor: 7,
    category: 'hal',
    description: 'Seminar hall for the AI/ML department.',
    pos: { x: 0, z: 13.2 },
    wing: 'South',
  },
];

export const LOCATION_MAP: Record<string, CampusLocation> = Object.fromEntries(
  LOCATIONS.map((loc) => [loc.id, loc])
);

export const FACILITIES: CampusFacility[] = [
  {
    id: 'hostels',
    title: 'Hostels',
    tag: 'Residential',
    description:
      'Separate boys’ and girls’ hostels with mess. Listings differ on how far each is from the main building.',
  },
  {
    id: 'auditorium',
    title: 'Auditorium & seminar halls',
    tag: 'Events & Talks',
    description: 'Used for fests, talks and TEDx events.',
  },
  {
    id: 'health',
    title: 'Health centre',
    tag: 'Medical',
    description: 'Medical facility on campus.',
  },
  {
    id: 'coop',
    title: 'Employees’ co-operative society',
    tag: 'Supplies',
    description: 'Stationery and textbooks at discounted prices.',
  },
  {
    id: 'bank',
    title: 'Bank, ATM & Xerox centre',
    tag: 'Campus Services',
    description: 'On campus, plus parking space.',
  },
  {
    id: 'manthan',
    title: 'Manthan',
    tag: 'Annual Fest',
    description: 'Annual college fest, held after the first semester.',
  },
];

export function computeRoute(
  fromId: string,
  toId: string,
  preferLift: boolean
): ComputedRoute {
  const from = LOCATION_MAP[fromId] ?? LOCATIONS[0];
  const to = LOCATION_MAP[toId] ?? LOCATIONS.find((l) => l.id === 'cse') ?? LOCATIONS[0];

  if (from.id === to.id) {
    return {
      from,
      to,
      preferLift,
      sameLocation: true,
      floorDelta: 0,
      direction: 'same',
      minutes: 0,
      summary: 'You are already here.',
      meta: `${floorName(from.floor)} · ${from.wing}`,
      loFloor: from.floor,
      hiFloor: from.floor,
      steps: [{ iconType: 'arrive', text: `You are at ${from.name}.` }],
    };
  }

  const loFloor = Math.min(from.floor, to.floor);
  const hiFloor = Math.max(from.floor, to.floor);
  const k = hiFloor - loFloor;
  const up = to.floor > from.floor;
  const how = preferLift ? 'lift' : 'stairs or lift';
  const steps: RouteStep[] = [];

  if (k === 0) {
    steps.push({ iconType: 'start', text: `Start at ${from.name}.` });
    steps.push({ iconType: 'walk', text: `Walk along the corridor to ${to.name}.` });
    if (from.floor === 0 && to.floor > 0 && from.id !== 'reg') {
      steps.push({
        iconType: 'tip',
        text: 'Unsure? Ask at the Registration Desk near the main entrance.',
      });
    }
    steps.push({ iconType: 'arrive', text: `You have arrived at ${to.name}.` });

    return {
      from,
      to,
      preferLift,
      sameLocation: false,
      floorDelta: 0,
      direction: 'same',
      minutes: 1,
      summary: 'Same floor · about 1 min',
      meta: `${floorName(from.floor)} · no stairs needed`,
      loFloor,
      hiFloor,
      steps,
    };
  }

  const minutes = Math.max(1, Math.round((2 + k * (preferLift ? 1.8 : 1.3)) / 2));

  steps.push({
    iconType: 'start',
    text: `Start at ${from.name} (${floorName(from.floor)}).`,
  });
  steps.push({
    iconType: 'walk',
    text:
      from.id === 'entry'
        ? `Head inside and find the ${how}.`
        : from.floor === 0
        ? `Walk to the lobby with the ${how}.`
        : `Walk to the nearest ${how} on this floor.`,
  });
  steps.push({
    iconType: preferLift ? 'lift' : 'stairs',
    text: `Take the ${how} ${up ? 'up' : 'down'} ${k} floor${k > 1 ? 's' : ''} to the ${floorName(to.floor)}.`,
  });
  steps.push({
    iconType: 'walk',
    text: `Follow the corridor to ${to.name}.`,
  });

  if (from.floor === 0 && to.floor > 0 && from.id !== 'reg') {
    steps.push({
      iconType: 'tip',
      text: 'Unsure? Ask at the Registration Desk near the main entrance.',
    });
  }

  steps.push({ iconType: 'arrive', text: `You have arrived at ${to.name}.` });

  return {
    from,
    to,
    preferLift,
    sameLocation: false,
    floorDelta: k,
    direction: up ? 'up' : 'down',
    minutes,
    summary: `${k} floor${k > 1 ? 's' : ''} ${up ? 'up' : 'down'} · about ${minutes} min`,
    meta: `${floorName(from.floor)} → ${floorName(to.floor)} · ${
      preferLift ? 'lift route' : 'stairs or lift'
    }`,
    loFloor,
    hiFloor,
    steps,
  };
}
