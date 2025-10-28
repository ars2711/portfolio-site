/**
 * Apple-style Scroll Animations with GSAP ScrollTrigger
 * Implements parallax effects, element reveals, and interactive scroll experiences
 */

(function () {
	"use strict";

	// Check if GSAP and ScrollTrigger are available
	if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
		console.warn(
			"GSAP or ScrollTrigger not loaded. Scroll animations disabled."
		);
		return;
	}

	// Register ScrollTrigger plugin
	gsap.registerPlugin(ScrollTrigger);

	// Initialize on DOM load
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", init);
	} else {
		init();
	}

	function init() {
		// Smooth scrolling configuration
		setupSmoothScrolling();

		// Fade in elements on scroll
		animateFadeInElements();

		// Parallax backgrounds
		animateParallaxElements();

		// Scale elements on scroll
		animateScaleElements();

		// Slide in elements from sides
		animateSlideElements();

		// Pin sections for scroll-jacking effects
		animatePinnedSections();

		// Stagger animations for lists/grids
		animateStaggeredElements();

		// Counter animations for stats
		animateCounters();

		// Text reveal animations
		animateTextReveals();

		// Image parallax
		animateImageParallax();

		// Refresh ScrollTrigger after setup
		ScrollTrigger.refresh();
	}

	/**
	 * Smooth scrolling setup
	 */
	function setupSmoothScrolling() {
		// Smooth scroll to anchor links
		document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
			anchor.addEventListener("click", function (e) {
				const targetId = this.getAttribute("href");
				if (targetId === "#") return;

				const target = document.querySelector(targetId);
				if (target) {
					e.preventDefault();
					gsap.to(window, {
						duration: 1.2,
						scrollTo: { y: target, offsetY: 80 },
						ease: "power3.inOut",
					});
				}
			});
		});
	}

	/**
	 * Fade in elements with class .scroll-fade-in
	 */
	function animateFadeInElements() {
		gsap.utils.toArray(".scroll-fade-in").forEach((element, index) => {
			gsap.from(element, {
				scrollTrigger: {
					trigger: element,
					start: "top 85%",
					end: "top 60%",
					toggleActions: "play none none reverse",
					// markers: true, // Enable for debugging
				},
				opacity: 0,
				y: 50,
				duration: 1,
				ease: "power3.out",
				delay: index * 0.05, // Slight stagger
			});
		});
	}

	/**
	 * Parallax effect for elements with class .scroll-parallax
	 * Elements move at different speeds creating depth
	 */
	function animateParallaxElements() {
		gsap.utils.toArray(".scroll-parallax").forEach((element) => {
			const speed = element.dataset.parallaxSpeed || 0.5;
			gsap.to(element, {
				scrollTrigger: {
					trigger: element,
					start: "top bottom",
					end: "bottom top",
					scrub: true,
				},
				y: (i, target) => -ScrollTrigger.maxScroll(window) * speed,
				ease: "none",
			});
		});
	}

	/**
	 * Scale elements with class .scroll-scale
	 */
	function animateScaleElements() {
		gsap.utils.toArray(".scroll-scale").forEach((element) => {
			gsap.from(element, {
				scrollTrigger: {
					trigger: element,
					start: "top 80%",
					end: "top 50%",
					toggleActions: "play none none reverse",
				},
				scale: 0.8,
				opacity: 0,
				duration: 1,
				ease: "back.out(1.4)",
			});
		});
	}

	/**
	 * Slide in elements from left/right with .scroll-slide-left and .scroll-slide-right
	 */
	function animateSlideElements() {
		// Slide from left
		gsap.utils.toArray(".scroll-slide-left").forEach((element) => {
			gsap.from(element, {
				scrollTrigger: {
					trigger: element,
					start: "top 85%",
					toggleActions: "play none none reverse",
				},
				x: -100,
				opacity: 0,
				duration: 1,
				ease: "power3.out",
			});
		});

		// Slide from right
		gsap.utils.toArray(".scroll-slide-right").forEach((element) => {
			gsap.from(element, {
				scrollTrigger: {
					trigger: element,
					start: "top 85%",
					toggleActions: "play none none reverse",
				},
				x: 100,
				opacity: 0,
				duration: 1,
				ease: "power3.out",
			});
		});
	}

	/**
	 * Pin sections with class .scroll-pin
	 * Sections stay fixed while content scrolls behind
	 */
	function animatePinnedSections() {
		gsap.utils.toArray(".scroll-pin").forEach((section) => {
			const pinDuration = section.dataset.pinDuration || "100%";

			ScrollTrigger.create({
				trigger: section,
				start: "top top",
				end: `+=${pinDuration}`,
				pin: true,
				pinSpacing: true,
				// markers: true, // Enable for debugging
			});
		});
	}

	/**
	 * Stagger animations for grids/lists with .scroll-stagger
	 */
	function animateStaggeredElements() {
		gsap.utils.toArray(".scroll-stagger").forEach((container) => {
			const items = container.querySelectorAll(".scroll-stagger-item");
			const staggerAmount = container.dataset.staggerAmount || 0.1;

			gsap.from(items, {
				scrollTrigger: {
					trigger: container,
					start: "top 80%",
					toggleActions: "play none none reverse",
				},
				y: 60,
				opacity: 0,
				duration: 0.8,
				stagger: parseFloat(staggerAmount),
				ease: "power3.out",
			});
		});
	}

	/**
	 * Counter animations for stats with .scroll-counter
	 */
	function animateCounters() {
		gsap.utils.toArray(".scroll-counter").forEach((counter) => {
			const target = parseInt(counter.dataset.countTo || counter.textContent);
			const duration = parseFloat(counter.dataset.countDuration || 2);
			const suffix = counter.dataset.countSuffix || "";
			const prefix = counter.dataset.countPrefix || "";

			gsap.from(counter, {
				scrollTrigger: {
					trigger: counter,
					start: "top 85%",
					toggleActions: "play none none reverse",
				},
				textContent: 0,
				duration: duration,
				ease: "power2.out",
				snap: { textContent: 1 },
				onUpdate: function () {
					counter.textContent =
						prefix + Math.ceil(this.targets()[0].textContent) + suffix;
				},
			});
		});
	}

	/**
	 * Text reveal animations with .scroll-text-reveal
	 * Characters/words animate in sequentially
	 */
	function animateTextReveals() {
		gsap.utils.toArray(".scroll-text-reveal").forEach((element) => {
			const splitType = element.dataset.splitType || "chars"; // chars, words, lines
			const text = element.textContent;

			// Split text into spans
			let splitText;
			if (splitType === "words") {
				splitText = text
					.split(" ")
					.map((word) => `<span class="inline-block">${word}</span>`)
					.join(" ");
			} else if (splitType === "lines") {
				splitText = text
					.split("\n")
					.map((line) => `<span class="block">${line}</span>`)
					.join("");
			} else {
				// Default to chars
				splitText = text
					.split("")
					.map(
						(char) =>
							`<span class="inline-block">${
								char === " " ? "&nbsp;" : char
							}</span>`
					)
					.join("");
			}

			element.innerHTML = splitText;
			const spans = element.querySelectorAll("span");

			gsap.from(spans, {
				scrollTrigger: {
					trigger: element,
					start: "top 85%",
					toggleActions: "play none none reverse",
				},
				opacity: 0,
				y: 20,
				rotationX: -90,
				transformOrigin: "50% 50% -50px",
				duration: 0.6,
				stagger: 0.02,
				ease: "back.out(1.5)",
			});
		});
	}

	/**
	 * Image parallax with .scroll-image-parallax
	 * Images move at different speeds within container
	 */
	function animateImageParallax() {
		gsap.utils.toArray(".scroll-image-parallax").forEach((container) => {
			const image = container.querySelector("img");
			if (!image) return;

			const speed = parseFloat(container.dataset.parallaxSpeed || 0.3);

			gsap.to(image, {
				scrollTrigger: {
					trigger: container,
					start: "top bottom",
					end: "bottom top",
					scrub: true,
				},
				y: `${speed * 100}%`,
				ease: "none",
			});
		});
	}

	/**
	 * Refresh ScrollTrigger on window resize
	 */
	let resizeTimer;
	window.addEventListener("resize", () => {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(() => {
			ScrollTrigger.refresh();
		}, 250);
	});

	/**
	 * Public API for manual control
	 */
	window.ScrollAnimations = {
		refresh: () => ScrollTrigger.refresh(),
		disable: () => ScrollTrigger.getAll().forEach((st) => st.disable()),
		enable: () => ScrollTrigger.getAll().forEach((st) => st.enable()),
		kill: () => ScrollTrigger.getAll().forEach((st) => st.kill()),
	};
})();
