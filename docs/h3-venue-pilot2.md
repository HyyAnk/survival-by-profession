# Pilot 2 — script-driven H3 rehearsal

Run `node pipeline/h3/venue-pilot2.mjs` from the checkout root. It uses the existing H3 dependencies, Python with Pillow and Playwright, local Chromium or Chrome, and a built Atlas layout at `channel/atlas/build/layout/ALD_hospital.json`. A missing mapped entrance stops the run. Four other sites use explicit test shells.

The [first script](../pipeline/h3/venue/fit/fixtures/script.json) and [return episode](../pipeline/h3/venue/fit/fixtures/return.json) exercise [P0h through P0l](h3-venue-script-fit.md). Each invocation creates an isolated `scratchpad/w10-pilot2/run-*` and prints its path. The Pilot keeps the original building modules, production episodes, approvals and Atlas unchanged.

## Acceptance

| Case | Evidence required | Deliberate failure |
|---|---|---|
| Hospital | Detect the existing lobby's architectural gaps. Fit the alternative to the same shell, frame both actors and check the ray both ways through glass to level 3. Measure the stair route. | Opaque glazing |
| Exhibition hall | Project all corners of a 12 × 8 × 4 m display throughout the orbit. Check the 2 m strip on all sides. | 15° lens clips the volume |
| House | Expose the hatch, frame three descending treads and follow the supported path below ground. | Closed hatch |
| Hotel | Frame the actor and four points on the rooftop pool surface. Confirm access to the deck. | Water volume removed |
| Station | Two staggered platform transfers, twelve standing marks clear of the routes and rail bed, one continuous camera path with its measured timing. | Simultaneous departure |
| Hospital return | Reuse the same geometry and predecessor chain from day 1 to day 6 and day 20 across two episodes. | A regenerated, wider lobby must be rejected without changing the registry |

## Inspect a run

- `report.json` appears only after the case checks, negative controls, H3 builds, camera gates and browser capture succeed. It records the versions, measurements, control results and preview timings.
- `requirements.json`, `base.json`, `baseline.json`, `variants.json`, `rehearsal.json` and `history/venue-bindings.json` retain the intermediate evidence. The first rehearsal leaves the return unresolved until the registry supplies its predecessor.
- `contact.jpg` shows six representative views. Each directory in `stages/` contains H3 inputs, the built `video/index.html` and sampled `view-*.jpg` images. The two moving takes are checked for changing images. The station samples include both landing turns.
- Seven visits are bound. Six measured takes cover the five locations and the cross-episode return. The first episode's repeat visit is verified through its binding. An extra `05-transfer-detail` inspection shows the standing marks separately from the first-person transfer.

This is a geometric preview. The red volume represents the exhibit envelope. Actor travel times come from a path simulation. The preview uses idle figures and moving cameras. Recheck dressed geometry, performed motion and camera visibility before using these shots in production. The hospital alternative still needs review for integration with retained wards.

Run `node --test pipeline/h3/venue/fit/*.test.mjs pipeline/h3/venue/catalog.test.mjs` and `python -X utf8 pipeline/h3/venue/test_sheets.py` for the focused regression checks.
