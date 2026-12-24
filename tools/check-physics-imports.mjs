// Inspect esbuild's resolved graph, including re-exports and indirect imports.
export function checkPhysicsImports(main, worker) {
  for (const path of Object.keys(main.inputs)) {
    if (path.startsWith('node_modules/jolt-physics/') || path === 'src/structures/worker.ts') {
      throw Error(`The main bundle imports ${path}. Send physics commands through src/structures/client.ts.`)
    }
  }
  for (const path of Object.keys(worker.inputs)) {
    if (path.startsWith('node_modules/three/') || path.startsWith('node_modules/preact/')) {
      throw Error(`The physics worker imports ${path}. Keep rendering on the main thread.`)
    }
    if (/^src\/(terrain\.(ts|json)|geography\.json|buildings\.json)$/.test(path)) {
      throw Error(`The physics worker imports ${path}. Pass local ground data in ScenePatch and import seeded from src/seeded.ts.`)
    }
  }
}
