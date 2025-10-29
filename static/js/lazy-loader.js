(() => {
  const config = window.__assetConfig || {};
  const staticAssets = config.static || {};
  const cdnAssets = config.cdn || {};
  const loaded = new Set();

  const supportsTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const reducedMotionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const smallViewportQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(max-width: 767px)")
      : null;

  const prefersReducedMotion = () => reducedMotionQuery?.matches || false;
  const isSmallViewport = () =>
    smallViewportQuery?.matches ?? window.innerWidth < 768;

  const idle = (callback, timeout = 1200) => {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(() => callback(), { timeout });
    } else {
      setTimeout(callback, Math.min(timeout, 300));
    }
  };

  const loadScript = (entry) => {
    if (!entry) return Promise.resolve();
    const descriptor = typeof entry === "string" ? { src: entry } : entry;
    const src = descriptor?.src;
    if (!src || loaded.has(src)) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      if (descriptor.type) script.type = descriptor.type;
      if (descriptor.async) script.async = true;
      script.defer = descriptor.defer !== false;
      if (descriptor.integrity) script.setAttribute("integrity", descriptor.integrity);
      if (descriptor.crossorigin) script.setAttribute("crossorigin", descriptor.crossorigin);
      if (descriptor.referrerpolicy) script.setAttribute("referrerpolicy", descriptor.referrerpolicy);
      script.onload = () => {
        loaded.add(src);
        resolve();
      };
      script.onerror = () => {
        console.warn("Failed to load asset", src);
        reject(new Error(`Failed to load ${src}`));
      };
      document.head.appendChild(script);
    });
  };

  const needsGsap = () =>
    !!document.querySelector(
      ".scroll-fade-in, .scroll-parallax, .scroll-scale, .scroll-slide-left, .scroll-slide-right, .scroll-pin, .scroll-stagger, .scroll-counter, .scroll-text-reveal, .scroll-image-parallax"
    );

  const needsThree = () =>
    document.getElementById("three-widget") || document.getElementById("three-hero");

  const needsBehance = () =>
    document.querySelector(".behance-carousel-track") && Array.isArray(window.BEHANCE);

  const needsTerminal = () => document.getElementById("terminal-overlay");
  const needsGame = () => document.getElementById("game-modal");
  const needsAchievements = () =>
    document.querySelector("[data-achievements]") || document.getElementById("achievements-chart");

  const loadGsapBundle = () => {
    if (!needsGsap()) return;
    idle(() => {
      loadScript(cdnAssets.gsap)
        .then(() => loadScript(cdnAssets.scrollTrigger))
        .then(() => loadScript(staticAssets.scrollAnimations))
        .catch(() => {});
    }, 1600);
  };

  const shouldLoadThree = () => {
    if (!needsThree()) return false;
    if (prefersReducedMotion()) return false;
    if (isSmallViewport()) return false;
    return true;
  };

  let threeQueued = false;
  const loadThreeBundle = () => {
    if (threeQueued || !shouldLoadThree()) return;
    threeQueued = true;
    idle(() => {
      if (!shouldLoadThree()) {
        threeQueued = false;
        return;
      }
      loadScript(cdnAssets.three)
        .then(() => {
          const tasks = [];
          if (document.getElementById("three-widget")) {
            tasks.push(loadScript(staticAssets.threeWidget));
          }
          if (document.getElementById("three-hero")) {
            tasks.push(loadScript(staticAssets.hero));
          }
          return Promise.all(tasks);
        })
        .catch(() => {
          threeQueued = false;
        });
    }, 2000);
  };

  const loadBehance = () => {
    if (!needsBehance()) return;
    idle(() => {
      loadScript(staticAssets.behance).catch(() => {});
    }, 400);
  };

  const loadCursor = () => {
    if (supportsTouch) return;
    idle(() => {
      loadScript(staticAssets.cursor).catch(() => {});
    }, 600);
  };

  const loadSound = () => {
    if (!document.getElementById("sound-toggle")) return;
    idle(() => {
      loadScript(staticAssets.sound).catch(() => {});
    }, 800);
  };

  const loadTerminal = () => {
    if (!needsTerminal()) return;
    idle(() => {
      loadScript(staticAssets.terminal).catch(() => {});
    }, 1000);
  };

  const loadGame = () => {
    if (!needsGame()) return;
    idle(() => {
      loadScript(staticAssets.game).catch(() => {});
    }, 1200);
  };

  const loadAchievements = () => {
    if (!needsAchievements()) return;
    idle(() => {
      loadScript(staticAssets.achievements).catch(() => {});
    }, 1200);
  };

  const loadPwa = () => {
    if (!staticAssets.pwa) return;
    idle(() => {
      loadScript(staticAssets.pwa).catch(() => {});
    }, 2000);
  };

  const init = () => {
    loadCursor();
    loadSound();
    loadBehance();
    loadGsapBundle();
    loadThreeBundle();
    loadTerminal();
    loadGame();
    loadAchievements();
    window.addEventListener("load", () => loadPwa());
  };

  const watchMedia = (query) => {
    if (!query) return;
    const handler = () => {
      loadThreeBundle();
    };
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", handler);
    } else if (typeof query.addListener === "function") {
      query.addListener(handler);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  watchMedia(reducedMotionQuery);
  watchMedia(smallViewportQuery);
})();
