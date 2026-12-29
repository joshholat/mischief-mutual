(() => {
  const crest = document.querySelector(".crest");
  const siteLinks = document.querySelector(".site-links");
  const feed = document.querySelector("#broadcast");
  const clock = feed.querySelector(".timecode");
  const track = feed.querySelector(".track");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  // An offset copy of the picture bleeds through only in the torn scan lines.
  const picture = feed.querySelector(".picture");
  const echo = picture.cloneNode(true);
  echo.classList.add("echo");
  picture.after(echo);

  function bands(...ranges) {
    const points = ranges.map(([a, b]) => `0 ${a}%,100% ${a}%,100% ${b}%,0 ${b}%`);
    return `polygon(${points.join(",")})`;
  }

  const snow = bands([13, 14], [36, 43], [45, 46], [71, 74], [82, 83]);
  const split = bands([0, 8], [21, 23], [27, 54], [61, 68], [71, 86], [96, 100]);
  const tear = bands([0, 29], [31, 56], [65, 66], [68, 88], [89, 100]);
  const clear = "inset(100%)";
  const full = "none";

  // End time in milliseconds and how much of the pirate signal makes it through.
  const cuts = [
    [120, snow], [340, clear], [420, split], [600, full], [710, tear],
    [1020, clear], [1110, snow], [1190, tear], [2720, full],
    [2810, tear], [4500, full], [4610, split], [4840, clear],
    [5060, full], [5150, tear], [5230, snow]
  ];
  const duration = cuts[cuts.length - 1][0];
  const fps = 24;
  let timer, animation, started, lastFrame;
  let automatic = true;

  function draw(frame) {
    const time = frame * 1000 / fps;
    const [, mask] = cuts.find(([end]) => time < end);
    const unstable = mask !== full;
    const jump = unstable || frame % 31 < 2;
    const y = 15 + (frame * 17) % 50;
    const shift = Math.sin(frame * 7);

    document.body.classList.toggle("interference", unstable);
    feed.style.clipPath = mask;
    feed.style.setProperty("--zoom", time >= 2800 && time < 4600 ? "1.08" : "1");
    feed.style.setProperty("--shift", jump ? `${shift * 2}vw` : "0px");
    feed.style.setProperty("--noise", `${frame * 71}px ${frame * 37}px`);
    feed.style.setProperty("--sweep", `${frame * 1.3 % 100}%`);
    echo.style.setProperty("--slip", `${shift * (jump ? 8 : 1.4)}vw`);
    echo.style.setProperty("--slices", jump
      ? bands([y, y + 6], [y + 7, y + 8], [y + 24, y + 27])
      : bands([y, y + .45]));
    track.style.setProperty("--progress", `${time / duration * 100}%`);
    clock.textContent = `00:00:0${Math.floor(frame / fps)}:${String(frame % fps).padStart(2, "0")}`;
  }

  function schedule(delay) {
    if (automatic && !motion.matches && !document.hidden) {
      timer = setTimeout(() => {
        if (siteLinks.matches(":hover")) schedule(2400);
        else start();
      }, delay);
    }
  }

  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(animation);
    document.body.classList.remove("interference");
    feed.hidden = true;
    crest.setAttribute("aria-label", "Play Mischief Mutual broadcast");
  }

  function tick(now) {
    const elapsed = Math.max(0, now - started);
    if (elapsed >= duration) {
      reset();
      schedule(16000 + Math.random() * 8000);
      return;
    }
    const frame = Math.floor(elapsed * fps / 1000);
    if (frame !== lastFrame) draw(frame);
    lastFrame = frame;
    animation = requestAnimationFrame(tick);
  }

  function start() {
    clearTimeout(timer);
    feed.hidden = false;
    crest.setAttribute("aria-label", "Stop Mischief Mutual broadcast");
    if (motion.matches) {
      // Manual, static alternate artwork with no timed changes.
      feed.removeAttribute("style");
      echo.removeAttribute("style");
      track.style.setProperty("--progress", "50%");
      clock.textContent = "00:00:00:00";
      return;
    }
    started = performance.now();
    lastFrame = 0;
    draw(0);
    animation = requestAnimationFrame(tick);
  }

  function stop() {
    automatic = false;
    reset();
  }

  crest.disabled = false;
  // Keep keyboard focus visible even if the signal is already on air.
  siteLinks.addEventListener("focusin", stop);
  // Even gaps in the clipped signal should respond to a tap.
  document.addEventListener("click", event => {
    if (!feed.hidden) stop();
    else if (crest.contains(event.target)) start();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") stop();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) reset();
    else schedule(6000);
  });
  motion.addEventListener("change", () => {
    reset();
    schedule(2400);
  });
  schedule(2400);
})();
