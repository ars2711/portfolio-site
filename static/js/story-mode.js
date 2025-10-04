(() => {
	const prefersReducedMotion = window.matchMedia?.(
		"(prefers-reduced-motion: reduce)"
	).matches;
	const panels = Array.from(document.querySelectorAll("[data-story-panel]"));
	const scrollTargets = document.querySelectorAll("[data-scroll-target]");
	const visionCards = document.querySelectorAll("[data-vision-card]");
	const storyGrid = document.querySelector("[data-story-panels]");
	const startStoryButton = document.querySelector(
		'[data-achievement-trigger="story_begins"]'
	);

	const smoothScrollTo = (selector) => {
		const element = document.querySelector(selector);
		if (!element) return;
		element.scrollIntoView({
			behavior: prefersReducedMotion ? "auto" : "smooth",
			block: "start",
		});
	};

	scrollTargets.forEach((trigger) => {
		trigger.addEventListener("click", (event) => {
			event.preventDefault();
			const selector = trigger.getAttribute("data-scroll-target");
			if (!selector) return;
			smoothScrollTo(selector);
			window.SoundBoard?.play?.("toggle");
		});
	});

	startStoryButton?.addEventListener("click", () => {
		if (panels.length) {
			smoothScrollTo("[data-story-panels]");
		}
	});

	if (!prefersReducedMotion && window.gsap && window.ScrollTrigger) {
		window.gsap.registerPlugin(window.ScrollTrigger);

		panels.forEach((panel, index) => {
			const target = panel.querySelector(".space-y-4");
			const badge = panel.querySelector("[data-achievement-hint]");
			window.gsap.fromTo(
				target,
				{ y: 60, opacity: 0 },
				{
					y: 0,
					opacity: 1,
					duration: 0.9,
					ease: "power3.out",
					scrollTrigger: {
						trigger: panel,
						start: "top 75%",
						toggleActions: "play none none reverse",
						onEnter: () => {
							const id = panel.getAttribute("data-achievement");
							if (id) {
								const unlockedNow = window.AchievementBoard?.unlock?.(id);
								if (unlockedNow && badge) {
									badge.classList.add("text-brand");
								}
							}
							window.SoundBoard?.play?.("open");
						},
					},
					delay: index * 0.05,
				}
			);
		});

		storyGrid &&
			window.gsap.fromTo(
				storyGrid,
				{ opacity: 0.2 },
				{
					opacity: 1,
					duration: 1,
					ease: "power1.out",
					scrollTrigger: {
						trigger: storyGrid,
						start: "top 85%",
						toggleActions: "play none none reverse",
					},
				}
			);

		visionCards.forEach((card) => {
			window.gsap.fromTo(
				card,
				{ y: 40, opacity: 0 },
				{
					y: 0,
					opacity: 1,
					duration: 0.8,
					ease: "power2.out",
					scrollTrigger: {
						trigger: card,
						start: "top 80%",
						toggleActions: "play none none reverse",
					},
				}
			);
		});

		document.querySelectorAll(".timeline-entry").forEach((entry) => {
			const year = entry.getAttribute("data-year");
			const badge = entry.querySelector(".command-nav");
			window.gsap.fromTo(
				entry,
				{ x: -30, opacity: 0 },
				{
					x: 0,
					opacity: 1,
					duration: 0.7,
					ease: "power2.out",
					scrollTrigger: {
						trigger: entry,
						start: "top 85%",
						toggleActions: "play none none reverse",
						onEnter: () => {
							if (year) {
								document.dispatchEvent(
									new CustomEvent("story:timeline", {
										detail: { year },
									})
								);
								const achievementKey = `timeline_${year}`;
								window.AchievementBoard?.unlock?.(achievementKey, {
									silent: true,
								});
							}
							badge?.classList.add("text-brand");
						},
						onLeaveBack: () => {
							badge?.classList.remove("text-brand");
						},
					},
				}
			);
		});
	}

	document.addEventListener("story:timeline", (event) => {
		const year = event.detail?.year;
		if (!year) return;
		const badge = document.querySelector(`[data-year="${year}"] .command-nav`);
		badge?.classList.add("text-brand");
	});

	window.StoryMode = {
		highlightPanel: (id) => {
			const target = document.querySelector(`[data-story-panel="${id}"]`);
			if (!target) return;
			smoothScrollTo(`[data-story-panel="${id}"]`);
			target.classList.add("ring-4", "ring-brand/60");
			setTimeout(
				() => target.classList.remove("ring-4", "ring-brand/60"),
				1600
			);
		},
		unlock: (id) => window.AchievementBoard?.unlock?.(id),
	};
})();
