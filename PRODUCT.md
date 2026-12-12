# Mars Explorer

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Curious visitors discovering Mars missions. No prior knowledge of the spacecraft or Martian geography is assumed.

## Product Purpose

Visitors explore the missions that reached the Martian surface. A landing site connects each mission’s story, outcome and photographs to a place on the planet.

## Capabilities and Constraints

The interactive globe runs in a desktop browser at widths of 1024 pixels and above. Visitors can rotate Mars, inspect individual sites, browse missions, enlarge photographs and follow further reading. Both mouse and keyboard navigation must work throughout the experience.

## Evidence on Hand

The mission archive and coordinates live in `src/assets/surfacemissions.json`. Use its entries, including unsuccessful landings, for mission claims. The project supplies the photographs in `public/images` and the planetary maps in `public/textures`.

## Product Principles

- Introduce the missions in plain language.
- Keep the connection between each spacecraft and its destination visible.
- Let visitors enter the globe without a tutorial.
