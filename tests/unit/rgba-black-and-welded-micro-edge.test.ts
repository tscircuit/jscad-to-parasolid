import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { parseRepository } from "parasolidts"
import { jscadToParasolid, jscadToParasolidBodies } from "../../lib"
import { normalizeColor } from "../../lib/normalize-color"
import { normalizePolygons } from "../../lib/parasolid/normalize-polygons"

test("normalizeColor accepts 8-bit RGBA black and near-black colors whose alpha is > 1", () => {
  expect(normalizeColor([0, 0, 0, 255])).toEqual([0, 0, 0])
  expect(normalizeColor([1, 1, 1, 255])).toEqual([1 / 255, 1 / 255, 1 / 255])
  expect(normalizeColor([0, 0, 0, 1])).toEqual([0, 0, 0])
  expect(() => normalizeColor([0, 0, 0, 256])).toThrow(/color/i)
  expect(() => normalizeColor([-1, 0, 0, 255])).toThrow(/color/i)

  const bodies = jscadToParasolidBodies({
    ...jscad.primitives.cube({ size: 2 }),
    color: [0, 0, 0, 255],
  })
  expect(bodies[0]!.color).toEqual([0, 0, 0])
})

test("preparePolygons collapses consecutive welded micro-edge vertices while rejecting non-adjacent duplicates", () => {
  const cube = jscad.primitives.cube({ size: 2 })
  const rawPolygons = jscad.geometries.geom3
    .toPolygons(cube)
    .map((polygon) =>
      polygon.vertices.map((vertex) => [...vertex] as [number, number, number]),
    )
  const p0 = rawPolygons[0]![0]!
  const p1 = rawPolygons[0]![1]!
  const nearP0: [number, number, number] = [
    p0[0] + (p1[0] - p0[0]) * 1e-8,
    p0[1] + (p1[1] - p0[1]) * 1e-8,
    p0[2] + (p1[2] - p0[2]) * 1e-8,
  ]
  rawPolygons[0]!.splice(1, 0, nearP0)

  const normalized = normalizePolygons(rawPolygons, { units: "mm" })
  expect(normalized[0]!).toHaveLength(4)

  const solid = {
    polygons: rawPolygons.map((vertices) => ({ vertices })),
  }
  const repository = parseRepository(jscadToParasolid(solid, { units: "mm" }))
  expect(repository.fullyParsed).toBe(true)
  expect(repository.bodies).toHaveLength(1)

  const bowtie: [number, number, number][][] = [
    [
      [0, 0, 0],
      [2, 0, 0],
      [2, 2, 0],
      [0, 0, 0],
      [0, 2, 0],
    ],
    [
      [0, 0, 0],
      [0, 2, 0],
      [0, 0, 2],
    ],
    [
      [0, 0, 0],
      [0, 0, 2],
      [2, 0, 0],
    ],
    [
      [2, 0, 0],
      [0, 0, 2],
      [2, 2, 0],
    ],
  ]
  expect(() => normalizePolygons(bowtie, { units: "mm" })).toThrow(
    "distinct vertices",
  )
})
