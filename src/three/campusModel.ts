import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  ComputedRoute,
  LIFT_CORE_POS,
  LOCATIONS,
  STAIR_CORE_POS,
} from '../data/campusData';
import {
  createContactShadowTexture,
  createCorridorMarbleTexture,
  createCourtyardPaverTexture,
  createInteriorWallFacadeTexture,
  createOuterFacadeTexture,
  createSignboardTexture,
} from './proceduralTextures';

export const FLOOR_HEIGHT = 3.2;
export const EXPLODE_OFFSET = 2.5;

// Architectural bounds
const COURTYARD_HALF_X = 10.5;
const COURTYARD_HALF_Z = 7.5;
const CORRIDOR_HALF_X = 12.9;
const CORRIDOR_HALF_Z = 9.9;
const OUTER_HALF_X = 20.5;
const OUTER_HALF_Z = 16.5;

export interface FloorVisualRef {
  floor: number;
  group: THREE.Group;
  parapetMat: THREE.MeshStandardMaterial;
  slabAccentMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
}

export interface LocationMarkerRef {
  id: string;
  floor: number;
  group: THREE.Group;
  orbMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  localPos: THREE.Vector3;
}

export interface CampusSceneHandles {
  root: THREE.Group;
  floorRefs: FloorVisualRef[];
  locationRefs: Map<string, LocationMarkerRef>;
  raycastTargets: THREE.Object3D[];
  routeGroup: THREE.Group;
  travelerMesh: THREE.Mesh;
  routeCurve: THREE.CatmullRomCurve3 | null;
  updateFloorHighlights: (
    route: ComputedRoute | null,
    focusedFloor: number | null,
    hoveredFloor: number | null
  ) => void;
  updateRouteGeometry: (route: ComputedRoute | null, explode: number) => void;
  updateFloorExplode: (explode: number, focusedFloor: number | null) => void;
  dispose: () => void;
}

function createPalmPlantGeometries() {
  // Terracotta/dark pot
  const potGeo = new THREE.CylinderGeometry(0.24, 0.17, 0.36, 10);
  potGeo.translate(0, 0.18, 0);

  // Multi-frond fan canopy
  const fronds: THREE.BufferGeometry[] = [];
  const angles = [0, 1.05, 2.1, 3.15, 4.2, 5.25];
  angles.forEach((ang, idx) => {
    const blade = new THREE.ConeGeometry(0.16, 0.72, 4);
    blade.scale(1, 1, 0.25);
    blade.translate(0, 0.36, 0);
    blade.rotateX(0.55 + (idx % 2) * 0.18);
    blade.rotateY(ang);
    blade.translate(0, 0.32, 0);
    fronds.push(blade);
  });

  const mergedFronds = mergeGeometries(fronds, false);
  fronds.forEach((f) => f.dispose());
  return { potGeo, frondsGeo: mergedFronds };
}

function createCourtyardTreeGeometries() {
  const trunk = new THREE.CylinderGeometry(0.22, 0.34, 3.4, 8);
  trunk.translate(0, 1.7, 0);

  const c1 = new THREE.IcosahedronGeometry(1.75, 1);
  c1.scale(1.1, 0.8, 1.1);
  c1.translate(0, 4.0, 0);

  const c2 = new THREE.IcosahedronGeometry(1.3, 1);
  c2.translate(0.65, 4.7, 0.45);

  const c3 = new THREE.IcosahedronGeometry(1.2, 1);
  c3.translate(-0.6, 4.5, -0.4);

  const canopy = mergeGeometries([c1, c2, c3], false);
  c1.dispose();
  c2.dispose();
  c3.dispose();
  return { trunkGeo: trunk, canopyGeo: canopy };
}

