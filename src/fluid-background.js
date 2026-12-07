(function () {
  const app = document.getElementById("app");
  if (!app) return;

  const entries = [
    { host: document.getElementById("dashboard"), theme: "homeTheme", color: "--home-color" },
    { host: document.getElementById("sidebar"), theme: "tabsTheme", color: "--tabs-color" },
    { host: document.getElementById("theme-background-preview"), theme: "homeTheme", color: "--home-color" }
  ].filter(function (entry) { return entry.host; }).map(function (entry) {
    const canvas = document.createElement("canvas");
    canvas.className = "fluid-background-canvas";
    canvas.setAttribute("aria-hidden", "true");
    entry.host.prepend(canvas);
    entry.canvas = canvas;
    entry.context = canvas.getContext("2d");
    entry.width = 0;
    entry.height = 0;
    entry.pixelRatio = 0;
    entry.click = null;
    entry.lastFrame = 0;
    entry.host.addEventListener("pointerdown", function (event) {
      if (!isActive(entry) || event.button !== 0) return;
      if (event.target.closest("button,a,input,select,textarea,[role='button'],.dashboard-center")) return;
      const bounds = entry.host.getBoundingClientRect();
      entry.click = {
        x: (event.clientX - bounds.left) / bounds.width,
        y: (event.clientY - bounds.top) / bounds.height,
        time: performance.now()
      };
    });
    return entry;
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let animationFrame = 0;

  function isActive(entry) {
    if (document.visibilityState === "hidden" || app.dataset[entry.theme] !== "fluid") return false;
    if (!entry.host.getClientRects().length) return false;
    return Boolean(entry.context);
  }

  function parseColor(color) {
    const match = /^#([\da-f]{6})$/i.exec(color);
    if (!match) return [66, 127, 145];
    const value = parseInt(match[1], 16);
    return [value >> 16, (value >> 8) & 255, value & 255];
  }

  function rgba(rgb, alpha) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + alpha + ")";
  }

  function tinted(rgb, factor) {
    return rgb.map(function (channel) { return Math.min(255, Math.round(channel * factor)); });
  }

  function resize(entry, bounds) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.max(1, Math.round(bounds.width * pixelRatio));
    const height = Math.max(1, Math.round(bounds.height * pixelRatio));
    if (entry.width === width && entry.height === height && entry.pixelRatio === pixelRatio) return;
    entry.width = width;
    entry.height = height;
    entry.pixelRatio = pixelRatio;
    entry.canvas.width = width;
    entry.canvas.height = height;
    entry.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function drawBlob(context, x, y, radius, scaleX, scaleY, color) {
    context.save();
    context.translate(x, y);
    context.scale(scaleX, scaleY);
    const gradient = context.createRadialGradient(0, 0, radius * 0.03, 0, 0, radius);
    gradient.addColorStop(0, rgba(color, 0.62));
    gradient.addColorStop(0.38, rgba(color, 0.3));
    gradient.addColorStop(1, rgba(color, 0));
    context.fillStyle = gradient;
    context.fillRect(-radius, -radius, radius * 2, radius * 2);
    context.restore();
  }

  function moveTowardClick(entry, x, y, width, height, now) {
    if (!entry.click) return [x, y];
    const age = Math.max(0, (now - entry.click.time) / 1000);
    if (age >= 1.25) return [x, y];
    const amount = Math.exp(-age * 2.4) * 0.26;
    return [
      x + (entry.click.x * width - x) * amount,
      y + (entry.click.y * height - y) * amount
    ];
  }

  function draw(entry, now) {
    const bounds = entry.host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    resize(entry, bounds);
    const context = entry.context;
    const width = bounds.width;
    const height = bounds.height;
    const baseColor = parseColor(getComputedStyle(app).getPropertyValue(entry.color).trim());
    const brightColor = tinted(baseColor, 1.28);
    const deepColor = tinted(baseColor, 0.72);
    const time = now / 1000 * (reducedMotion.matches ? 0.65 : 1);
    const scale = Math.max(width, height);
    const firstBlob = moveTowardClick(
      entry,
      width * (0.28 + Math.sin(time * 0.42) * 0.2),
      height * (0.42 + Math.cos(time * 0.5) * 0.24),
      width,
      height,
      now
    );
    const secondBlob = moveTowardClick(
      entry,
      width * (0.72 + Math.cos(time * 0.36) * 0.22),
      height * (0.58 + Math.sin(time * 0.44) * 0.22),
      width,
      height,
      now
    );
    const thirdBlob = moveTowardClick(
      entry,
      width * (0.5 + Math.sin(time * 0.31 + 2) * 0.26),
      height * (0.3 + Math.cos(time * 0.38 + 1) * 0.24),
      width,
      height,
      now
    );

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#09090e";
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = "screen";
    drawBlob(
      context,
      firstBlob[0],
      firstBlob[1],
      scale * 0.53,
      1.1,
      0.66,
      baseColor
    );
    drawBlob(
      context,
      secondBlob[0],
      secondBlob[1],
      scale * 0.52,
      0.92,
      1.05,
      brightColor
    );
    drawBlob(
      context,
      thirdBlob[0],
      thirdBlob[1],
      scale * 0.5,
      1.2,
      0.62,
      deepColor
    );

    if (entry.click) {
      const age = Math.max(0, (now - entry.click.time) / 1000);
      if (age < 1.25) {
        const progress = age / 1.25;
        const radius = scale * progress * 0.78;
        context.globalCompositeOperation = "source-over";
        context.beginPath();
        context.ellipse(entry.click.x * width, entry.click.y * height, radius, radius * 0.58, 0, 0, Math.PI * 2);
        context.strokeStyle = rgba(brightColor, (1 - progress) * 0.48);
        context.lineWidth = Math.max(1, scale * 0.0025);
        context.stroke();
      } else {
        entry.click = null;
      }
    }
    context.globalCompositeOperation = "source-over";
  }

  function activeEntries() {
    return entries.filter(isActive);
  }

  function schedule() {
    if (animationFrame || !activeEntries().length) return;
    animationFrame = window.requestAnimationFrame(render);
  }

  function render(now) {
    animationFrame = 0;
    const active = activeEntries();
    if (!active.length) return;
    const frameInterval = reducedMotion.matches ? 1000 / 20 : 1000 / 30;
    active.forEach(function (entry) {
      if (now - entry.lastFrame < frameInterval) return;
      entry.lastFrame = now;
      draw(entry, now);
    });
    schedule();
  }

  function update() {
    schedule();
  }

  window.UNSEEN_FLUID_BACKGROUNDS = { update: update };
  window.addEventListener("resize", update, { passive: true });
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
  update();
}());
