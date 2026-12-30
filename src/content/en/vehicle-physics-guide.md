---
title: "How Vehicle Physics Changed | Inside the Full Rewrite"
description: "The vehicle simulation was rewritten for every vehicle type. Aircraft calculate each wing, propeller and control surface, and damage feeds back into handling. Developer comments and hands-on observations, kept separate."
pubDate: 2026-12-30T08:45:00+09:00
image: /assets/thumb-vehicle-physics-guide.webp
category: system
related: [vehicle-customization, vehicle-storage-system, fastest-car-and-bike, aircraft-controls]
sources: []
draft: false
---

Vehicles feel heavier than in the last game, and damage changes how they drive, because the simulation itself was rewritten for every vehicle type. Comments from the technical lead explain why.

Physics technical director Ben Lyons told multiple outlets that the team "completely rewrote the vehicle simulation for every vehicle type," aiming for more detail, realism, authenticity and believability.

## Aircraft are simulated part by part

- Wings, propellers, control surfaces and engines are calculated individually
- Turbulence from clouds and weather affects all of them
- Damage and breakage also feed back part by part

According to Lyons, damage to each individual part of an aircraft is simulated in more realistic and variable ways. Players have to fight those effects to avoid crashing.

The background is unusual, too. TechRadar reports that after the last game, part of the team built and raced a real car, winning its class at the Nürburgring 24 Hours.

## Storms and wind connect to the terrain

- Severe weather buffets planes and helicopters
- Staying in a storm too long causes light damage
- Water stays calmer in the lee of islands and buildings

Rockstar North co-head Aaron Garbut reportedly described the weather side in Edge magazine. Wind, clouds and waves are linked, and shelter from terrain changes how a boat rides.

Put together, the two accounts show airborne turbulence and sea swell coming out of one weather system.

## Car damage also changes the drive

- A car bent in a high-speed crash no longer tracks straight
- Wheels can tear off, leaving the car running on its brake discs
- Cars feel more grounded and take longer to reach top speed

This part comes from hands-on reporting, not developer comments. Traxion's testing described a rear wheel ground down to the disc, wobbling as it turned.

IGN's comparison coverage also noted panels crumpling and parts falling off. Lyons only claimed per-part damage for aircraft, so cars should be read separately.

> [!TIP]
> If vehicle damage is slowing you down, check the reduced vehicle damage option under Settings > Gameplay. Overseas guides report that it exists.

## Where you will feel the difference

- A wing dented on takeoff keeps hurting stability afterwards
- Crossing a storm means constant corrective inputs
- A wrecked getaway car loses straight-line stability first

PC Gamer's hands-on account describes fighting the wind across the map in a seaplane, with a wing dent from takeoff making stability worse. The developer comments and the hands-on feel line up here.

> [!WARNING]
> Lyons published no numbers for the simulation's fidelity. This article does not claim any either.

See [aircraft controls](/en/howto/aircraft-controls/) for the basics and [fastest cars and bikes](/en/system/fastest-car-and-bike/) for how performance differs by vehicle.
