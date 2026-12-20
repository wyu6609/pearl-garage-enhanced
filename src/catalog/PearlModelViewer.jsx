import React from 'react'
import { Group } from 'three'
import { makePearl } from '../model/body'
import { makeWheels } from '../pearlWheels'
import ProfileViewer from './ProfileViewer'

function createStationaryPearl() {
  const model = new Group()
  model.name = 'Pearl · RAV4 Hybrid SE'
  model.add(makePearl().body, makeWheels())
  return model
}

export default function PearlModelViewer({ car }) {
  return (
    <ProfileViewer
      car={car}
      makeModel={createStationaryPearl}
      frontAxis={-1}
      description="Pearl’s original 3D reconstruction, including its custom exterior. The axle spacing is modeled at 105.9 in. The customized body and tire tread are illustrative; factory dimensions are listed separately."
    />
  )
}
