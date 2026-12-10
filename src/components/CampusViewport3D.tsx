import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  MapPin,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import {
  CAMPUS_INFO,
  ComputedRoute,
  FLOORS,
  LOCATION_MAP,
  floorName,
} from '../data/campusData';
import {
  CampusSceneHandles,
  EXPLODE_OFFSET,
  FLOOR_HEIGHT,
  buildBITCampusModel,
} from '../three/campusModel';

export type CameraPresetId = 'aerial' | 'atrium' | 'front' | 'top';

interface CameraPreset {
  id: CameraPresetId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  aerial: {
    id: 'aerial',
    label: 'Aerial Orbit',
    pos: [38, 29, 44],
    target: [0, 10, 0],
  },
  atrium: {
    id: 'atrium',
    label: 'Atrium Photo View',
    pos: [-8.8, 16.4, 7.6],
    target: [6.5, 13.2, -5.2],
  },
  front: {
    id: 'front',
    label: 'K.R. Road Gate',
    pos: [0, 15, 48],
    target: [0, 11, 4],
  },
  top: {
    id: 'top',
    label: 'Quadrangle Plan',
    pos: [0, 58, 10],
    target: [0, 6, 0],
  },
};

interface CampusViewport3DProps {
  route: ComputedRoute;
  focusedFloor: number | null;
  onSelectFloor: (floor: number | null) => void;
  onPickLocationIn3D: (locationId: string) => void;
  activePreset: CameraPresetId;
  presetTrigger: number;
  onSelectPreset: (preset: CameraPresetId) => void;
  onOpenDirections: () => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

export const CampusViewport3D: React.FC<CampusViewport3DProps> = ({
  route,
  focusedFloor,
  onSelectFloor,
  onPickLocationIn3D,
  activePreset,
  presetTrigger,
  onSelectPreset,
  onOpenDirections,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startPinRef = useRef<HTMLButtonElement | null>(null);
  const destPinRef = useRef<HTMLButtonElement | null>(null);

  const [explode, setExplode] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    label: string;
    sub: string;
  } | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Mutable refs so React state updates never recreate WebGL scene
  const routeRef = useRef(route);
  const focusedFloorRef = useRef(focusedFloor);
  const targetExplodeRef = useRef(explode);
  const currentExplodeRef = useRef(0);
  const onSelectFloorRef = useRef(onSelectFloor);
  const onPickLocationRef = useRef(onPickLocationIn3D);
  const sceneHandlesRef = useRef<CampusSceneHandles | null>(null);
  const cameraFlightRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.aerial.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.aerial.target),
  });

  routeRef.current = route;
  focusedFloorRef.current = focusedFloor;
  targetExplodeRef.current = explode;
  onSelectFloorRef.current = onSelectFloor;
  onPickLocationRef.current = onPickLocationIn3D;

  // Keyboard shortcut 'H' to toggle dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Trigger camera flight when preset or trigger changes
  useEffect(() => {
    const preset = CAMERA_PRESETS[activePreset];
    if (!preset) return;
    cameraFlightRef.current.pos.set(...preset.pos);
    cameraFlightRef.current.target.set(...preset.target);
    cameraFlightRef.current.active = true;
  }, [activePreset, presetTrigger]);

  // Update floor focus camera gently when user clicks a specific floor
  useEffect(() => {
    if (focusedFloor !== null && activePreset === 'aerial') {
      const yFocus = focusedFloor * (FLOOR_HEIGHT + targetExplodeRef.current * EXPLODE_OFFSET) + 1.6;
      cameraFlightRef.current.target.set(0, yFocus, 0);
      cameraFlightRef.current.pos.set(34, Math.max(12, yFocus + 16), 38);
      cameraFlightRef.current.active = true;
    }
  }, [focusedFloor, activePreset]);

  // Sync route and highlight changes into existing 3D handles
  useEffect(() => {
    const handles = sceneHandlesRef.current;
    if (!handles) return;
    handles.updateFloorHighlights(route, focusedFloor, null);
    handles.updateRouteGeometry(route, currentExplodeRef.current);
  }, [route, focusedFloor]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const mountEl = containerRef.current;
    if (!mountEl) return;

    // Software-WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || 640;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    mountEl.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xeaf0f7);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xeaf0f7, 0.0044);

    // Studio Environment Reflection Map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 350);
    camera.position.set(...CAMERA_PRESETS.aerial.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.aerial.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 4;
    controls.maxDistance = 115;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.update();

    controls.addEventListener('start', () => {
      cameraFlightRef.current.active = false;
    });

    // Warm/Cool Architectural 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xd4e8ff, 0xa89f91, 0.9);
    hemiLight.position.set(0, 60, 0);
    scene.add(hemiLight);

    const sunKey = new THREE.DirectionalLight(0xfff3df, 1.85);
    sunKey.position.set(36, 52, 28);
    sunKey.castShadow = !isSoftwareGl;
    sunKey.shadow.mapSize.width = 2048;
    sunKey.shadow.mapSize.height = 2048;
    sunKey.shadow.camera.near = 5;
    sunKey.shadow.camera.far = 140;
    const d = 38;
    sunKey.shadow.camera.left = -d;
    sunKey.shadow.camera.right = d;
    sunKey.shadow.camera.top = d;
    sunKey.shadow.camera.bottom = -d;
    sunKey.shadow.bias = -0.0004;
    sunKey.shadow.normalBias = 0.025;
    scene.add(sunKey);

    const coolRim = new THREE.DirectionalLight(0xcbe2ff, 0.72);
    coolRim.position.set(-34, 28, -32);
    scene.add(coolRim);

    // Build BIT 3D Campus Model
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const handles = buildBITCampusModel(maxAniso);
    scene.add(handles.root);
    sceneHandlesRef.current = handles;

    handles.updateFloorHighlights(routeRef.current, focusedFloorRef.current, null);
    handles.updateRouteGeometry(routeRef.current, currentExplodeRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting setup (Layer 1 proxies)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastHoverCheck = 0;
    let pointerDownPos = { x: 0, y: 0 };
    let hoveredFloor: number | null = null;

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(handles.raycastTargets, false);

      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData.type === 'location') {
          const loc = LOCATION_MAP[hitData.locationId];
          if (loc) {
            canvas.style.cursor = 'pointer';
            setHoveredInfo({
              label: loc.name,
              sub: `${floorName(loc.floor)} · Click to set route point`,
            });
            if (hoveredFloor !== loc.floor) {
              hoveredFloor = loc.floor;
              handles.updateFloorHighlights(routeRef.current, focusedFloorRef.current, hoveredFloor);
            }
            return;
          }
        } else if (hitData.type === 'floor') {
          const fl = hitData.floor as number;
          canvas.style.cursor = 'pointer';
          setHoveredInfo({
            label: floorName(fl),
            sub: 'Click floor to focus or inspect',
          });
          if (hoveredFloor !== fl) {
            hoveredFloor = fl;
            handles.updateFloorHighlights(routeRef.current, focusedFloorRef.current, hoveredFloor);
          }
          return;
        }
      }

      canvas.style.cursor = 'grab';
      setHoveredInfo(null);
      if (hoveredFloor !== null) {
        hoveredFloor = null;
        handles.updateFloorHighlights(routeRef.current, focusedFloorRef.current, null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(handles.raycastTargets, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData.type === 'location' && hitData.locationId) {
          onPickLocationRef.current(hitData.locationId);
        } else if (hitData.type === 'floor' && typeof hitData.floor === 'number') {
          onSelectFloorRef.current(
            focusedFloorRef.current === hitData.floor ? null : hitData.floor
          );
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp viewport sizing
    const handleResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(mountEl);

    // Project 3D world marker position to 2D overlay pin
    const updateScreenPin = (
      el: HTMLButtonElement | null,
      locationId: string | undefined,
      show: boolean
    ) => {
      if (!el) return;
      if (!show || !locationId) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }
      const marker = handles.locationRefs.get(locationId);
      if (!marker) return;

      const floorGroup = handles.floorRefs[marker.floor]?.group;
      const worldY = (floorGroup ? floorGroup.position.y : 0) + marker.localPos.y + 1.25;
      _projVec.set(marker.localPos.x, worldY, marker.localPos.z);
      _projVec.project(camera);

      if (_projVec.z > 1 || _projVec.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      const sx = (_projVec.x * 0.5 + 0.5) * w;
      const sy = (-_projVec.y * 0.5 + 0.5) * h;

      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    };

    // Animation / Paced Loop
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let travelerT = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);

      // Smooth exponential damping on floor separation
      const targetExplode = targetExplodeRef.current;
      if (Math.abs(currentExplodeRef.current - targetExplode) > 0.002) {
        currentExplodeRef.current = THREE.MathUtils.damp(
          currentExplodeRef.current,
          targetExplode,
          8,
          delta
        );
        handles.updateFloorExplode(currentExplodeRef.current, focusedFloorRef.current);
        handles.updateRouteGeometry(routeRef.current, currentExplodeRef.current);
      } else if (currentExplodeRef.current !== targetExplode) {
        currentExplodeRef.current = targetExplode;
        handles.updateFloorExplode(currentExplodeRef.current, focusedFloorRef.current);
        handles.updateRouteGeometry(routeRef.current, currentExplodeRef.current);
      } else {
        handles.updateFloorExplode(currentExplodeRef.current, focusedFloorRef.current);
      }

      // Smooth damped camera preset transitions
      if (cameraFlightRef.current.active) {
        _targetCamPos.copy(cameraFlightRef.current.pos);
        _targetLookAt.copy(cameraFlightRef.current.target);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.5, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, 5.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, 5.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, 5.5, delta);

        if (
          camera.position.distanceTo(_targetCamPos) < 0.08 &&
          controls.target.distanceTo(_targetLookAt) < 0.08
        ) {
          cameraFlightRef.current.active = false;
        }
      }

      // Animate luminous traveler orb along active 3D route
      if (handles.routeCurve && handles.travelerMesh.visible) {
        travelerT = (travelerT + delta * 0.22) % 1;
        handles.routeCurve.getPointAt(travelerT, _projVec);
        handles.travelerMesh.position.copy(_projVec);
      }

      controls.update();
      renderer.render(scene, camera);

      // Update floating 2D screen pins for Start and Destination
      const r = routeRef.current;
      updateScreenPin(startPinRef.current, r.from.id, true);
      updateScreenPin(destPinRef.current, r.to.id, !r.sameLocation);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      handles.dispose();
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentNode === mountEl) {
        mountEl.removeChild(canvas);
      }
      sceneHandlesRef.current = null;
    };
  }, []);

  return (
    <section
      id="explorer"
      aria-label="Interactive 3D BIT Campus Model"
      className="relative w-full h-[calc(100vh-64px)] min-h-[600px] max-h-[860px] overflow-hidden bg-[#EAF0F7] border-b border-slate-200"
    >
      {/* Isolated WebGL Canvas Mount */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* WebGL Fallback View */}
      {webglError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-100 p-6 text-center">
          <img
            src="/assets/aistudio/image_abd2b3a9.png"
            alt="Bangalore Institute of Technology courtyard atrium"
            referrerPolicy="no-referrer"
            className="w-full max-w-2xl rounded-xl object-cover shadow-md border border-slate-200 mb-4 max-h-80"
          />
          <h2 className="text-lg font-semibold text-slate-900">
            Interactive 3D Courtyard Preview
          </h2>
          <p className="text-sm text-slate-600 max-w-md mt-1">
            WebGL rendering is unavailable in this browser context. You can still use the full route
            planner and floor-by-floor directory below.
          </p>
        </div>
      )}

      {/* Top-Left Minimal Architectural Title & Active Route Readout */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="pointer-events-auto max-w-lg rounded-xl bg-white/94 border border-slate-200/90 px-4 py-3 shadow-sm">
          <h1
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 leading-tight"
            style={{ textWrap: 'balance' }}
          >
            {CAMPUS_INFO.name}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">{CAMPUS_INFO.address}</p>
          <p className="mt-1.5 text-[11px] sm:text-xs text-slate-500">
            {CAMPUS_INFO.highlights.join(' · ')}
          </p>
        </div>

        {/* Active Route Readout (Clean unboxed summary inside subtle card, zero pulsing dots) */}
        <div className="pointer-events-auto hidden md:flex items-center gap-3 rounded-xl bg-white/94 border border-slate-200/90 px-4 py-2.5 shadow-sm">
          <div className="text-right">
            <div className="text-xs text-slate-500">Active 3D Route</div>
            <div className="text-sm font-semibold text-slate-900 truncate max-w-[280px]">
              {route.from.name} → {route.to.name}
            </div>
            <div className="text-xs font-medium text-emerald-700 font-mono-tabular">
              {route.summary}
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDirections}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Directions
          </button>
        </div>
      </div>

      {/* Hover Tooltip Banner (Top-Center, non-occluding) */}
      {hoveredInfo && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-10 rounded-lg bg-slate-900/92 text-white px-3.5 py-2 shadow-md text-center">
          <div className="text-xs font-semibold">{hoveredInfo.label}</div>
          <div className="text-[11px] text-slate-300">{hoveredInfo.sub}</div>
        </div>
      )}

      {/* World-Projected 3D Location Pins */}
      <button
        ref={startPinRef}
        type="button"
        onClick={onOpenDirections}
        style={{ opacity: 0 }}
        className="absolute top-0 left-0 z-10 flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] text-white px-2.5 py-1 text-xs font-semibold shadow-md border border-white/80 whitespace-nowrap transition-opacity duration-150 cursor-pointer"
      >
        <MapPin className="w-3 h-3 shrink-0" />
        <span>Start: {route.from.name}</span>
      </button>

      <button
        ref={destPinRef}
        type="button"
        onClick={onOpenDirections}
        style={{ opacity: 0 }}
        className="absolute top-0 left-0 z-10 flex items-center gap-1.5 rounded-lg bg-[#E04F3E] text-white px-2.5 py-1 text-xs font-semibold shadow-md border border-white/80 whitespace-nowrap transition-opacity duration-150 cursor-pointer"
      >
        <MapPin className="w-3 h-3 shrink-0" />
        <span>Dest: {route.to.name}</span>
      </button>

      {/* Collapsible Bottom Control Dock (Zero Mid-Viewport Occlusion) */}
      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,94vw)] transition-transform duration-200 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Tab */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            aria-expanded={!dockCollapsed}
            className="inline-flex items-center gap-1.5 rounded-t-lg bg-white/95 border border-b-0 border-slate-200 px-3.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 shadow-sm cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show 3D Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>
        </div>

        {/* Unified Dock Surface (Solid/RGBA, no backdrop-blur over WebGL) */}
        <div className="rounded-xl bg-white/96 border border-slate-200 px-4 py-3 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Camera Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
                <Compass className="w-3.5 h-3.5" />
                View
              </span>
              {(Object.values(CAMERA_PRESETS) as CameraPreset[]).map((preset) => {
                const active = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Floor Separation (Explode Slider) */}
            <div className="flex items-center gap-2.5 min-w-[190px]">
              <label
                htmlFor="explode-slider"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                Spread Floors
              </label>
              <input
                id="explode-slider"
                type="range"
                min={0}
                max={100}
                value={Math.round(explode * 100)}
                onChange={(e) => setExplode(Number(e.target.value) / 100)}
                className="arch-slider w-24 sm:w-28"
              />
              <span className="text-xs font-mono-tabular text-slate-600 w-9 text-right">
                {Math.round(explode * 100)}%
              </span>
            </div>
          </div>

          {/* Second Row: Floor Focus Selector & Reset */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
                Floor Focus
              </span>
              <button
                type="button"
                onClick={() => onSelectFloor(null)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  focusedFloor === null
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                All (8)
              </button>
              {FLOORS.map((fl) => {
                const isFocused = focusedFloor === fl.floor;
                const inRoute =
                  !route.sameLocation &&
                  fl.floor >= route.loFloor &&
                  fl.floor <= route.hiFloor;
                return (
                  <button
                    key={fl.floor}
                    type="button"
                    onClick={() => onSelectFloor(isFocused ? null : fl.floor)}
                    title={fl.label}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isFocused
                        ? 'bg-[#1D4ED8] text-white'
                        : inRoute
                        ? 'bg-[#E04F3E]/15 text-[#B91C1C] border border-[#E04F3E]/40 hover:bg-[#E04F3E]/25'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {fl.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setExplode(0);
                  onSelectFloor(null);
                  onSelectPreset('aerial');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset View
              </button>
              <span className="hidden sm:inline text-[11px] text-slate-400">
                Drag to orbit · Scroll to zoom · Click room/floor
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
