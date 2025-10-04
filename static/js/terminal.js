(() => {
	const overlay = document.getElementById("terminal-overlay");
	const toggleBtn = document.getElementById("terminal-toggle");
	const form = document.getElementById("terminal-form");
	const input = document.getElementById("terminal-input");
	const output = document.getElementById("terminal-output");
	const closeBtn = overlay?.querySelector("[data-close-terminal]");
	let lastFocusedElement = null;

	const getFocusableElements = () => {
		if (!overlay) return [];
		return Array.from(
			overlay.querySelectorAll(
				'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
			)
		);
	};

	const trapFocus = (event) => {
		if (event.key !== "Tab" || !overlay) return;
		const focusable = getFocusableElements();
		if (!focusable.length) return;
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		if (event.shiftKey) {
			if (document.activeElement === first) {
				event.preventDefault();
				last.focus();
			}
		} else if (document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	};

	const projects = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
	const helpText = `Commands available:\n  whois        → Learn about Arsalan\n  projects     → List project slugs\n  open <slug>  → Navigate to a project\n  stats        → View live impact metrics\n  resume       → Open the resume hub\n  refresh      → Refresh GitHub stats cache\n  download     → Grab the latest resume PDF\n  love         → Send love and unlock a surprise\n  play         → Launch mini-game mode`;

	const printLine = (text, cssClass = "") => {
		if (!output) return;
		const line = document.createElement("div");
		line.textContent = text;
		if (cssClass) {
			line.className = cssClass;
		}
		output.appendChild(line);
		output.scrollTop = output.scrollHeight;
	};

	const openTerminal = () => {
		if (!overlay) return;
		lastFocusedElement = document.activeElement;
		overlay.classList.remove("hidden");
		overlay.classList.add("flex");
		toggleBtn?.setAttribute("aria-expanded", "true");
		setTimeout(() => input?.focus(), 50);
		if (output && !output.childElementCount) {
			printLine(
				"Welcome to Arsalan Terminal. Type `help` to get started.",
				"text-brand"
			);
		}
		overlay.addEventListener("keydown", trapFocus);
		window.SoundBoard?.play("open");
	};

	const closeTerminal = () => {
		if (!overlay) return;
		overlay.classList.add("hidden");
		overlay.classList.remove("flex");
		toggleBtn?.setAttribute("aria-expanded", "false");
		input?.blur();
		overlay.removeEventListener("keydown", trapFocus);
		if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
			lastFocusedElement.focus();
		} else {
			toggleBtn?.focus();
		}
		lastFocusedElement = null;
		window.SoundBoard?.play("toggle");
	};

	const handleCommand = (command) => {
		const trimmed = command.trim();
		if (!trimmed) return;
		printLine(`> ${trimmed}`, "text-brand");

		const [cmd, ...args] = trimmed.split(" ");

		switch (cmd.toLowerCase()) {
			case "help":
				helpText.split("\n").forEach((line) => printLine(line));
				break;
			case "whois":
				printLine(
					"Arsalan Afzal is a creative technologist blending full-stack engineering with immersive, human storytelling."
				);
				break;
			case "projects":
				if (!projects.length) {
					printLine("No projects found. Check back soon.");
				} else {
					projects.forEach((project) => {
						printLine(`${project.title} — ${project.slug}`);
					});
				}
				break;
			case "open": {
				const slug = args[0];
				if (!slug) {
					printLine("Usage: open <slug>");
					break;
				}
				const exists = projects.some((project) => project.slug === slug);
				if (exists) {
					window.location.href = `/project/${slug}`;
				} else {
					printLine(
						`Project ${slug} not found. Try running projects to see options.`
					);
				}
				break;
			}
			case "love":
				window.location.href = "/hidden/easter";
				break;
			case "stats":
				window.location.href = "/stats";
				break;
			case "resume":
				window.location.href = "/resume";
				break;
			case "refresh":
				window.location.href = "/stats?refresh=1";
				break;
			case "download":
				window.open("/resume/download", "_blank");
				break;
			case "play":
				if (window.GameModal && typeof window.GameModal.open === "function") {
					window.GameModal.open();
				} else {
					printLine("Arcade mode is loading. Please try again in a moment.");
				}
				break;
			default:
				printLine(`Unknown command: ${cmd}. Type help for a list of commands.`);
		}
	};

	toggleBtn?.addEventListener("click", () => {
		if (overlay?.classList.contains("hidden")) {
			openTerminal();
		} else {
			closeTerminal();
		}
	});

	closeBtn?.addEventListener("click", closeTerminal);

	document.addEventListener("keydown", (event) => {
		if (event.key === "`" && !event.ctrlKey && !event.metaKey) {
			event.preventDefault();
			if (overlay?.classList.contains("hidden")) {
				openTerminal();
			} else {
				closeTerminal();
			}
		} else if (
			event.key === "Escape" &&
			!overlay?.classList.contains("hidden")
		) {
			closeTerminal();
		}
	});

	form?.addEventListener("submit", (event) => {
		event.preventDefault();
		const value = input?.value || "";
		handleCommand(value);
		if (input) {
			input.value = "";
		}
	});

	input?.addEventListener("keydown", () => {
		window.SoundBoard?.play("typing");
	});
})();
