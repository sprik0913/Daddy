# Kerf: fab calculator

A shop calculator for steel fabrication, structural steel and automation builds. It's one HTML file that works offline. Open `index.html` in any browser, or put it on any static host.

Every length field reads shop notation: `12' 3-1/2"`, `3 1/2`, `5'-6"`, `40mm`, `10'/3`, `(20' - 3-1/4") / 4`.
Results round to the tape resolution you pick (1/8 to 1/64). A small +/− means the true value is a hair over or under.

**Layout**: tape calculator, fraction ⇄ decimal, right triangle, square check, even spacing (pickets), bolt circle, stair stringer (IBC/IRC/OSHA), arc & radius with layout offsets, cylinder & cone flat patterns.
**Material**: steel weight & cost for 12 shapes, job takeoff list, cut list optimizer with kerf.
**Structural**: W-beam sizer (ASD, bending/shear/deflection), W / pipe / channel tables.
**Weld & bolt**: fillet weld strength (AISC J2), weld wire & arc time, bolt torque / turn-of-nut / hole & wrench table.
**Sheet metal**: gauge chart, bend allowance & deduction, press brake tonnage.
**Automation**: air & hydraulic cylinders, motor & gearbox, pulleys & sprockets, lead screw & stepper, conveyor speed.
**Shop**: drill & cutter speeds, unit converter.

Section properties and code values are built-in references for quick checks. Verify against the AISC Manual, RCSC and your engineer of record before you build anything that people rely on.

`kerf.html` is the same page without the document wrapper (used for the hosted artifact). `index.html` is the standalone file.
