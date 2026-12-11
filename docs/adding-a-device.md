# Adding a Sony device

Each new model ships in its own release and goes through every step below, in order.

1. **Protocol notes** in `docs/protocol/<model>_profile.md`: recorded replies, what differs from the closest supported model.
2. **App support**: `EarbudModel` entry (name pattern, `headphones`, batteries), protocol differences, copy that follows `noun` / `titleNoun` / `wakeHint`.
3. **Simulator profile** `<Model>Profile.kt` from recorded replies, and `Simulated<Model>Test.kt`.
4. **3D model** `app/src/main/assets/hero3d/<id>.js`, one line in `DEVICES` in `hero3d.js`. Headphones stand upright, headband on top.
5. **Reference board and silhouette overlay (required, every time).**
   - Board: real photo left, our render right, same angle, numbered pairs, covering front, 3/4, side, back, top, inside, every hinge or slider, buttons, ports, mics, case, folded.
   - Silhouette overlay: fit our camera to each reference silhouette and compose the overlay (`branding/render/c710n/tools/board.mjs` + `compose_board.py`; red = real only, blue = ours only, grey = both, IoU per angle).
   - Close-up crops for parts a silhouette can't show: logos, slits, buttons, seams, sleeves, loops.
   - Iterate until no red or blue bands remain at any part and every close-up matches. Review the board yourself, part by part, at full size, never at hero size. Only then show it.
6. **Renders** with the model's tools in `branding/render/<id>/tools/`: stills, setup clips (not cropped), turntable, every finish.
7. **Art** in `SunDesign.kt` (`<id>Art`), checked on the emulator.
8. **Version**, CHANGELOG, README.
9. **Branch and PR**, then the 4-pronged review (reuse, simplification, efficiency, altitude), green `build`, merge.
10. **Phone check**: the release build on the owner's phone, owner's OK, then the signed GitHub release `SunPods-vX.Y.Z.apk`.
