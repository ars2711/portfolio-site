(() => {
	const isTouchDevice =
		"ontouchstart" in window || navigator.maxTouchPoints > 0;

	if (isTouchDevice) return;

	const cursor = document.createElement("div");
	cursor.className = "custom-cursor";
	cursor.innerHTML =
		'<div class="cursor-dot"></div><div class="cursor-ring"></div>';
	document.body.appendChild(cursor);

	const dot = cursor.querySelector(".cursor-dot");
	const ring = cursor.querySelector(".cursor-ring");

	let mouseX = 0,
		mouseY = 0;
	let dotX = 0,
		dotY = 0;
	let ringX = 0,
		ringY = 0;
	let isHovering = false;
	let isClicking = false;

	document.addEventListener("mousemove", (e) => {
		mouseX = e.clientX;
		mouseY = e.clientY;
	});

	document.addEventListener("mousedown", () => {
		isClicking = true;
		cursor.classList.add("clicking");
	});

	document.addEventListener("mouseup", () => {
		isClicking = false;
		cursor.classList.remove("clicking");
	});

	const interactiveElements =
		'a, button, input, textarea, select, [role="button"], [data-cursor-hover]';

	document.addEventListener("mouseover", (e) => {
		if (e.target.closest(interactiveElements)) {
			isHovering = true;
			cursor.classList.add("hovering");

			const targetType = e.target.tagName.toLowerCase();
			if (targetType === "a") {
				cursor.classList.add("link-hover");
			} else if (
				targetType === "button" ||
				e.target.hasAttribute("data-cursor-hover")
			) {
				cursor.classList.add("button-hover");
			}
		}
	});

	document.addEventListener("mouseout", (e) => {
		if (e.target.closest(interactiveElements)) {
			isHovering = false;
			cursor.classList.remove("hovering", "link-hover", "button-hover");
		}
	});

	const magneticElements = document.querySelectorAll("[data-magnetic]");
	magneticElements.forEach((el) => {
		el.addEventListener("mouseenter", function (e) {
			cursor.classList.add("magnetic");
		});

		el.addEventListener("mousemove", function (e) {
			const rect = el.getBoundingClientRect();
			const centerX = rect.left + rect.width / 2;
			const centerY = rect.top + rect.height / 2;

			const deltaX = (e.clientX - centerX) * 0.3;
			const deltaY = (e.clientY - centerY) * 0.3;

			el.style.transform = `translate(${deltaX}px, ${deltaY}px)`;
		});

		el.addEventListener("mouseleave", function () {
			cursor.classList.remove("magnetic");
			el.style.transform = "";
		});
	});

	function animate() {
		const dotLag = 0.15;
		const ringLag = 0.08;

		dotX += (mouseX - dotX) * dotLag;
		dotY += (mouseY - dotY) * dotLag;
		ringX += (mouseX - ringX) * ringLag;
		ringY += (mouseY - ringY) * ringLag;

		dot.style.transform = `translate(${dotX}px, ${dotY}px)`;
		ring.style.transform = `translate(${ringX}px, ${ringY}px)`;

		requestAnimationFrame(animate);
	}

	animate();

	const style = document.createElement("style");
	style.textContent = `
    * {
      cursor: none !important;
    }

    .custom-cursor {
      position: fixed;
      top: 0;
      left: 0;
      pointer-events: none;
      z-index: 99999;
      mix-blend-mode: difference;
    }

    .cursor-dot {
      position: absolute;
      width: 8px;
      height: 8px;
      background: #14b8a6;
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: width 0.2s ease, height 0.2s ease, background 0.2s ease;
    }

    .cursor-ring {
      position: absolute;
      width: 32px;
      height: 32px;
      border: 2px solid rgba(20, 184, 166, 0.6);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      transition: width 0.3s ease, height 0.3s ease, border-color 0.2s ease;
    }

    .custom-cursor.hovering .cursor-dot {
      width: 12px;
      height: 12px;
      background: #0d9488;
    }

    .custom-cursor.hovering .cursor-ring {
      width: 48px;
      height: 48px;
      border-color: rgba(13, 148, 136, 0.8);
    }

    .custom-cursor.clicking .cursor-dot {
      width: 6px;
      height: 6px;
    }

    .custom-cursor.clicking .cursor-ring {
      width: 24px;
      height: 24px;
    }

    .custom-cursor.link-hover .cursor-ring {
      border-width: 3px;
    }

    .custom-cursor.button-hover .cursor-dot {
      width: 16px;
      height: 16px;
    }

    .custom-cursor.magnetic .cursor-ring {
      border-color: rgba(236, 72, 153, 0.8);
    }

    [data-magnetic] {
      transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
    }
  `;
	document.head.appendChild(style);

	window.CustomCursor = {
		hide: () => (cursor.style.display = "none"),
		show: () => (cursor.style.display = "block"),
		setColor: (color) => {
			dot.style.background = color;
			ring.style.borderColor = color;
		},
	};
})();
