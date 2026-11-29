import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { Plane, parseRepository } from "parasolidts"
import { jscadToParasolid } from "../../lib"

test("keeps Plane xDirection strictly orthogonal to normal across short T-junction split edges", () => {
  const topWithMicroEdge: [number, number, number][] = [
    [0, 0, 1],
    [2e-6, 0, 1 + 8e-7],
    [10, 0, 1],
    [10, 10, 1],
    [0, 10, 1],
  ]
  const bottom: [number, number, number][] = [
    [0, 0, 0],
    [0, 10, 0],
    [10, 10, 0],
    [10, 0, 0],
    [2e-6, 0, 0],
  ]
  const polygons = [
    jscad.geometries.poly3.create(topWithMicroEdge),
    jscad.geometries.poly3.create(bottom),
    jscad.geometries.poly3.create([
      [0, 0, 0],
      [2e-6, 0, 0],
      [2e-6, 0, 1 + 8e-7],
      [0, 0, 1],
    ]),
    jscad.geometries.poly3.create([
      [2e-6, 0, 0],
      [10, 0, 0],
      [10, 0, 1],
      [2e-6, 0, 1 + 8e-7],
    ]),
    jscad.geometries.poly3.create([
      [10, 0, 0],
      [10, 10, 0],
      [10, 10, 1],
      [10, 0, 1],
    ]),
    jscad.geometries.poly3.create([
      [10, 10, 0],
      [0, 10, 0],
      [0, 10, 1],
      [10, 10, 1],
    ]),
    jscad.geometries.poly3.create([
      [0, 10, 0],
      [0, 0, 0],
      [0, 0, 1],
      [0, 10, 1],
    ]),
  ]
  const solid = jscad.geometries.geom3.create(polygons)
  const xt = jscadToParasolid(solid)
  const repository = parseRepository(xt)
  expect(repository.fullyParsed).toBe(true)

  const planes = repository
    .getChildren()
    .filter((entity): entity is Plane => entity instanceof Plane)
  expect(planes.length).toBeGreaterThanOrEqual(6)

  for (const plane of planes) {
    const n = plane.normal
    const x = plane.xDirection
    const nNorm = Math.hypot(n.x, n.y, n.z)
    const xNorm = Math.hypot(x.x, x.y, x.z)
    const dotProduct = n.x * x.x + n.y * x.y + n.z * x.z
    expect(nNorm).toBeCloseTo(1, 12)
    expect(xNorm).toBeCloseTo(1, 12)
    expect(Math.abs(dotProduct)).toBeLessThan(1e-12)
  }
})
