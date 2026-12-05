# Engine preview 0.2 — experimental, not certified
- Three.js WebGL2 with Standard materials, fog, tone mapping, directional and hemisphere lights, optional shadows via ?shadows=1.
- Reusable dynamic interleaved vertex buffer and renderer resource counters.
- Rapier WASM fixed obstacle shape casts; legacy AABB and shoreline rules still constrain motion. Vehicles are not dynamic rigid bodies yet.
- Legacy rendering/physics fallback if dependencies or WebGL2 are unavailable; ?engine=legacy forces original path.
- Existing activities and fictional geography retained in source. This is an adapter migration, not the complete engine overhaul.
- npm install; npm test; npm run dev; open http://localhost:5174. npm run build creates dist/. npm run preview serves production output.
- Direct hosting uses pinned jsDelivr packages; Vite bundles npm dependencies. The stable main branch is unchanged.
- Dependency initialization, shader output, Rapier test and production build require verification in a network-enabled environment; M-series performance remains unverified.
- Third-party libraries: Three.js (MIT), Rapier (Apache-2.0), Vite (MIT). No third-party art included.
