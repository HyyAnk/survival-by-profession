# Motion capture sources (H3)

`raw/` holds the BVH files as downloaded (2026-12-09: 28 CMU + 10 Bandai files, 36 MB — single clips, not the whole repositories). `import.json` lists which moves are taken from them;
`node pipeline/h3/mocap-import.mjs` retargets those to the rig and writes `channel/h3/engine/clips/mocap.js`.

| Folder | Source | Licence |
|---|---|---|
| `raw/cmu/` | CMU Graphics Lab Motion Capture Database, BVH conversion by B. Hahne (cgspeed), mirror https://github.com/sfd158/cmu-mocap | "This data is free for use in research and commercial projects worldwide" (mocap.cs.cmu.edu, quoted in the mirror's READMEFIRST.txt). CMU asks for the acknowledgment: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." |
| `raw/bandai/` | Bandai Namco Research Motion Dataset 1, https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset | Public licence: CC BY-NC 4.0 (non-commercial). The channel owner stated on 2026-12-09 that they hold separate permission to use it in all their projects — keep that written permission on file. |

Files in `raw/` are data from outside: only `mocap-import.mjs` reads them (as text).
