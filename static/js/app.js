document.addEventListener("DOMContentLoaded", () => {
	const root = document.documentElement;
	const body = document.body;
	const reduceMotionMedia = window.matchMedia(
		"(prefers-reduced-motion: reduce)"
	);
	let prefersReducedMotion = reduceMotionMedia.matches;
	let motionListenerAttached = false;

	const INTRO_KEY = "arsalan_intro_seen";
	const MODE_KEY = "arsalan_experience_mode";

	const introOverlay = document.getElementById("cinematic-intro");
	const introSkip = document.querySelector("[data-intro-skip]");
	const introContinue = document.querySelector("[data-intro-continue]");
	const introLines = document.querySelectorAll("[data-intro-line]");
	const introLogs = document.querySelectorAll("[data-intro-log]");
	const modeButtons = document.querySelectorAll("[data-mode-choice]");
	const mobileModeToggle = document.querySelector("[data-mode-toggle]");
	const mobileModeLabel = document.querySelector("[data-mode-toggle-label]");

	const setOverflowLock = (locked) => {
		if (!body) return;
		body.classList.toggle("overflow-hidden", locked);
	};

	const hideIntro = () => {
		if (!introOverlay) return;
		introOverlay.classList.add("hidden");
		introOverlay.setAttribute("aria-hidden", "true");
		setOverflowLock(false);
	};

	const completeIntro = () => {
		localStorage.setItem(INTRO_KEY, "seen");
		hideIntro();
		window.SoundBoard?.play("open");
	};

	const animateIntroLines = () => {
		if (!window.gsap) {
			introLines.forEach((line, index) => {
				setTimeout(() => line.classList.add("text-brand"), index * 400);
			});
			introLogs.forEach((log, index) => {
				setTimeout(() => log.classList.remove("opacity-60"), 600 + index * 300);
			});
			return;
		}
		const tl = window.gsap.timeline({ defaults: { ease: "power3.out" } });
		const container = introOverlay?.querySelector(".relative");
		if (container) {
			tl.fromTo(
				container,
				{ opacity: 0, scale: 0.95 },
				{ opacity: 1, scale: 1, duration: 0.6 }
			);
		}
		introLines.forEach((line) => {
			tl.fromTo(
				line,
				{ y: 16, opacity: 0 },
				{ y: 0, opacity: 1, duration: 0.6 },
				"-=0.25"
			);
		});
		introLogs.forEach((log) => {
			tl.fromTo(log, { opacity: 0.2 }, { opacity: 1, duration: 0.5 }, "-=0.15");
		});
	};

	const showIntro = () => {
		if (!introOverlay) return;
		introOverlay.classList.remove("hidden");
		introOverlay.setAttribute("aria-hidden", "false");
		setOverflowLock(true);
		animateIntroLines();
	};

	const animateElements = () => {
		if (
			!window.gsap ||
			prefersReducedMotion ||
			body.dataset.experienceMode === "recruiter"
		)
			return;
		const heroEls = document.querySelectorAll('[data-animate="fade-up"]');
		heroEls.forEach((el) => {
			const delay = parseFloat(el.getAttribute("data-delay")) || 0;
			window.gsap.fromTo(
				el,
				{ y: 24, opacity: 0 },
				{ y: 0, opacity: 1, duration: 1, delay, ease: "power3.out" }
			);
		});

		const staggerGroups = document.querySelectorAll('[data-animate="stagger"]');
		staggerGroups.forEach((group) => {
			const children = group.children;
			window.gsap.from(children, {
				opacity: 0,
				y: 20,
				duration: 0.9,
				ease: "power2.out",
				stagger: 0.15,
				scrollTrigger: {
					trigger: group,
					start: "top 80%",
				},
			});
		});
	};

	const animateThemeTransition = () => {
		if (!window.gsap || prefersReducedMotion) return;
		window.gsap.fromTo(
			document.body,
			{ opacity: 0.6 },
			{ opacity: 1, duration: 0.35, ease: "power2.out" }
		);
	};

	const THEME_KEY = "arsalan_theme";
	const themeToggle = document.getElementById("theme-toggle");
	const themeIcon = document.querySelector("[data-theme-icon]");
	const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");

	const resolvePreferredTheme = () => {
		const stored = localStorage.getItem(THEME_KEY);
		if (stored === "dark" || stored === "light") return stored;
		return prefersDark.matches ? "dark" : "light";
	};

	const applyTheme = (theme, { animate = false, persist = false } = {}) => {
		if (theme === "dark") {
			root.classList.add("dark");
		} else {
			root.classList.remove("dark");
		}
		themeToggle?.setAttribute(
			"aria-pressed",
			theme === "dark" ? "true" : "false"
		);
		if (themeIcon) {
			themeIcon.textContent = theme === "dark" ? "🌙" : "🌞";
		}
		if (themeToggle) {
			const labelLight = themeToggle.dataset.labelLight;
			const labelDark = themeToggle.dataset.labelDark;
			const targetLabel = theme === "dark" ? labelLight : labelDark;
			if (targetLabel) {
				themeToggle.setAttribute("aria-label", targetLabel);
			}
		}
		if (persist) {
			localStorage.setItem(THEME_KEY, theme);
		}
		if (animate) {
			animateThemeTransition();
		}
	};

	applyTheme(resolvePreferredTheme());

	themeToggle?.addEventListener("click", () => {
		const nextTheme = root.classList.contains("dark") ? "light" : "dark";
		applyTheme(nextTheme, { animate: true, persist: true });
		window.SoundBoard?.play("toggle");
	});

	const handleSystemTheme = (event) => {
		if (!localStorage.getItem(THEME_KEY)) {
			applyTheme(event.matches ? "dark" : "light", { animate: true });
		}
	};

	const handleMotionPreference = (event) => {
		prefersReducedMotion = event.matches;
	};

	const attachMotionListener = () => {
		if (motionListenerAttached) return;
		if (reduceMotionMedia.addEventListener) {
			reduceMotionMedia.addEventListener("change", handleMotionPreference);
			motionListenerAttached = true;
		} else if (reduceMotionMedia.addListener && !motionListenerAttached) {
			reduceMotionMedia.addListener(handleMotionPreference);
			motionListenerAttached = true;
		}
	};

	const detachMotionListener = () => {
		if (!motionListenerAttached) return;
		if (reduceMotionMedia.removeEventListener) {
			reduceMotionMedia.removeEventListener("change", handleMotionPreference);
		} else if (reduceMotionMedia.removeListener) {
			reduceMotionMedia.removeListener(handleMotionPreference);
		}
		motionListenerAttached = false;
	};

	if (prefersDark.addEventListener) {
		prefersDark.addEventListener("change", handleSystemTheme);
	} else if (prefersDark.addListener) {
		prefersDark.addListener(handleSystemTheme);
	}

	attachMotionListener();

	const updateModeButtons = (mode) => {
		modeButtons.forEach((button) => {
			const isActive = button.dataset.modeChoice === mode;
			button.classList.toggle("bg-brand", isActive);
			button.classList.toggle("text-slate-950", isActive);
			button.classList.toggle("text-slate-500", !isActive);
			button.classList.toggle("bg-transparent", !isActive);
			button.setAttribute("aria-pressed", String(isActive));
		});
		if (mobileModeLabel) {
			mobileModeLabel.textContent =
				mode === "recruiter" ? "Recruiter" : "Explorer";
		}
	};

	const applyExperienceMode = (mode, { persist = true } = {}) => {
		const normalized = mode === "recruiter" ? "recruiter" : "explorer";
		if (body.dataset.experienceMode === normalized) return;
		body.dataset.experienceMode = normalized;
		updateModeButtons(normalized);
		if (persist) {
			localStorage.setItem(MODE_KEY, normalized);
		}
		document.cookie = `experience_mode=${normalized};path=/;max-age=${
			60 * 60 * 24 * 30
		};SameSite=Lax`;
		if (normalized === "recruiter") {
			prefersReducedMotion = true;
			detachMotionListener();
			body.classList.add("mode-recruiter");
		} else {
			prefersReducedMotion = reduceMotionMedia.matches;
			attachMotionListener();
			body.classList.remove("mode-recruiter");
			animateElements();
		}
	};

	const resolvedMode = localStorage.getItem(MODE_KEY) || "explorer";
	body.dataset.experienceMode = resolvedMode;
	updateModeButtons(resolvedMode);
	if (resolvedMode === "recruiter") {
		prefersReducedMotion = true;
	}
	document.cookie = `experience_mode=${resolvedMode};path=/;max-age=${
		60 * 60 * 24 * 30
	};SameSite=Lax`;

	modeButtons.forEach((button) => {
		button.addEventListener("click", () => {
			const mode = button.dataset.modeChoice;
			applyExperienceMode(mode, { persist: true });
			window.SoundBoard?.play("toggle");
		});
	});

	mobileModeToggle?.addEventListener("click", () => {
		const nextMode =
			body.dataset.experienceMode === "recruiter" ? "explorer" : "recruiter";
		applyExperienceMode(nextMode, { persist: true });
		window.SoundBoard?.play("toggle");
	});

	if (!localStorage.getItem(INTRO_KEY)) {
		window.setTimeout(showIntro, 200);
	}

	introSkip?.addEventListener("click", completeIntro);
	introContinue?.addEventListener("click", completeIntro);
	if (introOverlay) {
		introOverlay.addEventListener("click", (event) => {
			if (event.target === introOverlay) {
				completeIntro();
			}
		});
	}

	const soundToggle = document.getElementById("sound-toggle");
	window.SoundBoard?.attachToggle(soundToggle);

	const skillContainer = document.getElementById("skills-container");
	const toggleButtons = document.querySelectorAll(".toggle-mode");

	const applySkillToggleStyles = (button, isActive) => {
		const activeClasses = (button.getAttribute("data-active-classes") || "")
			.split(" ")
			.filter(Boolean);
		const inactiveClasses = (button.getAttribute("data-inactive-classes") || "")
			.split(" ")
			.filter(Boolean);
		button.setAttribute("aria-pressed", String(isActive));
		if (isActive) {
			inactiveClasses.forEach((cls) => button.classList.remove(cls));
			activeClasses.forEach((cls) => button.classList.add(cls));
		} else {
			activeClasses.forEach((cls) => button.classList.remove(cls));
			inactiveClasses.forEach((cls) => button.classList.add(cls));
		}
	};

	const applySkillView = (mode) => {
		if (!skillContainer) return;
		skillContainer.setAttribute("data-view", mode);
		const cards = skillContainer.querySelectorAll("[data-skill]");
		cards.forEach((card) => {
			const barsView = card.querySelector(".bars-view");
			const demosView = card.querySelector(".demos-view");
			if (!barsView || !demosView) return;
			const showBars = mode === "bars";
			barsView.classList.toggle("hidden", !showBars);
			demosView.classList.toggle("hidden", showBars);
			barsView.setAttribute("aria-hidden", showBars ? "false" : "true");
			demosView.setAttribute("aria-hidden", showBars ? "true" : "false");
		});
		toggleButtons.forEach((btn) => {
			const isActive = btn.getAttribute("data-mode") === mode;
			applySkillToggleStyles(btn, isActive);
		});
	};

	toggleButtons.forEach((button) => {
		button.addEventListener("click", () => {
			const mode = button.getAttribute("data-mode");
			if (!mode) return;
			applySkillView(mode);
		});
	});

	if (skillContainer) {
		const initialMode = skillContainer.getAttribute("data-view") || "bars";
		applySkillView(initialMode);
	}

	const timeline = document.getElementById("timeline");
	if (timeline && window.gsap && body.dataset.experienceMode !== "recruiter") {
		window.gsap.utils.toArray("#timeline li").forEach((item) => {
			window.gsap.from(item, {
				opacity: 0,
				x: -24,
				duration: 0.8,
				ease: "power2.out",
				scrollTrigger: {
					trigger: item,
					start: "top 85%",
				},
			});
		});
	}

	const previewButtons = document.querySelectorAll(".preview-button");
	const previewModal = document.getElementById("preview-modal");
	const previewFrame = document.getElementById("preview-frame");
	const previewClose = document.querySelector("[data-close-preview]");

	const openPreview = (url) => {
		if (!previewModal || !previewFrame || !url) return;
		previewFrame.setAttribute("src", url);
		previewModal.classList.remove("hidden");
		previewModal.classList.add("flex");
	};

	const closePreview = () => {
		if (!previewModal || !previewFrame) return;
		previewFrame.setAttribute("src", "");
		previewModal.classList.add("hidden");
		previewModal.classList.remove("flex");
	};

	previewButtons.forEach((button) => {
		button.addEventListener("click", () => {
			const url = button.getAttribute("data-preview-url");
			openPreview(url);
			window.SoundBoard?.play("open");
		});
	});

	previewClose?.addEventListener("click", closePreview);
	previewModal?.addEventListener("click", (event) => {
		if (event.target === previewModal) {
			closePreview();
		}
	});
	document.addEventListener("keydown", (event) => {
		if (
			event.key === "Escape" &&
			previewModal &&
			!previewModal.classList.contains("hidden")
		) {
			closePreview();
		}
	});

	const contactForm = document.querySelector('[data-sound-send="contact"]');
	if (contactForm) {
		contactForm.addEventListener("submit", () => {
			window.SoundBoard?.play("send");
		});
	}

	const hoverSoundTargets = document.querySelectorAll("[data-sound-key]");
	let hoverPlayTimeout = null;
	const HOVER_DELAY = 120;
	const scheduleHoverSound = (key) => {
		if (!window.SoundBoard) return;
		if (hoverPlayTimeout) {
			clearTimeout(hoverPlayTimeout);
		}
		hoverPlayTimeout = window.setTimeout(() => {
			window.SoundBoard?.play(key);
		}, HOVER_DELAY);
	};
	const cancelHoverSound = () => {
		if (hoverPlayTimeout) {
			clearTimeout(hoverPlayTimeout);
			hoverPlayTimeout = null;
		}
	};

	hoverSoundTargets.forEach((el) => {
		const key = el.getAttribute("data-sound-key");
		if (!key) return;
		el.addEventListener("mouseenter", () => scheduleHoverSound(key));
		el.addEventListener("mouseleave", cancelHoverSound);
		el.addEventListener("focus", () => window.SoundBoard?.play(key));
	});

	animateElements();
});
