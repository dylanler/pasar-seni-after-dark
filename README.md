# Pasar Seni After Dark

![Pasar Seni After Dark with a train at the platform in drizzle](docs/pasar-seni.jpg)

An interactive miniature of a rainy night at Pasar Seni LRT in Kuala Lumpur. The cutaway places an island platform under twin barrel vaults, with a glazed concourse above the street. The station, river and Central Market are compressed into one model. The covered market link and platform gates are artistic additions. The Gombak service uses the track closest to the street so its whole length is visible in the cutaway. The clock stays at 11:47 PM and train service follows a short cinematic loop independent of real transit schedules.

## Run locally

Use Node.js 22.12 or later.

```sh
npm install
npm run dev
```

## Explore

- Drag to orbit. Scroll or pinch to zoom.
- The camera menu offers Cutaway Diorama, Platform Bench POV, Concourse Gantries, Train Approaching, Rainy Street Exit, Free Orbit, Central Market Link and Platform Doors.
- Choose Drizzle, Heavy Monsoon or Clear from the weather menu.
- Enable Sound to start the procedural Web Audio mix. The train pans across the stereo field, rain softens under the canopy and the sliding doors have their own pneumatic cue.
- Call Next Train sends the waiting train out, then brings in the next service. The platform display shows the countdown and door state. The eight platform gates on the served track move with the four-car train’s doors.
- Press H to hide or restore the interface. On touch devices use Hide UI and the eye button.

## Production

```sh
npm run build
npm run preview
```

The build type-checks the TypeScript code and emits a static site in `dist/`. For Vercel, use the Vite preset with `npm run build` and the `dist` output directory. No API keys or backend are needed.

## Rendering

The scene uses Three.js and WebGL 2. Geometry, artwork, material maps, the skyline and sounds are generated locally. Fonts are bundled with the app.

The custom renderer applies Recreate-AAA RenderKit techniques to the station’s batched geometry. A procedural HDR panorama is prefiltered with PMREM. Packed surface maps supply albedo variation, roughness and relief for the GGX lighting shader. The scene combines a filtered directional shadow map with baked ground contact shadows, screen-space ambient occlusion and planar reflections at three elevations. Highlights bloom in linear HDR before ACES Filmic tone mapping. The drawing buffer follows device pixel ratio up to 2.

Hardware acceleration is recommended. Camera presets use a critically damped spring, with direct cuts for reduced motion and software WebGL. Software rendering caches the station’s colour and depth, draws the moving train separately and keeps rain, ripples, steam and light shafts live. Other secondary motion updates when the cache refreshes.
