// Playwright evaluates this factory once per page. GSAP remains the clock, including
// seeks into a block. Only the standard pipeline/lib/overlays.mjs sitbar is supported.
({ width, height }) => {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d");
  let layout;

  function measure(wrap) {
    const bar = wrap.querySelector(":scope > .sitbar:only-child");
    const dot = bar?.querySelector(":scope > .dot");
    const text = bar?.querySelector(":scope > .txt");
    if (!dot || !text || bar.children.length !== 2 || !text.children.length) return null;
    const box = bar.getBoundingClientRect();
    const style = getComputedStyle(bar);
    const stroke = parseFloat(style.borderWidth);
    if (!box.width || !box.height || box.left < 0 || box.right > width || box.bottom > height ||
        style.transform !== "none" || style.backgroundImage !== "none" || style.borderStyle !== "solid" ||
        style.borderRadius !== "0px" || !Number.isFinite(stroke)) return null;

    const font = getComputedStyle(text.firstElementChild).font;
    if (!font) return null;
    ctx.font = font;
    const metrics = ctx.measureText("M");
    const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    if (!Number.isFinite(baseline)) return null;
    const glyphs = [];
    for (const el of text.children) {
      if (!el.matches(".ch") || el.children.length) return null;
      const r = el.getBoundingClientRect();
      const value = style.textTransform === "uppercase" ? el.textContent.toUpperCase() : el.textContent;
      glyphs.push({ el, value, x: r.left, y: r.top + Math.round(r.height / 2 + baseline) });
    }
    return {
      wrap, bar, box, stroke, font, glyphs, dot: dot.getBoundingClientRect(),
      border: style.borderTopColor, paper: style.backgroundColor, ink: style.color,
      red: getComputedStyle(dot).backgroundColor,
    };
  }

  function paint(m, reveal, opacity) {
    const { x, y, width: w, height: h } = m.box;
    const { dot, stroke } = m;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    // The CSS inset also clips the outside box shadow, even at 100% reveal.
    ctx.beginPath();
    ctx.rect(x, y, w * reveal, h);
    ctx.clip();
    ctx.fillStyle = m.border;
    ctx.fillRect(x, y, Math.round(w), h);
    ctx.fillStyle = m.paper;
    ctx.fillRect(x + stroke, y + stroke, Math.round(w) - 2 * stroke, h - 2 * stroke);
    ctx.fillStyle = m.red;
    ctx.fillRect(dot.x, dot.y, dot.width, dot.height);
    ctx.font = m.font;
    ctx.fillStyle = m.ink;
    for (const { el, value, x, y } of m.glyphs) {
      ctx.globalAlpha = Number(el.style.opacity || 1);
      if (ctx.globalAlpha) ctx.fillText(value, x, y);
    }
    ctx.restore();
    // CSS fades the entire group, not each of its overlapping elements.
    if (opacity < 1) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.globalAlpha = opacity;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    return layer;
  }

  return (wrap) => {
    if (!ctx || ctx.isContextLost?.() || !wrap.matches(".sitbar-wrap") || !/^h3-bar-\d+$/.test(wrap.id)) return null;
    if (document.fonts.status !== "loaded") {
      layout = null;
      return null;
    }
    if (layout?.wrap !== wrap) layout = measure(wrap);
    if (!layout) return null;
    const { clipPath, opacity } = layout.bar.style;
    const wipe = /^inset\(0px ([\d.]+)% 0px 0px\)$/.exec(clipPath);
    if (!wipe && clipPath !== "inset(0px)") return null;
    const reveal = wipe ? 1 - Number(wipe[1]) / 100 : 1;
    return paint(layout, reveal, Number(opacity || 1));
  };
};