export function buildBITCampusModel(maxAnisotropy: number): CampusSceneHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const root = new THREE.Group();

  // Procedural Textures
  const marbleTex = track(createCorridorMarbleTexture(maxAnisotropy));
  const innerWallTex = track(createInteriorWallFacadeTexture(maxAnisotropy));
  const outerWallTex = track(createOuterFacadeTexture(maxAnisotropy));
  const courtyardTex = track(createCourtyardPaverTexture(maxAnisotropy));
  const contactShadowTex = track(createContactShadowTexture());

  const gateSignTex = track(
    createSignboardTexture('BANGALORE INSTITUTE OF TECHNOLOGY', 'K.R. ROAD · EST. 1979', maxAnisotropy)
  );
  const deptSignTextures = [
    track(
      createSignboardTexture(
        'DEPARTMENT OF ELECTRONICS &',
        'INSTRUMENTATION / ECE & EEE',
        maxAnisotropy
      )
    ),
    track(
      createSignboardTexture(
        'DEPARTMENT OF COMPUTER SCIENCE',
        '& ENGINEERING (CSE)',
        maxAnisotropy
      )
    ),
    track(
      createSignboardTexture(
        'DEPT OF AI & MACHINE LEARNING',
        'INNOVATION & ROBOTICS',
        maxAnisotropy
      )
    ),
  ];

  // Shared Architectural Materials (calibrated roughness/metalness contrast)
  const marbleMat = track(
    new THREE.MeshStandardMaterial({
      map: marbleTex,
      roughness: 0.25,
      metalness: 0.05,
    })
  );
  const innerWallMat = track(
    new THREE.MeshStandardMaterial({
      map: innerWallTex,
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const outerWallMat = track(
    new THREE.MeshStandardMaterial({
      map: outerWallTex,
      roughness: 0.68,
      metalness: 0.04,
    })
  );
  const roofSlabMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd8d3c8,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const steelRailingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdce2ea,
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  const liftCoreBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xb6c7dd, // Signature blue-grey tower from image_abd2b3a9.png
      roughness: 0.65,
      metalness: 0.04,
    })
  );
  const yellowPillarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3b93d, // Signature yellow vertical columns from image_abd2b3a9.png
      roughness: 0.52,
      metalness: 0.06,
    })
  );
  const creamSoffitMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe7dfc8,
      roughness: 0.75,
      metalness: 0.02,
    })
  );
  const potMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a2421,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const palmFrondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b8c3e,
      roughness: 0.58,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );

  // =========================================================================
  // 1. CAMPUS GROUNDS, K.R. ROAD & QUADRANGLE (Grounded at Y = 0)
  // =========================================================================
  const siteGroup = new THREE.Group();
  root.add(siteGroup);

  // Extended campus terrain (blends with horizon fog)
  const terrainGeo = track(new THREE.PlaneGeometry(240, 240));
  terrainGeo.rotateX(-Math.PI / 2);
  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdfe4dc,
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.y = -0.06;
  terrainMesh.receiveShadow = true;
  siteGroup.add(terrainMesh);

  // Campus campus plinth / paved apron
  const plinthGeo = track(new THREE.BoxGeometry(52, 0.16, 44));
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9c3b6,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.set(0, -0.02, 1.5);
  plinthMesh.receiveShadow = true;
  siteGroup.add(plinthMesh);

  // Contact shadow grounding directly under main building
  const contactGeo = track(new THREE.PlaneGeometry(49, 41));
  contactGeo.rotateX(-Math.PI / 2);
  const contactMat = track(
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.position.set(0, 0.065, 0);
  siteGroup.add(contactShadow);

  // Central Quadrangle courtyard floor (Y = 0.08 to avoid coplanar Z-fighting)
  const quadGeo = track(new THREE.PlaneGeometry(COURTYARD_HALF_X * 2, COURTYARD_HALF_Z * 2));
  quadGeo.rotateX(-Math.PI / 2);
  const quadMat = track(
    new THREE.MeshStandardMaterial({
      map: courtyardTex,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const quadMesh = new THREE.Mesh(quadGeo, quadMat);
  quadMesh.position.y = 0.08;
  quadMesh.receiveShadow = true;
  siteGroup.add(quadMesh);

  // K.R. Road along South side (Z = +29)
  const roadGeo = track(new THREE.PlaneGeometry(180, 9.5));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, -0.01, 28.5);
  roadMesh.receiveShadow = true;
  siteGroup.add(roadMesh);

  // Road centerline dashes
  const dashGeo = track(new THREE.PlaneGeometry(3.2, 0.25));
  dashGeo.rotateX(-Math.PI / 2);
  const dashMat = track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }));
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, 16);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    dummy.position.set(-60 + i * 8, 0.01, 28.5);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    dashInst.setMatrixAt(i, dummy.matrix);
  }
  dashInst.instanceMatrix.needsUpdate = true;
  dashInst.computeBoundingSphere();
  siteGroup.add(dashInst);

  // BIT Main Gate & Entrance Canopy Plaza on K.R. Road side
  const gateGroup = new THREE.Group();
  const gatePillarGeo = track(new THREE.BoxGeometry(0.9, 4.2, 0.9));
  const leftGatePillar = new THREE.Mesh(gatePillarGeo, creamSoffitMat);
  leftGatePillar.position.set(-4.2, 2.1, 22.8);
  leftGatePillar.castShadow = true;
  const rightGatePillar = new THREE.Mesh(gatePillarGeo, creamSoffitMat);
  rightGatePillar.position.set(4.2, 2.1, 22.8);
  rightGatePillar.castShadow = true;

  const gateLintGeo = track(new THREE.BoxGeometry(9.6, 1.3, 0.8));
  const gateLint = new THREE.Mesh(gateLintGeo, creamSoffitMat);
  gateLint.position.set(0, 4.35, 22.8);
  gateLint.castShadow = true;

  const gateSignGeo = track(new THREE.PlaneGeometry(8.6, 1.0));
  const gateSignMat = track(
    new THREE.MeshStandardMaterial({
      map: gateSignTex,
      roughness: 0.4,
      metalness: 0.1,
    })
  );
  const gateSignFront = new THREE.Mesh(gateSignGeo, gateSignMat);
  gateSignFront.position.set(0, 4.35, 23.22);
  const gateSignBack = new THREE.Mesh(gateSignGeo, gateSignMat);
  gateSignBack.rotation.y = Math.PI;
  gateSignBack.position.set(0, 4.35, 22.38);

  gateGroup.add(leftGatePillar, rightGatePillar, gateLint, gateSignFront, gateSignBack);
  siteGroup.add(gateGroup);

  // Subtle surrounding campus auxiliary pavilions (Auditorium / Canteen Annex / Lawn)
  const lawnGeo = track(new THREE.BoxGeometry(11.5, 0.12, 8.5));
  const lawnMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x779e65,
      roughness: 0.92,
    })
  );
  const westLawn = new THREE.Mesh(lawnGeo, lawnMat);
  westLawn.position.set(-28.5, 0.04, 10.5);
  westLawn.receiveShadow = true;
  const eastLawn = new THREE.Mesh(lawnGeo, lawnMat);
  eastLawn.position.set(28.5, 0.04, 10.5);
  eastLawn.receiveShadow = true;
  siteGroup.add(westLawn, eastLawn);

  // Outdoor perimeter trees via InstancedMesh (varied scale + color tint)
  const { trunkGeo, canopyGeo } = createCourtyardTreeGeometries();
  track(trunkGeo);
  track(canopyGeo);
  const treeCoords: Array<[number, number]> = [
    [-26, -15],
    [-27, -4],
    [-27, 6],
    [-25, 19],
    [26, -15],
    [27, -4],
    [27, 6],
    [25, 19],
    [-16, 22.5],
    [16, 22.5],
    [-14, -22],
    [0, -23],
    [14, -22],
    [-7.5, -4.5], // Courtyard shade accents
    [7.5, 4.8],
  ];
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.9 }));
  const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 }));
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  trunkInst.castShadow = true;
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;

  const treeColor = new THREE.Color();
  treeCoords.forEach(([tx, tz], i) => {
    const isCourtyard = Math.abs(tx) < 10 && Math.abs(tz) < 7;
    const scale = isCourtyard ? 0.52 : 0.85 + ((i * 19) % 30) / 100;
    dummy.position.set(tx, 0.06, tz);
    dummy.rotation.set(0, (i * 1.1) % (Math.PI * 2), 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setMatrixAt(i, dummy.matrix);

    const shade = 0.88 + ((i * 13) % 24) / 100;
    treeColor.setRGB(0.28 * shade, 0.56 * shade, 0.29 * shade);
    canopyInst.setColorAt(i, treeColor);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  siteGroup.add(trunkInst, canopyInst);

  // =========================================================================
  // 2. 8-STORY COURTYARD BUILDING (Floors 0..7 as independent groups)
  // =========================================================================
  const buildingGroup = new THREE.Group();
  root.add(buildingGroup);

  const floorRefs: FloorVisualRef[] = [];
  const raycastTargets: THREE.Object3D[] = [];
  const { potGeo, frondsGeo } = createPalmPlantGeometries();
  track(potGeo);
  track(frondsGeo);

  // Pre-build reusable railing segment geometries per side
  const railHeight = 0.55;
  const parapetHeight = 0.92;
  const slabThickness = 0.24;

  // Helper to build stainless steel railing along a line segment
  const buildRailingStrip = (length: number): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    // Top & mid horizontal bars
    [0.52, 0.28].forEach((ry) => {
      const bar = new THREE.CylinderGeometry(0.032, 0.032, length, 6);
      bar.rotateZ(Math.PI / 2);
      bar.translate(0, ry, 0);
      parts.push(bar);
    });
    // Vertical posts
    const count = Math.max(2, Math.floor(length / 2.2));
    for (let i = 0; i <= count; i++) {
      const px = -length / 2 + (i / count) * length;
      const post = new THREE.CylinderGeometry(0.028, 0.028, railHeight, 6);
      post.translate(px, railHeight / 2, 0);
      parts.push(post);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
  };

  const railEWGeo = track(buildRailingStrip(COURTYARD_HALF_X * 2));
  const railNSGeo = track(buildRailingStrip(COURTYARD_HALF_Z * 2));

  // Shared wing geometries
  const wingNorthSouthW = OUTER_HALF_X * 2;
  const wingNorthSouthD = OUTER_HALF_Z - CORRIDOR_HALF_Z; // 6.6
  const wingEastWestW = OUTER_HALF_X - CORRIDOR_HALF_X; // 7.6
  const wingEastWestD = CORRIDOR_HALF_Z * 2; // 19.8

  const wingNSGeo = track(
    new THREE.BoxGeometry(wingNorthSouthW, FLOOR_HEIGHT - slabThickness, wingNorthSouthD)
  );
  const wingEWGeo = track(
    new THREE.BoxGeometry(wingEastWestW, FLOOR_HEIGHT - slabThickness, wingEastWestD)
  );
  // Ground floor South wing split into two halves around the Main Entrance portico!
  const groundSouthHalfW = (wingNorthSouthW - 7.6) / 2;
  const groundSouthHalfGeo = track(
    new THREE.BoxGeometry(groundSouthHalfW, FLOOR_HEIGHT - slabThickness, wingNorthSouthD)
  );

  // Corridor ring slab pieces (North, South, East, West)
  const corrNSGeo = track(
    new THREE.BoxGeometry(CORRIDOR_HALF_X * 2, slabThickness, CORRIDOR_HALF_Z - COURTYARD_HALF_Z)
  );
  const corrEWGeo = track(
    new THREE.BoxGeometry(CORRIDOR_HALF_X - COURTYARD_HALF_X, slabThickness, COURTYARD_HALF_Z * 2)
  );

  // Parapet wall geometries (North, South, East, West)
  const parapetNSGeo = track(new THREE.BoxGeometry(COURTYARD_HALF_X * 2 + 0.24, parapetHeight, 0.24));
  const parapetEWGeo = track(new THREE.BoxGeometry(0.24, parapetHeight, COURTYARD_HALF_Z * 2 + 0.24));

  // Lift & Staircase Core Tower (Blue-grey projecting corner at NE courtyard)
  const liftBoxGeo = track(new THREE.BoxGeometry(4.4, FLOOR_HEIGHT, 4.4));
  const liftParapetGeo = track(new THREE.BoxGeometry(4.6, parapetHeight + 0.2, 4.6));
  const yellowColGeo = track(new THREE.BoxGeometry(0.42, FLOOR_HEIGHT, 0.42));

  // Palm positions along each floor's atrium corridor edge
  const palmSpots: Array<[number, number]> = [
    [-8.5, 7.9],
    [-4.5, 7.9],
    [0, 7.9],
    [4.5, 7.9],
    [8.5, 7.9],
    [-8.5, -7.9],
    [-4.5, -7.9],
    [0, -7.9],
    [-10.9, -4.5],
    [-10.9, 0],
    [-10.9, 4.5],
    [10.9, 1.5],
    [10.9, 5.0],
  ];

  // Floor hit proxy geometry (invisible slab for fast clicking/hovering)
  const hitSlabGeo = track(new THREE.BoxGeometry(OUTER_HALF_X * 2 + 0.5, FLOOR_HEIGHT, OUTER_HALF_Z * 2 + 0.5));

  for (let f = 0; f <= 7; f++) {
    const floorGroup = new THREE.Group();
    floorGroup.position.y = f * FLOOR_HEIGHT;
    buildingGroup.add(floorGroup);

    // Distinct per-floor pastel sage-green parapet material so individual floors can highlight
    const parapetMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xc8dbb7, // Signature pastel mint-green from image_abd2b3a9.png
        roughness: 0.68,
        metalness: 0.03,
      })
    );
    const slabAccentMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xded9cc,
        roughness: 0.72,
        metalness: 0.02,
      })
    );

    // 4 Wing structural blocks (North, South, East, West)
    const wingY = (FLOOR_HEIGHT - slabThickness) / 2 + slabThickness;
    const northZ = -(CORRIDOR_HALF_Z + wingNorthSouthD / 2);
    const southZ = CORRIDOR_HALF_Z + wingNorthSouthD / 2;
    const westX = -(CORRIDOR_HALF_X + wingEastWestW / 2);
    const eastX = CORRIDOR_HALF_X + wingEastWestW / 2;

    const wingMats = [
      outerWallMat,
      outerWallMat,
      roofSlabMat,
      creamSoffitMat,
      innerWallMat,
      outerWallMat,
    ];
    const northWing = new THREE.Mesh(wingNSGeo, [
      outerWallMat,
      outerWallMat,
      roofSlabMat,
      creamSoffitMat,
      innerWallMat,
      outerWallMat,
    ]);
    northWing.position.set(0, wingY, northZ);
    northWing.castShadow = true;
    northWing.receiveShadow = true;
    floorGroup.add(northWing);

    if (f === 0) {
      // Ground floor South wing split for grand Main Entrance lobby!
      const swLeft = new THREE.Mesh(groundSouthHalfGeo, wingMats);
      swLeft.position.set(-(3.8 + groundSouthHalfW / 2), wingY, southZ);
      swLeft.castShadow = true;
      swLeft.receiveShadow = true;

      const swRight = new THREE.Mesh(groundSouthHalfGeo, wingMats);
      swRight.position.set(3.8 + groundSouthHalfW / 2, wingY, southZ);
      swRight.castShadow = true;
      swRight.receiveShadow = true;

      // Entrance Canopy Portico
      const canopyGeo = track(new THREE.BoxGeometry(8.4, 0.35, 3.6));
      const canopy = new THREE.Mesh(canopyGeo, creamSoffitMat);
      canopy.position.set(0, 3.05, OUTER_HALF_Z + 1.6);
      canopy.castShadow = true;

      const colGeo = track(new THREE.CylinderGeometry(0.24, 0.28, 3.0, 12));
      const colL = new THREE.Mesh(colGeo, creamSoffitMat);
      colL.position.set(-3.4, 1.5, OUTER_HALF_Z + 2.8);
      colL.castShadow = true;
      const colR = new THREE.Mesh(colGeo, creamSoffitMat);
      colR.position.set(3.4, 1.5, OUTER_HALF_Z + 2.8);
      colR.castShadow = true;

      floorGroup.add(swLeft, swRight, canopy, colL, colR);
    } else {
      const southWing = new THREE.Mesh(wingNSGeo, [
        outerWallMat,
        outerWallMat,
        roofSlabMat,
        creamSoffitMat,
        outerWallMat,
        innerWallMat,
      ]);
      southWing.position.set(0, wingY, southZ);
      southWing.castShadow = true;
      southWing.receiveShadow = true;
      floorGroup.add(southWing);
    }

    const westWing = new THREE.Mesh(wingEWGeo, [
      innerWallMat,
      outerWallMat,
      roofSlabMat,
      creamSoffitMat,
      outerWallMat,
      outerWallMat,
    ]);
    westWing.position.set(westX, wingY, 0);
    westWing.castShadow = true;
    westWing.receiveShadow = true;

    const eastWing = new THREE.Mesh(wingEWGeo, [
      outerWallMat,
      innerWallMat,
      roofSlabMat,
      creamSoffitMat,
      outerWallMat,
      outerWallMat,
    ]);
    eastWing.position.set(eastX, wingY, 0);
    eastWing.castShadow = true;
    eastWing.receiveShadow = true;

    floorGroup.add(westWing, eastWing);

    // Corridor Marble Floor Ring
    const corrY = slabThickness / 2 + 0.02;
    const corrN = new THREE.Mesh(corrNSGeo, marbleMat);
    corrN.position.set(0, corrY, -(COURTYARD_HALF_Z + 1.2));
    corrN.receiveShadow = true;

    const corrS = new THREE.Mesh(corrNSGeo, marbleMat);
    corrS.position.set(0, corrY, COURTYARD_HALF_Z + 1.2);
    corrS.receiveShadow = true;

    const corrW = new THREE.Mesh(corrEWGeo, marbleMat);
    corrW.position.set(-(COURTYARD_HALF_X + 1.2), corrY, 0);
    corrW.receiveShadow = true;

    const corrE = new THREE.Mesh(corrEWGeo, marbleMat);
    corrE.position.set(COURTYARD_HALF_X + 1.2, corrY, 0);
    corrE.receiveShadow = true;

    floorGroup.add(corrN, corrS, corrW, corrE);

    // Atrium Pastel Mint-Green Parapet Walls + Stainless Steel Railings
    const parY = slabThickness + parapetHeight / 2;
    const railY = slabThickness + parapetHeight;

    const parN = new THREE.Mesh(parapetNSGeo, parapetMat);
    parN.position.set(0, parY, -COURTYARD_HALF_Z);
    parN.castShadow = true;
    parN.receiveShadow = true;

    const parS = new THREE.Mesh(parapetNSGeo, parapetMat);
    parS.position.set(0, parY, COURTYARD_HALF_Z);
    parS.castShadow = true;
    parS.receiveShadow = true;

    const parW = new THREE.Mesh(parapetEWGeo, parapetMat);
    parW.position.set(-COURTYARD_HALF_X, parY, 0);
    parW.castShadow = true;
    parW.receiveShadow = true;

    const parE = new THREE.Mesh(parapetEWGeo, parapetMat);
    parE.position.set(COURTYARD_HALF_X, parY, 0);
    parE.castShadow = true;
    parE.receiveShadow = true;

    floorGroup.add(parN, parS, parW, parE);

    const railN = new THREE.Mesh(railEWGeo, steelRailingMat);
    railN.position.set(0, railY, -COURTYARD_HALF_Z);
    const railS = new THREE.Mesh(railEWGeo, steelRailingMat);
    railS.position.set(0, railY, COURTYARD_HALF_Z);
    const railW = new THREE.Mesh(railNSGeo, steelRailingMat);
    railW.rotation.y = Math.PI / 2;
    railW.position.set(-COURTYARD_HALF_X, railY, 0);
    const railE = new THREE.Mesh(railNSGeo, steelRailingMat);
    railE.rotation.y = Math.PI / 2;
    railE.position.set(COURTYARD_HALF_X, railY, 0);

    floorGroup.add(railN, railS, railW, railE);

    // Signature Central Lift & Staircase Tower (Blue-grey projecting block + Yellow pillars)
    const liftTower = new THREE.Group();
    liftTower.position.set(LIFT_CORE_POS.x, 0, LIFT_CORE_POS.z);

    const liftCoreMesh = new THREE.Mesh(liftBoxGeo, liftCoreBlueMat);
    liftCoreMesh.position.y = FLOOR_HEIGHT / 2;
    liftCoreMesh.castShadow = true;
    liftCoreMesh.receiveShadow = true;

    const liftParapet = new THREE.Mesh(liftParapetGeo, liftCoreBlueMat);
    liftParapet.position.y = parapetHeight / 2 + 0.1;

    // Iconic mustard-yellow corner pillars from image_abd2b3a9.png
    const colOffsets: Array<[number, number]> = [
      [-2.18, 2.18],
      [-2.18, -2.18],
      [2.18, 2.18],
    ];
    colOffsets.forEach(([cx, cz]) => {
      const yCol = new THREE.Mesh(yellowColGeo, yellowPillarMat);
      yCol.position.set(cx, FLOOR_HEIGHT / 2, cz);
      yCol.castShadow = true;
      liftTower.add(yCol);
    });

    liftTower.add(liftCoreMesh, liftParapet);
    floorGroup.add(liftTower);

    // Subtle exterior floor trim band for architectural elevation read
    const trimGeo = track(new THREE.BoxGeometry(OUTER_HALF_X * 2 + 0.3, 0.22, OUTER_HALF_Z * 2 + 0.3));
    const trimRing = new THREE.Mesh(trimGeo, slabAccentMat);
    trimRing.position.y = 0.11;
    // Actually we only want the perimeter edge of trimRing or keep it only at floor base?
    // Wait: a solid box across the courtyard would fill the courtyard! Let's never put a solid box across the courtyard!
    // Instead, use 4 outer rim strips so the courtyard remains 100% open sky!
    trimGeo.dispose();

    const trimNSGeo = track(new THREE.BoxGeometry(OUTER_HALF_X * 2 + 0.3, 0.24, 0.3));
    const trimEWGeo = track(new THREE.BoxGeometry(0.3, 0.24, OUTER_HALF_Z * 2 + 0.3));
    const tN = new THREE.Mesh(trimNSGeo, slabAccentMat);
    tN.position.set(0, 0.12, -OUTER_HALF_Z - 0.05);
    const tS = new THREE.Mesh(trimNSGeo, slabAccentMat);
    tS.position.set(0, 0.12, OUTER_HALF_Z + 0.05);
    const tW = new THREE.Mesh(trimEWGeo, slabAccentMat);
    tW.position.set(-OUTER_HALF_X - 0.05, 0.12, 0);
    const tE = new THREE.Mesh(trimEWGeo, slabAccentMat);
    tE.position.set(OUTER_HALF_X + 0.05, 0.12, 0);
    floorGroup.add(tN, tS, tW, tE);

    // Potted Areca Palms along corridor railings (InstancedMesh per floor)
    const potInst = new THREE.InstancedMesh(potGeo, potMat, palmSpots.length);
    const frondsInst = new THREE.InstancedMesh(frondsGeo, palmFrondMat, palmSpots.length);
    palmSpots.forEach(([px, pz], idx) => {
      dummy.position.set(px, slabThickness + 0.02, pz);
      dummy.rotation.set(0, (idx * 1.7 + f * 0.6) % (Math.PI * 2), 0);
      const s = 0.88 + ((idx + f) % 3) * 0.1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      potInst.setMatrixAt(idx, dummy.matrix);
      frondsInst.setMatrixAt(idx, dummy.matrix);
    });
    potInst.instanceMatrix.needsUpdate = true;
    frondsInst.instanceMatrix.needsUpdate = true;
    potInst.computeBoundingSphere();
    frondsInst.computeBoundingSphere();
    floorGroup.add(potInst, frondsInst);

    // Hanging Department Signboards on key floors (matching photo angle!)
    if (f === 4 || f === 5 || f === 7) {
      const signTex =
        f === 4 ? deptSignTextures[0] : f === 5 ? deptSignTextures[1] : deptSignTextures[2];
      const signGeo = track(new THREE.BoxGeometry(3.4, 0.72, 0.1));
      const signMat = track(
        new THREE.MeshStandardMaterial({
          map: signTex,
          roughness: 0.45,
          metalness: 0.08,
        })
      );
      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(-9.4, FLOOR_HEIGHT - 0.62, 7.6);
      signMesh.rotation.y = Math.PI / 2;
      floorGroup.add(signMesh);
    }

    // Top roof parapet on Floor 7
    if (f === 7) {
      const roofTopY = FLOOR_HEIGHT + 0.16;
      const roofParapetMat = track(
        new THREE.MeshStandardMaterial({ color: 0xded9cc, roughness: 0.78 })
      );
      const rN = new THREE.Mesh(wingNSGeo, roofSlabMat);
      rN.scale.set(1, 0.1, 1);
      rN.position.set(0, roofTopY, northZ);
      const rS = new THREE.Mesh(wingNSGeo, roofSlabMat);
      rS.scale.set(1, 0.1, 1);
      rS.position.set(0, roofTopY, southZ);
      const rW = new THREE.Mesh(wingEWGeo, roofSlabMat);
      rW.scale.set(1, 0.1, 1);
      rW.position.set(westX, roofTopY, 0);
      const rE = new THREE.Mesh(wingEWGeo, roofSlabMat);
      rE.scale.set(1, 0.1, 1);
      rE.position.set(eastX, roofTopY, 0);

      // Lift tower penthouse roof cap
      const liftRoof = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.8, 1.3, 4.8)),
        liftCoreBlueMat
      );
      liftRoof.position.set(LIFT_CORE_POS.x, FLOOR_HEIGHT + 0.65, LIFT_CORE_POS.z);
      liftRoof.castShadow = true;

      const rTrim = new THREE.Mesh(
        track(new THREE.BoxGeometry(OUTER_HALF_X * 2 + 0.4, 0.45, 0.45)),
        roofParapetMat
      );
      rTrim.position.set(0, roofTopY + 0.2, OUTER_HALF_Z);

      floorGroup.add(rN, rS, rW, rE, liftRoof, rTrim);
    }

    // Invisible Floor Hit Proxy (Layer 1) for clicking/hovering floors cleanly
    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(hitSlabGeo, hitMat);
    hitMesh.position.y = FLOOR_HEIGHT / 2;
    hitMesh.layers.set(1);
    hitMesh.userData = { type: 'floor', floor: f };
    floorGroup.add(hitMesh);
    raycastTargets.push(hitMesh);

    floorRefs.push({
      floor: f,
      group: floorGroup,
      parapetMat,
      slabAccentMat,
      hitMesh,
    });
  }

  // =========================================================================
  // 3. INTERACTIVE LOCATION MARKERS (All 24 BIT locations)
  // =========================================================================
  const locationRefs = new Map<string, LocationMarkerRef>();
  const markerOrbGeo = track(new THREE.SphereGeometry(0.45, 16, 16));
  const markerRingGeo = track(new THREE.RingGeometry(0.62, 0.85, 24));
  markerRingGeo.rotateX(-Math.PI / 2);
  const markerHitGeo = track(new THREE.BoxGeometry(2.2, 2.2, 2.2));

  LOCATIONS.forEach((loc) => {
    const floorRef = floorRefs[loc.floor];
    if (!floorRef) return;

    const markerGroup = new THREE.Group();
    const localY = 1.15;
    markerGroup.position.set(loc.pos.x, localY, loc.pos.z);

    const orbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.2,
      })
    );
    const orb = new THREE.Mesh(markerOrbGeo, orbMat);

    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x1d4ed8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      })
    );
    const ring = new THREE.Mesh(markerRingGeo, ringMat);
    ring.position.y = -0.82;

    const hitMat = track(new THREE.MeshBasicMaterial({ visible: false }));
    const hitMesh = new THREE.Mesh(markerHitGeo, hitMat);
    hitMesh.layers.set(1);
    hitMesh.userData = { type: 'location', locationId: loc.id, floor: loc.floor };
    raycastTargets.push(hitMesh);

    markerGroup.add(orb, ring, hitMesh);
    floorRef.group.add(markerGroup);

    locationRefs.set(loc.id, {
      id: loc.id,
      floor: loc.floor,
      group: markerGroup,
      orbMat,
      ringMat,
      hitMesh,
      localPos: new THREE.Vector3(loc.pos.x, localY, loc.pos.z),
    });
  });

  // =========================================================================
  // 4. DYNAMIC 3D ROUTE PATH & ANIMATED TRAVELER
  // =========================================================================
  const routeGroup = new THREE.Group();
  root.add(routeGroup);

  const routeTubeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xe04f3e,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.1,
    })
  );
  const travelerGeo = track(new THREE.SphereGeometry(0.46, 16, 16));
  const travelerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.4,
      roughness: 0.1,
    })
  );
  const travelerMesh = new THREE.Mesh(travelerGeo, travelerMat);
  travelerMesh.visible = false;
  routeGroup.add(travelerMesh);

  let currentTubeMesh: THREE.Mesh | null = null;
  let routeCurve: THREE.CatmullRomCurve3 | null = null;

  const getFloorY = (f: number, explode: number) =>
    f * (FLOOR_HEIGHT + explode * EXPLODE_OFFSET);

  // Corridor ring anchor closest to a room so paths follow walkways cleanly
  const toCorridorPoint = (x: number, z: number, y: number): THREE.Vector3 => {
    let cx = x;
    let cz = z;
    if (Math.abs(x) > COURTYARD_HALF_X + 1.2 && Math.abs(z) <= CORRIDOR_HALF_Z) {
      cx = Math.sign(x) * (COURTYARD_HALF_X + 1.2);
    } else if (Math.abs(z) > COURTYARD_HALF_Z + 1.2 && Math.abs(x) <= CORRIDOR_HALF_X) {
      cz = Math.sign(z) * (COURTYARD_HALF_Z + 1.2);
    }
    return new THREE.Vector3(cx, y, cz);
  };

  const updateRouteGeometry = (route: ComputedRoute | null, explode: number) => {
    if (currentTubeMesh) {
      routeGroup.remove(currentTubeMesh);
      currentTubeMesh.geometry.dispose();
      currentTubeMesh = null;
    }
    routeCurve = null;
    travelerMesh.visible = false;

    if (!route || route.sameLocation) return;

    const yA = getFloorY(route.from.floor, explode) + 0.95;
    const yB = getFloorY(route.to.floor, explode) + 0.95;

    const pStart = new THREE.Vector3(route.from.pos.x, yA, route.from.pos.z);
    const pEnd = new THREE.Vector3(route.to.pos.x, yB, route.to.pos.z);
    const pts: THREE.Vector3[] = [pStart];

    const cStart = toCorridorPoint(route.from.pos.x, route.from.pos.z, yA);
    if (cStart.distanceTo(pStart) > 0.6) pts.push(cStart);

    if (route.floorDelta === 0) {
      // Same floor corridor walk around courtyard if crossing opposite sides
      const cEnd = toCorridorPoint(route.to.pos.x, route.to.pos.z, yB);
      if (Math.sign(cStart.x) !== Math.sign(cEnd.x) && Math.abs(cStart.z) < 5 && Math.abs(cEnd.z) < 5) {
        pts.push(new THREE.Vector3(cStart.x, yA, COURTYARD_HALF_Z + 1.2));
        pts.push(new THREE.Vector3(cEnd.x, yB, COURTYARD_HALF_Z + 1.2));
      }
      if (cEnd.distanceTo(pEnd) > 0.6) pts.push(cEnd);
    } else {
      // Vertical transition via Lift Core or Main Stairs
      const core = route.preferLift ? LIFT_CORE_POS : STAIR_CORE_POS;
      const coreApproachX = route.preferLift ? core.x : core.x;
      const coreApproachZ = route.preferLift ? core.z - 2.2 : core.z;

      // Corner waypoint along corridor to avoid cutting over open courtyard air
      if (Math.abs(cStart.z - coreApproachZ) > 3 && Math.abs(cStart.x - coreApproachX) > 3) {
        pts.push(new THREE.Vector3(coreApproachX, yA, cStart.z));
      }
      pts.push(new THREE.Vector3(core.x, yA, core.z));
      pts.push(new THREE.Vector3(core.x, yB, core.z));

      const cEnd = toCorridorPoint(route.to.pos.x, route.to.pos.z, yB);
      if (Math.abs(cEnd.z - coreApproachZ) > 3 && Math.abs(cEnd.x - coreApproachX) > 3) {
        pts.push(new THREE.Vector3(coreApproachX, yB, cEnd.z));
      }
      if (cEnd.distanceTo(pEnd) > 0.6) pts.push(cEnd);
    }

    pts.push(pEnd);

    // Deduplicate consecutive identical points
    const cleanPts: THREE.Vector3[] = [];
    for (const p of pts) {
      if (cleanPts.length === 0 || cleanPts[cleanPts.length - 1].distanceTo(p) > 0.25) {
        cleanPts.push(p);
      }
    }

    if (cleanPts.length < 2) return;

    routeCurve = new THREE.CatmullRomCurve3(cleanPts, false, 'catmullrom', 0.18);
    const tubeGeo = new THREE.TubeGeometry(routeCurve, Math.max(48, cleanPts.length * 18), 0.2, 8, false);
    currentTubeMesh = new THREE.Mesh(tubeGeo, routeTubeMat);
    routeGroup.add(currentTubeMesh);
    travelerMesh.visible = true;
    handles.routeCurve = routeCurve;
  };

  const updateFloorHighlights = (
    route: ComputedRoute | null,
    focusedFloor: number | null,
    hoveredFloor: number | null
  ) => {
    floorRefs.forEach((ref) => {
      const isFocused = focusedFloor === ref.floor;
      const isHovered = hoveredFloor === ref.floor;
      const isStart = route?.from.floor === ref.floor;
      const isDest = route?.to.floor === ref.floor && !route.sameLocation;
      const inRoute =
        route && !route.sameLocation && ref.floor >= route.loFloor && ref.floor <= route.hiFloor;

      if (isDest) {
        ref.parapetMat.color.setHex(0xef7b6e); // Warm coral destination highlight
        ref.slabAccentMat.color.setHex(0xf3a69d);
      } else if (isStart) {
        ref.parapetMat.color.setHex(0x7ca7f8); // Architectural cobalt start highlight
        ref.slabAccentMat.color.setHex(0x9ec0fa);
      } else if (inRoute) {
        ref.parapetMat.color.setHex(0xf1c2ba); // Soft route corridor glow
        ref.slabAccentMat.color.setHex(0xebd2cd);
      } else if (isFocused || isHovered) {
        ref.parapetMat.color.setHex(0xa8d5ba);
        ref.slabAccentMat.color.setHex(0xcbe2d4);
      } else {
        ref.parapetMat.color.setHex(0xc8dbb7); // Authentic BIT mint-green parapet
        ref.slabAccentMat.color.setHex(0xded9cc);
      }
    });

    locationRefs.forEach((mRef) => {
      const isStart = route?.from.id === mRef.id;
      const isDest = route?.to.id === mRef.id && !route?.sameLocation;
      const isFloorFocused = focusedFloor === null || focusedFloor === mRef.floor;

      if (isStart) {
        mRef.orbMat.color.setHex(0x2563eb);
        mRef.orbMat.emissive.setHex(0x1d4ed8);
        mRef.orbMat.emissiveIntensity = 0.9;
        mRef.ringMat.color.setHex(0x2563eb);
        mRef.ringMat.opacity = 0.95;
        mRef.group.scale.setScalar(1.35);
        mRef.group.visible = true;
      } else if (isDest) {
        mRef.orbMat.color.setHex(0xe5483b);
        mRef.orbMat.emissive.setHex(0xdc2626);
        mRef.orbMat.emissiveIntensity = 0.95;
        mRef.ringMat.color.setHex(0xe5483b);
        mRef.ringMat.opacity = 0.95;
        mRef.group.scale.setScalar(1.42);
        mRef.group.visible = true;
      } else {
        mRef.orbMat.color.setHex(0x475569);
        mRef.orbMat.emissive.setHex(0x1e293b);
        mRef.orbMat.emissiveIntensity = 0.2;
        mRef.ringMat.color.setHex(0x64748b);
        mRef.ringMat.opacity = isFloorFocused ? 0.4 : 0.15;
        mRef.group.scale.setScalar(isFloorFocused ? 0.78 : 0.55);
        mRef.group.visible = isFloorFocused || focusedFloor === null;
      }
    });
  };

  const updateFloorExplode = (explode: number, focusedFloor: number | null) => {
    floorRefs.forEach((ref) => {
      const targetY = getFloorY(ref.floor, explode);
      ref.group.position.y = targetY;

      // Subtle cutaway/isolation when a single floor is focused
      if (focusedFloor !== null) {
        ref.group.visible = ref.floor <= focusedFloor || explode > 0.2;
      } else {
        ref.group.visible = true;
      }
    });
  };

  const handles: CampusSceneHandles = {
    root,
    floorRefs,
    locationRefs,
    raycastTargets,
    routeGroup,
    travelerMesh,
    routeCurve,
    updateFloorHighlights,
    updateRouteGeometry,
    updateFloorExplode,
    dispose: () => {
      if (currentTubeMesh) {
        currentTubeMesh.geometry.dispose();
      }
      disposables.forEach((d) => d.dispose());
    },
  };

  return handles;
}
