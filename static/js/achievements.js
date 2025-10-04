(() => {
	const STORAGE_KEY = "arsalan_achievements_v1";
	const definitions = (window.ACHIEVEMENTS && window.ACHIEVEMENTS.items) || {};
	const order =
		(window.ACHIEVEMENTS && window.ACHIEVEMENTS.order) ||
		Object.keys(definitions);
	const toastCopy = (window.ACHIEVEMENTS && window.ACHIEVEMENTS.toast) || {
		title: "Achievement unlocked",
		body: "A new badge was added to your dossier.",
	};

	const overlay = document.getElementById("achievements-overlay");
	const grid = document.getElementById("achievements-grid");
	const summary = document.getElementById("achievements-summary");
	const toggleButtons = document.querySelectorAll("[data-achievements-toggle]");
	const closeButton = overlay?.querySelector("[data-close-achievements]");

	const readUnlocked = () => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (!raw) return new Set();
			const parsed = JSON.parse(raw);
			if (!Array.isArray(parsed)) return new Set();
			return new Set(parsed);
		} catch (error) {
			console.warn("Unable to parse achievements store", error);
			return new Set();
		}
	};

	let unlocked = readUnlocked();

	const persistUnlocked = () => {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(unlocked)));
		} catch (error) {
			console.warn("Unable to persist achievements", error);
		}
	};

	const closeOverlay = () => {
		if (!overlay) return;
		overlay.classList.add("hidden");
		document.body.classList.remove("overflow-hidden");
	};

	const openOverlay = () => {
		if (!overlay) return;
		overlay.classList.remove("hidden");
		document.body.classList.add("overflow-hidden");
		renderAchievements();
	};

	const renderAchievements = () => {
		if (!grid) return;
		grid.innerHTML = "";
		order.forEach((id) => {
			const data = definitions[id];
			if (!data) return;
			const isUnlocked = unlocked.has(id);
			const card = document.createElement("article");
			card.className = `rounded-2xl border ${
				isUnlocked
					? "border-brand/40 bg-brand/10 text-brand"
					: "border-slate-700/40 bg-slate-900/60 text-slate-300"
			} p-5 shadow-lg transition`;
			card.innerHTML = `
        <div class="flex items-center justify-between gap-3">
          <span class="text-lg">${data.icon || "🏆"}</span>
          <span class="command-nav text-[10px] uppercase tracking-[0.3em] ${
						isUnlocked ? "text-brand/80" : "text-slate-500"
					}">${isUnlocked ? "Unlocked" : "Hidden"}</span>
        </div>
        <h3 class="mt-4 text-lg font-semibold">${data.title || id}</h3>
        <p class="mt-2 text-sm leading-relaxed ${
					isUnlocked ? "text-brand/80" : "text-slate-400"
				}">${data.description || "Secret achievement."}</p>
      `;
			grid.appendChild(card);
		});
		if (summary) {
			summary.textContent = `${unlocked.size} / ${order.length} achievements unlocked.`;
		}
		document.querySelectorAll("[data-achievement-hint]").forEach((hint) => {
			const parent = hint.closest("[data-achievement]");
			if (!parent) return;
			const id = parent.getAttribute("data-achievement");
			if (!id) return;
			const isUnlocked = unlocked.has(id);
			hint.classList.toggle("text-brand", isUnlocked);
			hint.classList.toggle("text-slate-400", !isUnlocked);
			const definition = definitions[id];
			if (definition && definition.unlocked_label && isUnlocked) {
				hint.textContent = definition.unlocked_label;
			}
		});
	};

	const showToast = (id) => {
		const data = definitions[id] || {};
		const wrapper = document.createElement("div");
		wrapper.className =
			"fixed bottom-6 right-6 z-[99] max-w-xs rounded-2xl border border-brand/40 bg-slate-900/95 p-4 shadow-2xl shadow-brand/30 text-slate-100";
		wrapper.innerHTML = `
      <p class="command-nav text-[10px] uppercase tracking-[0.4em] text-brand/80">${
				toastCopy.title || "Achievement unlocked"
			}</p>
      <h4 class="mt-1 text-lg font-semibold">${data.title || id}</h4>
      <p class="mt-2 text-sm text-slate-300">${
				toastCopy.body || "A new badge was added to your dossier."
			}</p>
    `;
		document.body.appendChild(wrapper);
		window.SoundBoard?.play?.("open");
		setTimeout(() => {
			wrapper.classList.add("translate-y-3", "opacity-0");
			wrapper.style.transition = "all 0.4s ease";
			setTimeout(() => wrapper.remove(), 450);
		}, 2600);
	};

	const unlock = (id, { silent = false } = {}) => {
		if (!id || unlocked.has(id)) {
			return false;
		}
		unlocked.add(id);
		persistUnlocked();
		renderAchievements();
		if (!silent) {
			showToast(id);
		}
		return true;
	};

	window.AchievementBoard = {
		unlock,
		isUnlocked: (id) => unlocked.has(id),
		list: () => Array.from(unlocked),
		render: renderAchievements,
	};

	toggleButtons.forEach((button) => {
		button.addEventListener("click", () => {
			if (overlay?.classList.contains("hidden")) {
				openOverlay();
			} else {
				closeOverlay();
			}
		});
	});

	closeButton?.addEventListener("click", closeOverlay);
	overlay?.addEventListener("click", (event) => {
		if (event.target === overlay) {
			closeOverlay();
		}
	});

	document.addEventListener("keydown", (event) => {
		if (
			event.key === "Escape" &&
			overlay &&
			!overlay.classList.contains("hidden")
		) {
			closeOverlay();
		}
	});

	document.addEventListener("click", (event) => {
		const trigger = event.target.closest("[data-achievement-trigger]");
		if (!trigger) return;
		const id = trigger.getAttribute("data-achievement-trigger");
		if (!id) return;
		unlock(id);
	});

	renderAchievements();
})();
