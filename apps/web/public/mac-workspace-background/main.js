(() => {
  // 仅在 Mac 的 T3 主窗口挂载，不接管浏览器、预览页或移动端。
  if (!window.desktopBridge || !/^Mac/.test(navigator.platform) || !document.getElementById("root"))
    return;
  const root = document.documentElement;
  const key = "t3code:mac-workspace-background";
  const assets = new URL(".", document.currentScript.src);
  const read = (name) => {
    try {
      return localStorage.getItem(key + name);
    } catch {
      return null;
    }
  };
  const save = (name, value) => {
    try {
      localStorage.setItem(key + name, value);
    } catch {
      /* 仅作用于当前窗口。 */
    }
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const wallpaper = document.createElement("div");
  wallpaper.id = "mac-workspace-wallpaper";
  wallpaper.setAttribute("aria-hidden", "true");
  const frame = document.createElement("div");
  frame.className = "mac-workspace-wallpaper-frame";
  // 共用已验收的构图，两帧一起解码完成后再播放开屏，避免先闪出睁眼画面。
  const images = ["open", "closed"].map((name) => {
    const img = new Image();
    img.alt = "";
    img.src = new URL(name + ".webp", assets).href;
    frame.append(img);
    return img;
  });
  wallpaper.append(frame);
  document.body.prepend(wallpaper);

  const button = document.createElement("button");
  button.type = "button";
  button.id = "mac-workspace-wallpaper-switch";
  button.setAttribute("aria-label", "背景与开屏");
  button.title = "背景与开屏";
  button.setAttribute("aria-haspopup", "dialog");
  // 图标只使用本地路径，在离线启动时也能显示。
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" aria-hidden="true"><path d="M20.1 14.6A8.5 8.5 0 0 1 9.4 3.9a8.55 8.55 0 1 0 10.7 10.7Z"/><path d="m16.5 2 .95 3.55L21 6.5l-3.55.95L16.5 11l-.95-3.55L12 6.5l3.55-.95Z" stroke-width="1.35"/></svg>';
  const panel = document.createElement("div");
  panel.id = "mac-wallpaper-options";
  panel.popover = "auto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "背景与开屏");
  panel.innerHTML =
    '<strong>背景与开屏</strong><label>工作台背景<input type="checkbox" name="background" role="switch"></label><label>启动时睁眼<input type="checkbox" name="opening" role="switch"></label><label>自然眨眼<input type="checkbox" name="blink" role="switch"></label><label>背景亮度<output></output></label><input aria-label="背景亮度" type="range" min="15" max="85" value="56"><button type="button">预览开屏</button>';
  button.popoverTargetElement = panel;
  document.body.append(button, panel);
  const [background, opening, blink, brightness] = panel.querySelectorAll("input");
  const preview = panel.querySelector("button");
  const output = panel.querySelector("output");
  let splash;

  function closeSplash() {
    splash?.remove();
    splash = undefined;
  }
  function apply() {
    root.toggleAttribute("data-mac-workspace-wallpaper", background.checked);
    wallpaper.classList.toggle("is-paused", document.hidden || !blink.checked);
    wallpaper.style.setProperty("--mac-wallpaper-opacity", String(brightness.valueAsNumber / 100));
    output.value = brightness.value + "%";
    brightness.disabled = !background.checked;
    blink.disabled = !background.checked || reduced.matches;
    opening.disabled = preview.disabled = reduced.matches;
    if (reduced.matches) closeSplash();
  }
  function restore() {
    background.checked = read("") !== "off";
    opening.checked = read(":opening") !== "off";
    blink.checked = read(":blink") !== "off";
    brightness.value = read(":brightness") || "56";
    apply();
  }

  async function playOpening() {
    // 重放使用独立图层，退出时不会打断工作台文字输入或切换焦点。
    if (reduced.matches || document.hidden) return;
    closeSplash();
    try {
      await Promise.all(images.map((image) => image.decode()));
    } catch {
      return;
    }
    if (document.hidden || reduced.matches) return;
    const overlay = document.createElement("div");
    overlay.id = "mac-wallpaper-opening";
    overlay.setAttribute("aria-hidden", "true");
    const title = document.createElement("div");
    title.textContent = "T3 Code";
    overlay.append(frame.cloneNode(true), title);
    document.body.append(overlay);
    splash = overlay;
    overlay.addEventListener("animationend", (event) => {
      if (event.target === overlay) overlay.remove();
    });
    setTimeout(() => {
      overlay.remove();
      if (splash === overlay) splash = undefined;
    }, 2600);
  }
  for (const [input, name] of [
    [background, ""],
    [opening, ":opening"],
    [blink, ":blink"],
  ]) {
    input.addEventListener("change", () => {
      save(name, input.checked ? "on" : "off");
      apply();
    });
  }
  brightness.addEventListener("input", apply);
  brightness.addEventListener("change", () => save(":brightness", brightness.value));
  preview.addEventListener("click", () => {
    panel.hidePopover();
    void playOpening();
  });
  panel.addEventListener("toggle", () =>
    button.setAttribute("aria-expanded", String(panel.matches(":popover-open"))),
  );
  window.addEventListener("storage", (event) => {
    if (event.key?.startsWith(key)) restore();
  });
  window.addEventListener("pointerdown", closeSplash, true);
  window.addEventListener("keydown", closeSplash, true);
  document.addEventListener("visibilitychange", apply);
  reduced.addEventListener("change", apply);
  restore();
  if (opening.checked) void playOpening();
})();
