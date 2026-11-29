import { dot, sub, unit } from "./mesh-math"
import type { Point } from "./types"

/**
 * Select the longest normal-projected cycle edge as the Parasolid Plane's
 * orthonormal `xDirection` so short T-junction split edges or sub-tolerance
 * vertex jitter cannot tilt `xDirection` out of the face plane.
 */
export function planeXDirection({
  cycle,
  points,
  normal,
}: {
  cycle: number[]
  points: Point[]
  normal: Point
}): Point {
  let best: Point | undefined
  let bestLenSq = 0

  for (let i = 0; i < cycle.length; i++) {
    const start = points[cycle[i]!]!
    const end = points[cycle[(i + 1) % cycle.length]!]!
    const edge = sub(end, start)
    const proj = dot(edge, normal)
    const tangent: Point = [
      edge[0] - proj * normal[0],
      edge[1] - proj * normal[1],
      edge[2] - proj * normal[2],
    ]
    const lenSq =
      tangent[0] * tangent[0] +
      tangent[1] * tangent[1] +
      tangent[2] * tangent[2]
    if (lenSq > bestLenSq) {
      bestLenSq = lenSq
      best = tangent
    }
  }

  if (!best || bestLenSq === 0) {
    let minAxis = 0
    if (Math.abs(normal[1]) < Math.abs(normal[minAxis]!)) minAxis = 1
    if (Math.abs(normal[2]) < Math.abs(normal[minAxis]!)) minAxis = 2
    const basis: Point = [0, 0, 0]
    basis[minAxis] = 1
    const proj = dot(basis, normal)
    best = [
      basis[0] - proj * normal[0],
      basis[1] - proj * normal[1],
      basis[2] - proj * normal[2],
    ]
  }

  const normalized = unit(best)
  const residual = dot(normalized, normal)
  return unit([
    normalized[0] - residual * normal[0],
    normalized[1] - residual * normal[1],
    normalized[2] - residual * normal[2],
  ])
}
