// 2D HTML5 Canvas renderer for Fjord Thermophile

export function renderFjord(ctx, sim) {
  const w = sim.width;
  const h = sim.height;
  const t = sim.time;
  const surf = sim.surfaceY;
  const floor = sim.floorY;

  ctx.clearRect(0, 0, w, h);

  // 1. Cold Arctic sky with twilight gradient, stars, moon halo & aurora
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surf + 16);
  skyGrad.addColorStop(0, "#040a16");
  skyGrad.addColorStop(0.35, "#0a1d33");
  skyGrad.addColorStop(0.72, "#153652");
  skyGrad.addColorStop(1, "#2a5574");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surf + 16);

  // Twinkling stars
  for (let i = 0; i < 42; i++) {
    const sx = (i * 197.3) % w;
    const sy = ((i * 73.1) % (surf * 0.62)) + 6;
    const twinkle = 0.35 + 0.65 * Math.sin(t * (1.2 + (i % 5) * 0.3) + i * 2.1);
    const sr = i % 7 === 0 ? 1.8 : 1.0;
    ctx.fillStyle = `rgba(220, 240, 255, ${twinkle * 0.7})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pale Arctic moon & cold atmospheric halo
  const moonX = w * 0.74;
  const moonY = surf * 0.34;
  const moonHalo = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, surf * 0.65);
  moonHalo.addColorStop(0, "rgba(215, 242, 255, 0.42)");
  moonHalo.addColorStop(0.25, "rgba(130, 205, 240, 0.16)");
  moonHalo.addColorStop(1, "rgba(90, 165, 210, 0)");
  ctx.fillStyle = moonHalo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, surf * 0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e6f6ff";
  ctx.beginPath();
  ctx.arc(moonX, moonY, Math.max(10, surf * 0.085), 0, Math.PI * 2);
  ctx.fill();

  // Aurora borealis ribbons
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 3; i++) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "rgba(56, 228, 174, 0)");
    grad.addColorStop(0.28 + i * 0.14, i === 1 ? "rgba(103, 212, 255, 0.24)" : "rgba(56, 228, 174, 0.24)");
    grad.addColorStop(0.68, "rgba(140, 225, 255, 0.12)");
    grad.addColorStop(1, "rgba(56, 228, 174, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, surf * 0.68);
    for (let x = 0; x <= w; x += 36) {
      const wave = Math.sin(x * 0.007 + t * (0.35 + i * 0.18) + i * 1.4) * 16;
      ctx.lineTo(x, surf * (0.18 + i * 0.12) + wave);
    }
    ctx.lineTo(w, surf * 0.72);
    ctx.lineTo(0, surf * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Distant snowy mountain range (layer 1 - atmospheric blue)
  drawMountainRange(ctx, w, surf, 0.26, 0.14, "#1a3c58", "#7db1d1", 1.2, 0.85);

  // Midground jagged peaks with snow caps (layer 2)
  drawMountainRange(ctx, w, surf, 0.18, 0.24, "#122b42", "#cde7f5", 2.7, 0.65);

  // Cascading glaciers pouring between the mountains into the fjord
  drawGlacier(ctx, w * 0.24, surf, Math.min(180, w * 0.16), surf * 0.62);
  drawGlacier(ctx, w * 0.78, surf, Math.min(200, w * 0.18), surf * 0.66);

  // Central distant water channel disappearing into the fjord mist
  const chGrad = ctx.createLinearGradient(w * 0.5, surf * 0.55, w * 0.5, surf + 4);
  chGrad.addColorStop(0, "rgba(180, 225, 245, 0.48)");
  chGrad.addColorStop(0.5, "rgba(42, 108, 148, 0.78)");
  chGrad.addColorStop(1, "rgba(14, 54, 82, 0.92)");
  ctx.fillStyle = chGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.46, surf * 0.56);
  ctx.quadraticCurveTo(w * 0.51, surf * 0.72, w * 0.34, surf + 2);
  ctx.lineTo(w * 0.66, surf + 2);
  ctx.quadraticCurveTo(w * 0.52, surf * 0.74, w * 0.53, surf * 0.56);
  ctx.closePath();
  ctx.fill();

  // Foreground steep fjord headlands with snow ridges
  drawHeadland(ctx, 0, surf, Math.min(240, w * 0.22), surf * 0.82, true);
  drawHeadland(ctx, w, surf, Math.min(240, w * 0.22), surf * 0.84, false);

  // Cold mist drifting along the fjord horizon / water channels
  const mistGrad = ctx.createLinearGradient(0, surf - 36, 0, surf + 8);
  mistGrad.addColorStop(0, "rgba(175, 220, 245, 0)");
  mistGrad.addColorStop(0.65, "rgba(175, 220, 245, 0.22)");
  mistGrad.addColorStop(1, "rgba(175, 220, 245, 0.08)");
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, surf - 36, w, 44);

  // Falling snow above surface
  ctx.fillStyle = "rgba(228, 246, 255, 0.82)";
  for (const s of sim.snow) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Deep fjord water column
  const waterGrad = ctx.createLinearGradient(0, surf, 0, h);
  waterGrad.addColorStop(0, "#0b2e47");
  waterGrad.addColorStop(0.35, "#071f33");
  waterGrad.addColorStop(0.78, "#051423");
  waterGrad.addColorStop(1, "#040c16");
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, surf, w, h - surf);

  // Subtle surface caustics
  ctx.save();
  ctx.strokeStyle = "rgba(130, 220, 250, 0.09)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const cx = ((i + 0.5) / 6) * w + Math.sin(t * 0.4 + i * 1.4) * 40;
    const beam = ctx.createLinearGradient(cx, surf, cx + 24, floor * 0.75);
    beam.addColorStop(0, "rgba(120, 220, 255, 0.11)");
    beam.addColorStop(1, "rgba(120, 220, 255, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 26, surf);
    ctx.lineTo(cx + 26, surf);
    ctx.lineTo(cx + 86, floor * 0.78);
    ctx.lineTo(cx - 56, floor * 0.78);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 3. Hydrothermal heat plumes (additive warm glow)
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const v of sim.vents) {
    const surge = v.surgeTimer > 0 ? 1.4 : 1.0;
    const plumeH = (v.colonized ? 260 : 210) * surge + Math.sin(t * 2 + v.phase) * 18;
    const plumeW = (v.colonized ? 96 : 76) * surge;
    const g = ctx.createRadialGradient(v.x, v.y - v.height * 0.9, 8, v.x, v.y - plumeH * 0.48, plumeH);
    g.addColorStop(0, v.surgeTimer > 0 ? "rgba(255, 220, 110, 0.42)" : "rgba(255, 138, 66, 0.28)");
    g.addColorStop(0.45, v.colonized ? "rgba(255, 116, 62, 0.15)" : "rgba(255, 102, 48, 0.1)");
    g.addColorStop(1, "rgba(255, 90, 30, 0)");

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(
      v.x + Math.sin(t * 1.1 + v.phase) * 10,
      v.y - plumeH * 0.42,
      plumeW,
      plumeH * 0.7,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();

  // 4. Cold glacial downwelling plumes under ice
  for (const f of sim.ice) {
    const alpha = 0.22 * (1 - f.melt * 0.7);
    const cg = ctx.createLinearGradient(f.x, f.y, f.x, f.y + 190);
    cg.addColorStop(0, `rgba(115, 225, 255, ${alpha})`);
    cg.addColorStop(1, "rgba(115, 225, 255, 0)");
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(f.x - f.w * 0.42, f.y + f.h * 0.5);
    ctx.lineTo(f.x + f.w * 0.42, f.y + f.h * 0.5);
    ctx.lineTo(f.x + f.w * 0.65, f.y + 190);
    ctx.lineTo(f.x - f.w * 0.65, f.y + 190);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Fjord basalt side cliffs
  drawCliff(ctx, 0, surf - 24, floor + 20, 74, true);
  drawCliff(ctx, w, surf - 24, floor + 20, 74, false);

  // 5b. Narrow glacier channel walls (Level 2+ obstacles)
  for (const o of sim.obstacles || []) {
    const g = ctx.createLinearGradient(o.x - o.w * 0.5, o.y, o.x + o.w * 0.5, o.y + o.h);
    g.addColorStop(0, "rgba(195, 238, 255, 0.92)");
    g.addColorStop(0.55, "rgba(95, 178, 218, 0.88)");
    g.addColorStop(1, "rgba(38, 96, 134, 0.92)");
    ctx.fillStyle = g;
    ctx.strokeStyle = "rgba(155, 228, 255, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(o.x - o.w * 0.5, o.y, o.w, o.h, o.fromTop ? [0, 0, 14, 14] : [14, 14, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Vertical ice facet highlight
    ctx.fillStyle = "rgba(235, 250, 255, 0.25)";
    ctx.fillRect(o.x - o.w * 0.28, o.y + 6, o.w * 0.16, Math.max(8, o.h - 12));
  }

  // 6. Seafloor terrain
  ctx.fillStyle = "#08131d";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, floor - 4);
  for (let x = 0; x <= w; x += 36) {
    const bump = Math.sin(x * 0.017) * 6 + Math.cos(x * 0.043) * 3;
    ctx.lineTo(x, floor + bump);
  }
  ctx.lineTo(w, floor - 4);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // 6b. Locked auxiliary doors (powered by collected cooling embers)
  for (const d of sim.doors) {
    const halfW = d.w * 0.5;
    const halfH = d.h * 0.5;
    const slide = d.openProgress * (halfW - 4);

    ctx.save();
    ctx.translate(d.x, d.y);

    // Warm chamber glow peeking through when unlocked
    if (d.unlocked) {
      const chGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
      chGlow.addColorStop(0, "rgba(255, 214, 120, 0.55)");
      chGlow.addColorStop(1, "rgba(255, 126, 71, 0)");
      ctx.fillStyle = chGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer steel bulkhead frame
    ctx.fillStyle = "#162a3d";
    ctx.strokeStyle = d.unlocked ? "#38e4ae" : "#67a4c4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-halfW - 5, -halfH - 5, d.w + 10, d.h + 10, 6);
    ctx.fill();
    ctx.stroke();

    // Sliding door panels
    ctx.fillStyle = "#263f54";
    ctx.fillRect(-halfW, -halfH, Math.max(3, halfW - slide), d.h);
    ctx.fillRect(slide, -halfH, Math.max(3, halfW - slide), d.h);

    // Glowing ember lock sockets
    for (let i = 0; i < d.cost; i++) {
      const sy = -10 + i * 20;
      const lit = d.unlocked || (sim.emberCount || 0) > i;
      ctx.fillStyle = lit ? "#ffd166" : "rgba(103, 212, 255, 0.25)";
      ctx.beginPath();
      ctx.arc(0, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Status label above door (shows both cooling embers and energy needed)
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    if (d.unlocked) {
      ctx.fillStyle = "#6fffe9";
      ctx.fillText("OPEN", 0, -halfH - 12);
    } else {
      const hasEmbers = (sim.emberCount || 0) >= d.cost;
      const hasEnergy = Math.floor(sim.energy) >= (d.energyCost || 30);
      ctx.fillStyle = hasEmbers && hasEnergy ? "#ffd166" : "#a8d6eb";
      ctx.fillText(`F · ${sim.emberCount || 0}/${d.cost}◆ · ${Math.floor(sim.energy)}/${d.energyCost || 30}⚡`, 0, -halfH - 12);
    }

    ctx.restore();
  }

  // 7. Hydrothermal chimneys & colonized mats
  for (const v of sim.vents) {
    const baseW = v.width;
    const chH = v.height;
    ctx.fillStyle = "#16212c";
    ctx.beginPath();
    ctx.moveTo(v.x - baseW, v.y + 6);
    ctx.lineTo(v.x - baseW * 0.46, v.y - chH);
    ctx.lineTo(v.x + baseW * 0.46, v.y - chH);
    ctx.lineTo(v.x + baseW, v.y + 6);
    ctx.closePath();
    ctx.fill();

    // Glowing vent mouth
    const glow = ctx.createRadialGradient(v.x, v.y - chH, 2, v.x, v.y - chH, 22);
    glow.addColorStop(0, v.surgeTimer > 0 ? "#fff4b8" : "#ffd166");
    glow.addColorStop(0.5, "#ff7e47");
    glow.addColorStop(1, "rgba(255, 90, 40, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(v.x, v.y - chH, 22, 0, Math.PI * 2);
    ctx.fill();

    // Colonized bioluminescent microbial mat
    if (v.colonized) {
      ctx.strokeStyle = "rgba(56, 228, 174, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(v.x, v.y - chH * 0.15, baseW * 0.72, Math.PI, 0);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 209, 102, 0.75)";
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(v.x + i * 7, v.y - chH + 4 + Math.sin(t * 3 + i) * 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 8. Ambient rising bubbles
  ctx.strokeStyle = "rgba(180, 235, 255, 0.25)";
  ctx.lineWidth = 1;
  for (const b of sim.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 9. Mineral nutrient specks
  for (const n of sim.nutrients) {
    const pulse = 1 + Math.sin(n.phase) * 0.22;
    ctx.fillStyle = "rgba(56, 228, 174, 0.25)";
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8affdf";
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // 9b. Glowing cooling embers around floating glacier platforms
  for (const em of sim.embers) {
    const flicker = 0.8 + Math.sin(em.phase * 1.8) * 0.25;
    const outer = em.warm ? "rgba(255, 165, 80, 0.34)" : "rgba(103, 212, 255, 0.34)";
    const core = em.warm ? "#ffe49e" : "#b8f2ff";

    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(em.x, em.y, em.r * 2.8 * flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(em.x, em.y);
    ctx.rotate(em.phase * 0.4);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -em.r * 1.3);
    ctx.lineTo(em.r * 0.9, 0);
    ctx.lineTo(0, em.r * 1.3);
    ctx.lineTo(-em.r * 0.9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 10. Glacial ice floes near surface
  // 9c. Larger moving calving icebergs (dangerous route blockages)
  for (const b of sim.bergs || []) {
    const bob = Math.sin(t * 1.1 + b.phase) * 3;
    const bx = b.x;
    const by = b.y + bob;
    const hw = b.w * 0.5;

    ctx.save();
    ctx.translate(bx, by);

    // Towering snow-white peak above the water
    ctx.fillStyle = "#dff5ff";
    ctx.strokeStyle = "#88c9e8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.85, 2);
    ctx.lineTo(-hw * 0.45, -b.aboveH * 0.72);
    ctx.lineTo(-hw * 0.08, -b.aboveH);
    ctx.lineTo(hw * 0.36, -b.aboveH * 0.65);
    ctx.lineTo(hw * 0.88, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Deep submerged glacial keel blocking underwater routes
    const keelGrad = ctx.createLinearGradient(0, 0, 0, b.keelH);
    keelGrad.addColorStop(0, "rgba(155, 226, 252, 0.82)");
    keelGrad.addColorStop(0.55, "rgba(62, 148, 192, 0.8)");
    keelGrad.addColorStop(1, "rgba(22, 74, 112, 0.88)");
    ctx.fillStyle = keelGrad;
    ctx.strokeStyle = "rgba(140, 224, 255, 0.65)";
    ctx.beginPath();
    ctx.moveTo(-hw * 0.85, 0);
    ctx.lineTo(hw * 0.88, 0);
    ctx.lineTo(hw * 0.68, b.keelH * 0.62);
    ctx.lineTo(hw * 0.12, b.keelH);
    ctx.lineTo(-hw * 0.52, b.keelH * 0.78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
  for (const f of sim.ice) {
    const scale = 1 - f.melt * 0.45;
    const iw = f.w * scale;
    const ih = f.h * scale;
    const iy = f.y + f.depthOffset;
    ctx.save();
    ctx.translate(f.x, iy);
    ctx.fillStyle = "rgba(205, 242, 255, 0.88)";
    ctx.strokeStyle = "rgba(110, 205, 245, 0.8)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-iw * 0.5, -ih * 0.25);
    ctx.lineTo(-iw * 0.22, -ih * 0.65);
    ctx.lineTo(iw * 0.28, -ih * 0.55);
    ctx.lineTo(iw * 0.5, -ih * 0.1);
    ctx.lineTo(iw * 0.34, ih * 0.6);
    ctx.lineTo(-iw * 0.28, ih * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 10b. Floating glacier platforms with thermophile machines & glowing heat indicators
  for (const r of sim.rigs) {
    const bob = Math.sin(t * 1.6 + r.phase) * 3;
    const rx = r.x;
    const ry = r.y + bob;
    const heatNorm = Math.max(0, Math.min(1, r.heat / 100));
    const heatColor =
      heatNorm > 0.65 ? "#ff7e47" : heatNorm > 0.38 ? "#ffd166" : "#67d4ff";
    const glowRgb =
      heatNorm > 0.65 ? "255, 126, 71" : heatNorm > 0.38 ? "255, 209, 102" : "103, 212, 255";

    ctx.save();
    ctx.translate(rx, ry);

    // Cold outer gradient ring around the floating glacier platform
    const coldRing = ctx.createRadialGradient(0, 18, 42, 0, 18, 152);
    coldRing.addColorStop(0, "rgba(103, 212, 255, 0)");
    coldRing.addColorStop(0.55, "rgba(103, 212, 255, 0.14)");
    coldRing.addColorStop(1, "rgba(103, 212, 255, 0)");
    ctx.fillStyle = coldRing;
    ctx.beginPath();
    ctx.ellipse(0, 18, 152, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mid thermal gradient ring (1.5× energy value)
    ctx.save();
    ctx.strokeStyle = "rgba(56, 228, 174, 0.2)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 18, 112, 62, 0, 0, Math.PI * 2);
    ctx.stroke();

    // High-yield inner core ring (3.0× energy value)
    ctx.strokeStyle = "rgba(255, 198, 92, 0.32)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 18, 64, 38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Dashed boundary marking the harvestable ΔT zone
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle =
      sim.harvestingRig === r ? "rgba(56, 228, 174, 0.65)" : "rgba(130, 220, 255, 0.22)";
    ctx.lineWidth = sim.harvestingRig === r ? 2 : 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 18, 146, 80, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Subtle glowing heat reflection under the glacier platform (hot inner zone)
    const underGlow = ctx.createRadialGradient(0, 10, 6, 0, 18, r.w * 0.72);
    underGlow.addColorStop(0, `rgba(${glowRgb}, ${0.26 + heatNorm * 0.2})`);
    underGlow.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = underGlow;
    ctx.beginPath();
    ctx.ellipse(0, 18, r.w * 0.72, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active ΔT energy-harvesting tether to the player rig
    if (sim.harvestingRig === r && sim.player) {
      const lx = sim.player.x - rx;
      const ly = sim.player.y - ry;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 228, 174, 0.78)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 36;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#6fffe9";
      ctx.font = "700 11px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      const tierLabel = sim.gradientTier ? ` · ${sim.gradientTier} ${sim.gradientMult}×` : "";
      ctx.fillText(`+ΔT ${Math.round(sim.deltaT)}°C${tierLabel}`, lx * 0.5, ly * 0.5 - 8);
    }

    // Floating glacier platform (crystalline ice slab)
    ctx.fillStyle = "#c8eeff";
    ctx.strokeStyle = "#76c2e4";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r.w * 0.5, -2);
    ctx.lineTo(r.w * 0.5, -2);
    ctx.lineTo(r.w * 0.44, r.h * 0.7);
    ctx.lineTo(r.w * 0.18, r.h * 1.05);
    ctx.lineTo(-r.w * 0.22, r.h * 0.95);
    ctx.lineTo(-r.w * 0.45, r.h * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Snow deck highlight
    ctx.fillStyle = "rgba(245, 252, 255, 0.9)";
    ctx.fillRect(-r.w * 0.46, -4, r.w * 0.92, 4);

    // Machine base frame
    ctx.fillStyle = "#1b3145";
    ctx.strokeStyle = "#3f627d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-28, -22, 56, 20, 4);
    ctx.fill();
    ctx.stroke();

    // Left boiler tank with glowing heat core
    ctx.fillStyle = "#263d52";
    ctx.beginPath();
    ctx.roundRect(-22, -34, 18, 28, 6);
    ctx.fill();
    ctx.stroke();

    const coreGlow = ctx.createRadialGradient(-13, -20, 2, -13, -20, 16);
    coreGlow.addColorStop(0, `rgba(${glowRgb}, 0.95)`);
    coreGlow.addColorStop(0.6, `rgba(${glowRgb}, 0.35)`);
    coreGlow.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(-13, -20, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = heatColor;
    ctx.beginPath();
    ctx.roundRect(-17, -28, 8, 16, 3);
    ctx.fill();

    // Steam chimney + rising warm vapor puffs
    ctx.fillStyle = "#344e63";
    ctx.fillRect(10, -40, 8, 20);
    for (let s = 0; s < 3; s++) {
      const puffT = (t * 0.7 + s * 0.33 + r.phase) % 1;
      const px = 14 + Math.sin(t * 2 + s * 2 + r.phase) * 5;
      const py = -44 - puffT * 26;
      ctx.fillStyle = `rgba(220, 242, 255, ${(1 - puffT) * 0.32})`;
      ctx.beginPath();
      ctx.arc(px, py, 3 + puffT * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing vertical heat indicator gauge bar
    ctx.fillStyle = "rgba(8, 20, 32, 0.85)";
    ctx.strokeStyle = "rgba(170, 220, 245, 0.45)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(22, -32, 6, 24, 3);
    ctx.fill();
    ctx.stroke();

    const fillH = Math.max(3, Math.round(heatNorm * 20));
    ctx.fillStyle = heatColor;
    ctx.shadowColor = heatColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(23.5, -10 - fillH, 3, fillH, 1.5);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Top blinking heat beacon LED
    const pulse = 0.55 + 0.45 * Math.sin(t * 5 + r.phase);
    ctx.fillStyle = r.aligned
      ? `rgba(56, 228, 174, ${0.65 + pulse * 0.35})`
      : `rgba(${glowRgb}, ${pulse})`;
    ctx.beginPath();
    ctx.arc(14, -44, 3, 0, Math.PI * 2);
    ctx.fill();

    // Rotating thermal alignment dish underneath the platform
    ctx.save();
    ctx.translate(0, 12);

    // Subtle target guide line pointing toward the nearest hydrothermal vent
    ctx.save();
    ctx.rotate(r.targetAngle);
    ctx.strokeStyle = r.aligned ? "rgba(56, 228, 174, 0.72)" : "rgba(255, 209, 102, 0.28)";
    ctx.lineWidth = r.aligned ? 2.6 : 1.3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(r.aligned ? 140 : 62, 0);
    ctx.stroke();
    ctx.restore();

    // Player-rotatable collector turret
    ctx.save();
    ctx.rotate(r.angle);
    ctx.fillStyle = r.aligned ? "#38e4ae" : "#d99b38";
    ctx.strokeStyle = "#122636";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(18, -3);
    ctx.lineTo(18, 3);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Visual alignment status badge above the rig
    ctx.font = "700 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    if (r.aligned) {
      ctx.fillStyle = "#6fffe9";
      ctx.fillText("✓ ALIGNED", 0, -52);
    } else {
      ctx.fillStyle = "rgba(215, 238, 252, 0.72)";
      ctx.fillText("Q / E ALIGN", 0, -52);
    }

    // Per-machine stored energy bar
    const eNorm = Math.max(0, Math.min(1, (r.storedEnergy || 0) / (r.maxEnergy || 100)));
    ctx.fillStyle = "rgba(6, 18, 28, 0.82)";
    ctx.strokeStyle = r.aligned ? "rgba(56, 228, 174, 0.65)" : "rgba(150, 210, 240, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-24, -66, 48, 6, 3);
    ctx.fill();
    ctx.stroke();

    if (eNorm > 0.01) {
      ctx.fillStyle = r.aligned ? "#38e4ae" : "#67d4ff";
      ctx.beginPath();
      ctx.roundRect(-23, -65, Math.max(2, 46 * eNorm), 4, 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 11. Water surface shimmer line
  ctx.strokeStyle = "rgba(165, 232, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 24) {
    const wy = surf + Math.sin(x * 0.025 + t * 2.1) * 3;
    if (x === 0) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // 12. Active Thermal Pulse rings
  for (const p of sim.pulses) {
    ctx.strokeStyle = `rgba(255, 209, 102, ${p.alpha * 0.78})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 126, 71, ${p.alpha * 0.35})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(2, p.radius - 10), 0, Math.PI * 2);
    ctx.stroke();
  }

  // 13. Companion thermophile cells
  for (const c of sim.cells) {
    const warmth = c.heat / 100;
    const glowColor = warmth > 0.38 ? `hsla(${c.hue}, 95%, 64%, 0.36)` : "rgba(103, 212, 255, 0.3)";
    const coreColor = warmth > 0.38 ? `hsl(${c.hue}, 95%, 72%)` : "#8ae2ff";

    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 14. Player: Small engineer operating a thermophile rig
  const p = sim.player;
  if (p) {
    const speed = Math.hypot(p.vx, p.vy);
    const hot = p.heat > 35;
    const facing = p.vx < -10 ? -1 : p.vx > 10 ? 1 : Math.cos(p.angle) >= 0 ? 1 : -1;
    const tilt = Math.max(-0.35, Math.min(0.35, (p.vy / 260) * facing));
    const bob = Math.sin(t * 3.2) * 2.5;
    const thrust = Math.min(1, speed / 150);

    // Subtle wake trail behind rig
    for (let i = 0; i < p.trail.length; i++) {
      const pt = p.trail[i];
      const a = (1 - i / p.trail.length) * 0.22;
      ctx.fillStyle = hot ? `rgba(255, 209, 102, ${a})` : `rgba(120, 224, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (1 - i / p.trail.length) * 5.5 + 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.scale(facing, 1);
    ctx.rotate(tilt);

    // Warm thermal aura around the rig
    const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 42);
    halo.addColorStop(0, hot ? "rgba(255, 214, 120, 0.36)" : "rgba(110, 215, 255, 0.28)");
    halo.addColorStop(0.55, hot ? "rgba(255, 126, 71, 0.16)" : "rgba(70, 175, 240, 0.14)");
    halo.addColorStop(1, "rgba(255, 126, 71, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();

    // Forward headlamp beam
    const beam = ctx.createLinearGradient(16, -2, 118, 6);
    beam.addColorStop(0, "rgba(255, 245, 200, 0.28)");
    beam.addColorStop(1, "rgba(255, 245, 200, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.lineTo(118, -28);
    ctx.lineTo(118, 30);
    ctx.lineTo(16, 6);
    ctx.closePath();
    ctx.fill();

    // Rear thruster plume (animated)
    const plumeLen = 10 + thrust * 16 + Math.sin(t * 28) * 3;
    const plumeGrad = ctx.createLinearGradient(-20, 4, -20 - plumeLen, 4);
    plumeGrad.addColorStop(0, hot ? "rgba(255, 232, 145, 0.92)" : "rgba(165, 235, 255, 0.9)");
    plumeGrad.addColorStop(1, "rgba(255, 126, 71, 0)");
    ctx.fillStyle = plumeGrad;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-20 - plumeLen, 4);
    ctx.lineTo(-18, 8);
    ctx.closePath();
    ctx.fill();

    // Spinning propeller blade
    const propH = 5 + Math.abs(Math.sin(t * (14 + thrust * 18))) * 6;
    ctx.fillStyle = "#8aa5b8";
    ctx.fillRect(-22, 4 - propH * 0.5, 3, propH);

    // Lower stabilizer skid & collector arm
    ctx.strokeStyle = "#4d6478";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 13);
    ctx.lineTo(12, 13);
    ctx.moveTo(-7, 9);
    ctx.lineTo(-7, 13);
    ctx.moveTo(7, 9);
    ctx.lineTo(7, 13);
    ctx.stroke();

    // Small articulated front collector claw
    const armWave = Math.sin(t * 4) * 2;
    ctx.strokeStyle = "#b8c9d6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 7);
    ctx.lineTo(22, 9 + armWave * 0.5);
    ctx.lineTo(26, 5 + armWave);
    ctx.stroke();

    // Rear thermal tank / boiler coil
    ctx.fillStyle = hot ? "#ff7e47" : "#4ec8ff";
    ctx.strokeStyle = "#263847";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-20, -6, 9, 13, 4);
    ctx.fill();
    ctx.stroke();

    // Rig main hull (compact Nordic yellow-amber chassis)
    ctx.fillStyle = "#d99b38";
    ctx.strokeStyle = "#2b3d4f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -4, 30, 15, 7);
    ctx.fill();
    ctx.stroke();

    // Hull highlight stripe
    ctx.fillStyle = "rgba(255, 240, 190, 0.45)";
    ctx.fillRect(-10, -2, 22, 3);

    // Glass dome cockpit
    const domeGrad = ctx.createRadialGradient(2, -10, 2, 2, -6, 13);
    domeGrad.addColorStop(0, "rgba(215, 248, 255, 0.72)");
    domeGrad.addColorStop(0.7, "rgba(95, 190, 225, 0.35)");
    domeGrad.addColorStop(1, "rgba(45, 110, 150, 0.55)");
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = "#9ad8ee";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(2, -5, 11.5, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny bundled-up engineer inside the cockpit
    // Parka torso
    ctx.fillStyle = "#e05a3a";
    ctx.beginPath();
    ctx.roundRect(-2, -10, 8, 7, 2.5);
    ctx.fill();
    // Helmet / head
    ctx.fillStyle = "#f4e9d8";
    ctx.beginPath();
    ctx.arc(2, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    // Glowing visor
    ctx.fillStyle = "#67e8ff";
    ctx.beginPath();
    ctx.roundRect(2.2, -13.3, 3.6, 2.3, 1);
    ctx.fill();
    // Tiny hand on control lever
    ctx.strokeStyle = "#2b3d4f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(10, -8 + Math.sin(t * 5) * 1.2);
    ctx.stroke();

    // Top antenna beacon
    ctx.strokeStyle = "#9bb3c4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.lineTo(-10, -15);
    ctx.stroke();

    const blink = 0.5 + 0.5 * Math.sin(t * 6);
    ctx.fillStyle = `rgba(255, 209, 102, ${0.4 + blink * 0.6})`;
    ctx.beginPath();
    ctx.arc(-10, -16, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 15. Level 1 Tutorial Objective Pill (only during playing mode)
  if (sim.mode === "playing" && sim.level === 1 && !sim.tutorialComplete) {
    const alignedCount = sim.rigs.filter((r) => r.aligned).length;
    const msg =
      sim.tutorialStep <= 1
        ? `LEVEL 1 · Align both rigs with Q / E (${alignedCount}/${sim.rigs.length})`
        : `LEVEL 1 · Swim near aligned rigs to collect energy (${Math.floor(sim.energy)}/85)`;

    ctx.save();
    ctx.font = "700 12px 'Segoe UI', sans-serif";
    const textW = ctx.measureText(msg).width;
    const pillW = textW + 28;
    const pillX = w * 0.5 - pillW * 0.5;
    const pillY = 66;
    ctx.fillStyle = "rgba(7, 22, 36, 0.84)";
    ctx.strokeStyle = "rgba(56, 228, 174, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, 28, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#c9fff0";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(msg, w * 0.5, pillY + 14.5);
    ctx.restore();
  }
}

function drawCliff(ctx, edgeX, topY, botY, maxDepth, isLeft) {
  ctx.fillStyle = "#06111b";
  ctx.beginPath();
  ctx.moveTo(edgeX, topY);
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = topY + t * (botY - topY);
    const bulge = Math.sin(t * 4.2 + (isLeft ? 0 : 1.7)) * 18 + (1 - t) * maxDepth * 0.55;
    const x = isLeft ? bulge : edgeX - bulge;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(edgeX, botY);
  ctx.closePath();
  ctx.fill();
}

function drawMountainRange(ctx, w, surf, baseTopRatio, ampRatio, rockColor, snowColor, seed, alpha) {
  const baseTop = surf * baseTopRatio;
  const amp = surf * ampRatio;
  const steps = 18;
  const pts = [];

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    // Dip in the middle to frame the fjord channel
    const centerDip = Math.exp(-Math.pow((x / w - 0.5) / 0.22, 2)) * surf * 0.34;
    const peak =
      Math.abs(Math.sin(i * 1.15 + seed)) * amp +
      Math.abs(Math.cos(i * 2.3 + seed * 1.7)) * amp * 0.45;
    const y = Math.min(surf - 8, baseTop + centerDip + (amp - peak) * 0.72);
    pts.push({ x, y });
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = rockColor;
  ctx.beginPath();
  ctx.moveTo(0, surf + 4);
  for (const pt of pts) ctx.lineTo(pt.x, pt.y);
  ctx.lineTo(w, surf + 4);
  ctx.closePath();
  ctx.fill();

  // Snow caps on upper ridges
  ctx.fillStyle = snowColor;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i];
    const pl = pts[i - 1];
    const pr = pts[i + 1];
    if (p.y < pl.y && p.y < pr.y) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo((p.x + pl.x) * 0.5, (p.y + pl.y) * 0.5 + 8);
      ctx.lineTo(p.x + 2, p.y + 18);
      ctx.lineTo((p.x + pr.x) * 0.5, (p.y + pr.y) * 0.5 + 6);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGlacier(ctx, centerX, surf, width, height) {
  const topY = surf - height;
  const g = ctx.createLinearGradient(centerX, topY, centerX, surf);
  g.addColorStop(0, "#e6f7ff");
  g.addColorStop(0.55, "#9fd9f2");
  g.addColorStop(1, "#4d9ec7");

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(centerX - width * 0.24, topY);
  ctx.lineTo(centerX + width * 0.22, topY + 6);
  ctx.lineTo(centerX + width * 0.52, surf + 2);
  ctx.lineTo(centerX - width * 0.48, surf + 2);
  ctx.closePath();
  ctx.fill();

  // Subtle crevasse lines
  ctx.strokeStyle = "rgba(38, 102, 140, 0.35)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const y = topY + (i + 1) * (height * 0.2);
    ctx.beginPath();
    ctx.moveTo(centerX - width * 0.22 + i * 2, y);
    ctx.lineTo(centerX + width * 0.16 - i * 3, y + 6);
    ctx.stroke();
  }
}

function drawHeadland(ctx, edgeX, surf, width, height, isLeft) {
  const dir = isLeft ? 1 : -1;
  ctx.fillStyle = "#0b1e30";
  ctx.beginPath();
  ctx.moveTo(edgeX, surf + 4);
  ctx.lineTo(edgeX, surf - height);
  ctx.lineTo(edgeX + dir * width * 0.35, surf - height * 0.72);
  ctx.lineTo(edgeX + dir * width * 0.68, surf - height * 0.38);
  ctx.lineTo(edgeX + dir * width, surf + 4);
  ctx.closePath();
  ctx.fill();

  // Bright snow blanket along upper slope
  ctx.fillStyle = "rgba(215, 240, 255, 0.85)";
  ctx.beginPath();
  ctx.moveTo(edgeX, surf - height);
  ctx.lineTo(edgeX + dir * width * 0.35, surf - height * 0.72);
  ctx.lineTo(edgeX + dir * width * 0.68, surf - height * 0.38);
  ctx.lineTo(edgeX + dir * width * 0.56, surf - height * 0.32);
  ctx.lineTo(edgeX + dir * width * 0.28, surf - height * 0.6);
  ctx.lineTo(edgeX, surf - height * 0.82);
  ctx.closePath();
  ctx.fill();
}
