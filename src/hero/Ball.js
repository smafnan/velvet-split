/**
 * hero/Ball.js — the bowling ball. Polished black chrome with an ultraviolet
 * core: the swirl texture is the emissive map as well as the colour map, so the
 * violet veins glow from inside the sphere while the black takes the room's
 * specular. The finger holes live in the procedural texture.
 */
import * as THREE from 'three'
import { createBallTexture } from './textures.js'

export const BALL_RADIUS = 0.24

export function createBall(isMobile) {
  const geo = new THREE.SphereGeometry(
    BALL_RADIUS,
    isMobile ? 40 : 56,
    isMobile ? 28 : 40
  )
  const tex = createBallTexture(isMobile)
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    emissive: 0x6e3bff,
    emissiveMap: tex, // only the violet veins glow; the black stays black
    emissiveIntensity: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    roughness: 0.16,
    metalness: 0.35,
    envMapIntensity: 1.6,
  })
  return new THREE.Mesh(geo, mat)
}
