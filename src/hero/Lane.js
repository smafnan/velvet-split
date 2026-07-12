/**
 * hero/Lane.js — glossy maple lane, dark gutters, rails and warm-amber
 * edge-light ribbons. The lane runs from z = +3 (pin deck, behind the
 * camera) to z = -21 (past the foul line at z = -19).
 */
import * as THREE from 'three'
import { createLaneTexture, createStripTexture } from './textures.js'

export const LANE = {
  width: 2,
  length: 24,
  zNear: 3,
  zFar: -21,
  centerZ: -9,
}

export function createLane({ isMobile, anisotropy }) {
  const group = new THREE.Group()

  // ---- lane surface ----
  const tex = createLaneTexture(isMobile)
  tex.anisotropy = anisotropy
  const laneGeo = new THREE.PlaneGeometry(LANE.width, LANE.length)
  laneGeo.rotateX(-Math.PI / 2)
  const laneMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.18,
    metalness: 0.02,
    envMapIntensity: 0.85,
  })
  const lane = new THREE.Mesh(laneGeo, laneMat)
  lane.position.z = LANE.centerZ
  group.add(lane)

  // ---- surrounding hall floor (dissolves into fog) ----
  const floorGeo = new THREE.PlaneGeometry(44, 44)
  floorGeo.rotateX(-Math.PI / 2)
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0a0b10,
    roughness: 0.85,
    metalness: 0,
    envMapIntensity: 0.25,
  })
  const floor = new THREE.Mesh(floorGeo, floorMat)
  floor.position.set(0, -0.09, LANE.centerZ)
  group.add(floor)

  // ---- gutters (recessed dark gloss, both sides) ----
  const gutterGeo = new THREE.BoxGeometry(0.26, 0.09, LANE.length)
  const darkGloss = new THREE.MeshStandardMaterial({
    color: 0x0c0d12,
    roughness: 0.4,
    metalness: 0.35,
    envMapIntensity: 0.5,
  })
  for (const side of [-1, 1]) {
    const gutter = new THREE.Mesh(gutterGeo, darkGloss)
    gutter.position.set(side * 1.14, -0.055, LANE.centerZ)
    group.add(gutter)
  }

  // ---- capping rails outside the gutters ----
  const railGeo = new THREE.BoxGeometry(0.09, 0.14, LANE.length)
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, darkGloss)
    rail.position.set(side * 1.33, 0, LANE.centerZ)
    group.add(rail)
  }

  // ---- cyan edge lighting running the length of the rails ----
  const stripTex = createStripTexture()
  const stripGeo = new THREE.PlaneGeometry(0.07, LANE.length)
  stripGeo.rotateX(-Math.PI / 2)
  const stripMat = new THREE.MeshBasicMaterial({
    map: stripTex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(stripGeo, stripMat)
    strip.position.set(side * 1.33, 0.075, LANE.centerZ)
    strip.renderOrder = 1
    group.add(strip)
  }

  return { group }
}
