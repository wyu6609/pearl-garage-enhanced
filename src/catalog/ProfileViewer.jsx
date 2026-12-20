import React, { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createCatalogModel } from './catalog-model'
import { carName } from './cars'
import { defaultViewpoint, viewpointPosition, viewpoints } from './viewpoints.js'

export default function ProfileViewer({ car, makeModel = createCatalogModel, frontAxis = 1, description }) {
  const mount = useRef(null)
  const commands = useRef(null)
  const [failed, fail] = useState(false)
  const [visiblePreset, setVisiblePreset] = useState(defaultViewpoint)

  useEffect(() => {
    const host = mount.current
    let renderer
    try {
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    } catch {
      fail(true)
      return
    }
    let vehicle
    try {
      vehicle = makeModel(car)
    } catch {
      renderer.dispose()
      renderer.forceContextLoss()
      fail(true)
      return
    }
    const scene = new T.Scene()
    scene.background = new T.Color(0x172130)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8))
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)
    const camera = new T.PerspectiveCamera(34, 1, .03, 80)
    camera.position.set(...viewpointPosition(defaultViewpoint, frontAxis))
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, .78, 0)
    controls.minDistance = 5.5
    controls.maxDistance = 13.5
    controls.maxPolarAngle = Math.PI / 2 - .025
    controls.enablePan = false
    controls.update()
    const render = () => renderer.render(scene, camera)
    const lamp = new T.DirectionalLight(0xddefff, 2.7)
    lamp.position.set(frontAxis * 5, 7, 4)
    const fill = new T.DirectionalLight(0x8db5ff, 1.5)
    fill.position.set(frontAxis * -4, 3, -5)
    const grid = new T.GridHelper(20, 20, 0x495a73, 0x31405a)
    scene.add(new T.HemisphereLight(0xe5f5ff, 0x6f7180, 2.2), lamp, fill, grid, vehicle)
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
      render()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    controls.addEventListener('change', render)
    const clearPreset = () => setVisiblePreset(null)
    controls.addEventListener('start', clearPreset)
    const lost = (event) => { event.preventDefault(); fail(true) }
    const restored = () => { fail(false); resize() }
    renderer.domElement.addEventListener('webglcontextlost', lost)
    renderer.domElement.addEventListener('webglcontextrestored', restored)
    const turn = (radians) => {
      clearPreset()
      const offset = camera.position.clone().sub(controls.target)
      offset.applyAxisAngle(camera.up, radians)
      camera.position.copy(controls.target).add(offset)
      controls.update()
    }
    const usePreset = (preset) => {
      // Programmatic views share the same framing for every model. They move only
      // the camera and do not animate, mutate or replace the vehicle.
      camera.position.set(...viewpointPosition(preset, frontAxis))
      controls.update()
      render()
      setVisiblePreset(preset)
    }
    commands.current = { left: () => turn(.32), right: () => turn(-.32), preset: usePreset, reset: () => usePreset(defaultViewpoint) }
    resize()
    return () => {
      commands.current = null
      observer.disconnect()
      controls.removeEventListener('change', render)
      controls.removeEventListener('start', clearPreset)
      controls.dispose()
      renderer.domElement.removeEventListener('webglcontextlost', lost)
      renderer.domElement.removeEventListener('webglcontextrestored', restored)
      const buffers = new Set(), materials = new Set()
      scene.traverse((node) => {
        if (node.geometry) buffers.add(node.geometry)
        for (const material of [node.material].flat()) if (material) materials.add(material)
      })
      buffers.forEach((value) => value.dispose())
      const textures = new Set()
      materials.forEach((value) => {
        Object.values(value).forEach((property) => { if (property?.isTexture) textures.add(property) })
        value.dispose()
      })
      textures.forEach((texture) => texture.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }, [car, makeModel, frontAxis])

  return (
    <div className="catalog-3d" role="group" aria-label={`Rotatable ${carName(car)} preview`}>
      <div ref={mount} className="catalog-3d-stage" hidden={failed} />
      {failed ? (
        <p role="status">3D graphics aren’t available in this browser. The scaled profile and factory specs still work.</p>
      ) : (
        <>
          <div className="catalog-3d-controls catalog-3d-presets" role="group" aria-label="Preset viewing angles">
            {viewpoints.map(({ id, label }) => (
              <button type="button" key={id} className="secondary" aria-pressed={visiblePreset === id}
                onClick={() => commands.current?.preset(id)}>{label}</button>
            ))}
          </div>
          <div className="catalog-3d-controls" role="group" aria-label="Manual rotation">
            <button type="button" className="secondary" onClick={() => commands.current?.left()}>Rotate left</button>
            <button type="button" className="secondary" onClick={() => commands.current?.right()}>Rotate right</button>
            <button type="button" className="text-link" onClick={() => commands.current?.reset()}>Reset view</button>
          </div>
        </>
      )}
      <p>{description ?? 'Original 3D illustration using published body dimensions and wheelbase. Body details are approximations, not a factory scan.'}</p>
      {!description && (
        <p className="muted">
          Nominal tires: {car.tires[0]}/{car.tires[1]}R{car.tires[2]}.
          {car.track ? ` Front/rear track: ${car.track.join(' / ')} in.` : ' Track spacing is estimated.'}
          {car.frontOverhang != null ? ` Front overhang: ${car.frontOverhang} in.` : ' Front/rear overhang split is approximate.'}
          {car.wheelSource && <> <a href={car.wheelSource} target="_blank" rel="noreferrer">Wheel and tire source</a></>}
        </p>
      )}
    </div>
  )
}
