# Blender exports
Export binary glTF (.glb) with applied transforms. Use unique object names.

- DockPhysicalFixed creates a static collider.
- CratePhysicalDynamic creates a movable prop restored by Reset World.
- PlaqueInteractivePoint registers a visit point.
- PierRespawn registers a named recovery position.

Run npm run compress to mirror this folder in public/models using Draco and WebP.
Original files stay here. Use the island GLB importer to load the optimized files.
