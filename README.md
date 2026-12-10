# BIT Campus Navigator

An interactive 3D architectural campus navigator and floor-by-floor directory for **Bangalore Institute of Technology (BIT)** — K.R. Road, V.V. Puram, Bengaluru 560004.

## Overview

BIT Campus Navigator pairs a custom Three.js 3D architectural model of BIT's 8-story open-air courtyard building with step-by-step indoor wayfinding, searchable floor directories, and campus facility listings.

- **Institutional Profile**: Est. 1979 · Autonomous since 2023 · VTU affiliated · ≈ 5.3 acres · NBA & NAAC accredited

## Features

- **Interactive 3D Architectural Model (`CampusViewport3D`)**
  - Procedural 8-floor courtyard building (`Ground` through `7th floor`) modeled after BIT's central atrium, complete with sage-green corridor parapets, brushed stainless-steel railings, blue-grey elevator core with mustard-yellow columns, granite-inlaid marble walkways, potted palms, and the K.R. Road entrance gate.
  - **Camera Presets**: `Aerial Orbit`, `Atrium Photo View` (matching the central courtyard perspective), `K.R. Road Gate`, and `Quadrangle Plan`.
  - **Spread Floors (Exploded View)**: Vertically separates all 8 floors (`0%`–`100%`) while dynamically updating 3D route paths.
  - **Floor Focus & Raycasting**: Click any floor or location orb in the 3D scene to isolate floors or set start/destination waypoints.
  - **Collapsible Control Dock**: Toggle the bottom HUD (`Hide Controls` / `H` key) for an unobstructed view.
- **Step-by-Step Route Planner (`DirectionsPanel`)**
  - Floor-grouped `From` / `To` selectors across 24 campus locations with `Swap` and `Prefer lift (step-free route)` options.
  - Walking time estimates, animated 3D route path ribbon, and shareable URL hash links (`#entry-cse`).
  - Direct links to Google Maps (`12.9551694, 77.5742917`) for campus gate directions.
- **Floor-by-Floor Building Map (`BuildingDirectory`)**
  - Live search and category filtering (`All`, `Admin & services`, `Departments`, `Halls & training`, `Student life`).
  - Tap-to-pick start and destination mode with floor route highlighting and `Inspect 3D` triggers.
- **Campus Photo Reference & Facilities (`CampusShowcase`)**
  - Courtyard photograph comparison with one-click camera alignment to the Atrium Photo View.
  - Overview of campus amenities: Hostels, Auditorium & seminar halls, Health centre, Employees' co-operative society, Bank/ATM/Xerox centre, and Manthan annual fest.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **3D Rendering**: Three.js (`OrbitControls`, `RoomEnvironment`, procedural `CanvasTexture`s, `InstancedMesh`, `TubeGeometry`)
- **Icons**: Lucide React

## Project Structure

```text
├── index.html
├── package.json
├── public/
│   └── assets/aistudio/
│       └── image_abd2b3a9.png        # Reference photo of BIT courtyard atrium
└── src/
    ├── App.tsx                       # Main layout, route state, URL hash sync
    ├── index.css                     # Tailwind CSS & custom slider styling
    ├── main.tsx                      # React entry point
    ├── components/
    │   ├── BuildingDirectory.tsx     # Searchable floor-by-floor directory
    │   ├── CampusShowcase.tsx        # Courtyard photo showcase & facilities grid
    │   ├── CampusViewport3D.tsx      # WebGL Three.js scene, pins & bottom dock
    │   └── DirectionsPanel.tsx       # Route planner, steps & Google Maps links
    ├── data/
    │   └── campusData.ts             # Floors, 24 locations, facilities & routing logic
    └── three/
        ├── campusModel.ts            # 3D building geometry, markers & route curves
        └── proceduralTextures.ts     # Procedural marble, facade & signage textures
```

## Getting Started

Install dependencies and start the development server on port 3000:

```bash
npm install
npm run dev
```

### Available Scripts

- `npm run dev` — Starts the Vite development server (`0.0.0.0:3000`)
- `npm run build` — Builds the production bundle into `dist/`
- `npm run preview` — Previews the production build locally
- `npm run lint` — Runs TypeScript type-checking (`tsc --noEmit`)

## Notes

Floor allocations are based on a BIT campus tour and may change over time. Walking durations are estimates; visitors can confirm room locations at the Registration & Information Desk near the Main Entrance.
