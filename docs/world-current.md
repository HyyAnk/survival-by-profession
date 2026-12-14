# H3 World Atlas release

Use the shared checkout for publication. Run `node pipeline/atlas/downtown-build.mjs` or open `Mo The Gioi.bat`. Allow several minutes for a full build. A failed build exits with an error and leaves the previous complete release intact. The launcher stops on error. W11, W12, countryside, draft, junction, seaport and waterfront entry points all invoke the same full build. Area arguments to those old commands no longer restrict the build.

## What gets published

The active catalogue is `channel/atlas/build/current.json`. Its content identifier selects one immutable directory under `build/releases/` containing the geography, connections, layouts, terrain shade and distant-city assets. W numbers describe individual generators. They are unsuitable for ordering releases. The approved V2 source schema and layout coordinate contract remain intact. The revised geography is included as a snapshot with `targetVersion: 3`. This local release does not overwrite the frozen Atlas.

The regional report supplies 21 layouts. The junction report adds 16 areas and Saltmere supplies one seaport. The waterfront report replaces nine declared parents with matching frames and adds two new areas. The result covers 40 primary areas in six cities. Maritime activity overlays six areas. Episode-specific cuts are counted separately. The tunnel entrance south of Corrin uses `ALD_corrin_tunnel`. The regional scene uses `ALD_corrin`.

## Updating the world

1. Edit the relevant source generator or engine module in a checkout based on current shared work. Reconcile overlapping changes before copying work back. Keep the frozen Atlas, W5 inputs, test fixtures, generator intermediates and existing episode assets intact.
2. Add any new product to the full build and its release checks in `pipeline/atlas/current/publish.mjs`. Declare a replacement by its exact parent and verify the shared frame. Update the expected coverage and tests when adding areas.
3. Run the complete build, then `node --test "pipeline/atlas/current/*.test.mjs"`. Inspect the feature in the shared viewer. Use stable area names in links and new scene files.
4. Treat loose files under `build/layout`, `build/far`, `build/terrain/shade` and `build/draft` as intermediate products. Changes there do not publish an update. Use `current()` once per operation and pass that release to `layoutFile` or `assetFile` to keep related reads together.

Only one build can hold `build/.publish.lock`. If a process was interrupted, check the recorded PID and verify no release build is active before clearing an abandoned lock. A mismatch in a report, origin, binary length or terrain stamp aborts publication. Fix the input or regenerate the affected cache, then rerun the full build.
