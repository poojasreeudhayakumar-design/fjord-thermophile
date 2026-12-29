// 2D HTML5 Canvas renderer for Fjord Thermophile

export function renderFjord(ctx, sim) {
  const w = sim.width;
  const h = sim.height;
  const t = sim.time;
  const surf = sim.surfaceY;
  const floor = sim.floorY;

  ctx.clearRect(0, 0, w, h);

  // 1. Arctic sky + subtle aurora band
  const skyGrad = ctx.createLinearGradient(0, 0, 0, surf + 20);
  skyGrad.addColorStop(0, "#050d1a");
  skyGrad.addColorStop(0.6, "#0b2238");
  skyGrad.addColorStop(1, "#123b56");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, surf + 20);

  // Aurora ribbons
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 2; i++) {
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "rgba(56, 228, 174, 0)");
    grad.addColorStop(0.35 + i * 0.12, i === 0 ? "rgba(56, 228, 174, 0.22)" : "rgba(103, 212, 255, 0.18)");
    grad.addColorStop(0.7, "rgba(56, 228, 174, 0.08)");
    grad.addColorStop(1, "rgba(56, 228, 174, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, surf * 0.85);
    for (let x = 0; x <= w; x += 40) {
      const wave = Math.sin(x * 0.008 + t * (0.4 + i * 0.25) + i) * 14;
      ctx.lineTo(x, surf * (0.28 + i * 0.18) + wave);
    }
    ctx.lineTo(w, surf + 6);
    ctx.lineTo(0, surf + 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Falling snow above surface
  ctx.fillStyle = "rgba(220, 244, 255, 0.72)";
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

  // 10. Glacial ice floes near surface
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

  // 14. Player Pioneer cell
  const p = sim.player;
  if (p) {
    // Trail
    for (let i = 0; i < p.trail.length; i++) {
      const pt = p.trail[i];
      const a = (1 - i / p.trail.length) * 0.25;
      ctx.fillStyle = `rgba(255, 209, 102, ${a})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, p.radius * (1 - i / p.trail.length) * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Flagellum wiggle
    ctx.strokeStyle = "rgba(255, 209, 102, 0.75)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-p.radius + 2, 0);
    for (let s = 1; s <= 12; s++) {
      const fx = -p.radius - s * 2.4;
      const fy = Math.sin(t * 14 - s * 0.6) * (2 + s * 0.35);
      ctx.lineTo(fx, fy);
    }
    ctx.stroke();

    // Halo
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 2.6);
    const hot = p.heat > 35;
    halo.addColorStop(0, hot ? "rgba(255, 238, 175, 0.75)" : "rgba(120, 224, 255, 0.65)");
    halo.addColorStop(0.5, hot ? "rgba(255, 126, 71, 0.32)" : "rgba(80, 180, 255, 0.26)");
    halo.addColorStop(1, "rgba(255, 126, 71, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Cell membrane
    ctx.fillStyle = hot ? "#fff0be" : "#bdf0ff";
    ctx.strokeStyle = hot ? "#ff7e47" : "#4ec8ff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.15, p.radius * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nucleus
    ctx.fillStyle = hot ? "#ff6b35" : "#2598d8";
    ctx.beginPath();
    ctx.arc(2, 0, p.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();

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
