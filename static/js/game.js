(() => {
	const modal = document.getElementById("game-modal");
	const canvas = document.getElementById("game-canvas");
	const overlay = document.getElementById("game-overlay");
	const factsList = document.getElementById("game-facts");
	const closeButtons = modal ? modal.querySelectorAll("[data-close-game]") : [];
	const restartButton = modal
		? modal.querySelector("[data-game-restart]")
		: null;
	const title = document.getElementById("game-modal-title");

	if (!modal || !canvas || !overlay || !factsList) return;

	const ctx = canvas.getContext("2d");
	if (!ctx) return;

	const facts = [
		"Built his first multiplayer game in a weekend hackathon.",
		"Can storyboard product ideas faster than most people can pitch them.",
		"Believes debugging is equal parts empathy and curiosity.",
		"Hosts monthly salons on creative tech and community storytelling.",
	];

	const state = {
		running: false,
		animationId: 0,
		score: 0,
		targetScore: 6,
		lastTime: 0,
		player: {
			x: 80,
			y: 80,
			size: 24,
			speed: 220,
			velX: 0,
			velY: 0,
			color: "#14b8a6",
		},
		orbs: [],
		shadows: [],
		pressed: new Set(),
	};

	const resizeCanvas = () => {
		const rect = canvas.getBoundingClientRect();
		const dpr = window.devicePixelRatio || 1;
		canvas.width = rect.width * dpr;
		canvas.height = rect.height * dpr;
		ctx.setTransform(1, 0, 0, 1, 0, 0);
		ctx.scale(dpr, dpr);
	};

	const rand = (min, max) => Math.random() * (max - min) + min;

	const spawnItems = () => {
		const { width, height } = canvas.getBoundingClientRect();
		state.orbs = new Array(state.targetScore).fill(null).map(() => ({
			x: rand(40, width - 40),
			y: rand(40, height - 40),
			radius: 10,
			color: "#facc15",
			collected: false,
		}));
		state.shadows = new Array(4).fill(null).map(() => ({
			x: rand(40, width - 40),
			y: rand(40, height - 40),
			radius: 18,
			color: "rgba(148, 163, 184, 0.25)",
			angle: rand(0, Math.PI * 2),
			speed: rand(0.3, 0.6),
		}));
	};

	const resetGame = () => {
		overlay.classList.add("hidden");
		overlay.classList.remove("flex");
		factsList.innerHTML = "";
		state.running = true;
		state.score = 0;
		state.player.x = 80;
		state.player.y = 80;
		state.player.velX = 0;
		state.player.velY = 0;
		state.pressed.clear();
		resizeCanvas();
		spawnItems();
		state.lastTime = performance.now();
		loop(state.lastTime);
	};

	const endGame = () => {
		state.running = false;
		overlay.classList.remove("hidden");
		overlay.classList.add("flex");
		facts.forEach((fact) => {
			const li = document.createElement("li");
			li.textContent = fact;
			factsList.appendChild(li);
		});
	};

	const updatePlayerVelocity = () => {
		const acceleration = state.player.speed;
		state.player.velX = 0;
		state.player.velY = 0;
		if (state.pressed.has("ArrowUp") || state.pressed.has("KeyW"))
			state.player.velY = -acceleration;
		if (state.pressed.has("ArrowDown") || state.pressed.has("KeyS"))
			state.player.velY = acceleration;
		if (state.pressed.has("ArrowLeft") || state.pressed.has("KeyA"))
			state.player.velX = -acceleration;
		if (state.pressed.has("ArrowRight") || state.pressed.has("KeyD"))
			state.player.velX = acceleration;
		if (state.player.velX !== 0 && state.player.velY !== 0) {
			const inv = Math.sqrt(2) / 2;
			state.player.velX *= inv;
			state.player.velY *= inv;
		}
	};

	const updateShadows = (delta) => {
		const { width, height } = canvas.getBoundingClientRect();
		state.shadows.forEach((shadow) => {
			shadow.angle += shadow.speed * delta * 0.001;
			shadow.x += Math.cos(shadow.angle) * 0.8;
			shadow.y += Math.sin(shadow.angle) * 0.8;
			if (shadow.x < 24) shadow.x = width - 24;
			if (shadow.y < 24) shadow.y = height - 24;
			if (shadow.x > width - 24) shadow.x = 24;
			if (shadow.y > height - 24) shadow.y = 24;
		});
	};

	const checkCollisions = () => {
		const { width, height } = canvas.getBoundingClientRect();
		const player = state.player;
		if (player.x < 12) player.x = 12;
		if (player.y < 12) player.y = 12;
		if (player.x > width - 12) player.x = width - 12;
		if (player.y > height - 12) player.y = height - 12;

		state.orbs.forEach((orb) => {
			if (orb.collected) return;
			const dx = orb.x - player.x;
			const dy = orb.y - player.y;
			if (Math.sqrt(dx * dx + dy * dy) < orb.radius + player.size / 2) {
				orb.collected = true;
				state.score += 1;
				window.SoundBoard?.play("hover");
				if (state.score >= state.targetScore) {
					endGame();
					window.SoundBoard?.play("send");
				}
			}
		});

		state.shadows.forEach((shadow) => {
			const dx = shadow.x - player.x;
			const dy = shadow.y - player.y;
			if (Math.sqrt(dx * dx + dy * dy) < shadow.radius + player.size / 2) {
				state.score = 0;
				state.orbs.forEach((orb) => (orb.collected = false));
				spawnItems();
				window.SoundBoard?.play("toggle");
			}
		});
	};

	const draw = () => {
		const { width, height } = canvas.getBoundingClientRect();
		ctx.clearRect(0, 0, width, height);

		ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
		ctx.fillRect(0, 0, width, height);

		ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
		ctx.lineWidth = 2;
		ctx.strokeRect(0, 0, width, height);

		state.orbs.forEach((orb) => {
			if (orb.collected) return;
			const gradient = ctx.createRadialGradient(
				orb.x,
				orb.y,
				0,
				orb.x,
				orb.y,
				orb.radius * 2
			);
			gradient.addColorStop(0, "rgba(250, 204, 21, 0.9)");
			gradient.addColorStop(1, "rgba(14, 165, 233, 0.2)");
			ctx.fillStyle = gradient;
			ctx.beginPath();
			ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
			ctx.fill();
		});

		state.shadows.forEach((shadow) => {
			ctx.fillStyle = shadow.color;
			ctx.beginPath();
			ctx.arc(shadow.x, shadow.y, shadow.radius, 0, Math.PI * 2);
			ctx.fill();
		});

		ctx.fillStyle = state.player.color;
		ctx.beginPath();
		ctx.arc(
			state.player.x,
			state.player.y,
			state.player.size / 2,
			0,
			Math.PI * 2
		);
		ctx.fill();

		ctx.fillStyle = "rgba(148, 163, 184, 0.8)";
		ctx.font = "14px 'Inter', sans-serif";
		ctx.fillText(`Orbs collected: ${state.score}/${state.targetScore}`, 16, 22);
	};

	const loop = (time) => {
		if (!state.running) return;
		const delta = time - state.lastTime;
		state.lastTime = time;

		updatePlayerVelocity();
		state.player.x += state.player.velX * (delta / 1000);
		state.player.y += state.player.velY * (delta / 1000);
		updateShadows(delta);
		checkCollisions();
		draw();

		state.animationId = requestAnimationFrame(loop);
	};

	const openModal = () => {
		modal.classList.remove("hidden");
		modal.classList.add("flex");
		overlay.classList.add("hidden");
		overlay.classList.remove("flex");
		title?.focus();
		resetGame();
		document.addEventListener("keydown", escListener);
		window.SoundBoard?.play("open");
	};

	const closeModal = () => {
		modal.classList.add("hidden");
		modal.classList.remove("flex");
		state.running = false;
		cancelAnimationFrame(state.animationId);
		overlay.classList.add("hidden");
		overlay.classList.remove("flex");
		state.pressed.clear();
		document.removeEventListener("keydown", escListener);
	};

	const escListener = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			closeModal();
		}
	};

	const handleKeyDown = (event) => {
		if (!state.running) return;
		state.pressed.add(event.code);
	};

	const handleKeyUp = (event) => {
		if (!state.running) return;
		state.pressed.delete(event.code);
	};

	closeButtons.forEach((button) =>
		button.addEventListener("click", closeModal)
	);
	restartButton?.addEventListener("click", () => {
		resetGame();
	});

	window.addEventListener("resize", () => {
		if (!state.running) return;
		resizeCanvas();
	});

	window.addEventListener("keydown", (event) => {
		if (!state.running) return;
		if (
			[
				"ArrowUp",
				"ArrowDown",
				"ArrowLeft",
				"ArrowRight",
				"KeyW",
				"KeyA",
				"KeyS",
				"KeyD",
			].includes(event.code)
		) {
			event.preventDefault();
		}
	});

	document.addEventListener("keydown", handleKeyDown);
	document.addEventListener("keyup", handleKeyUp);

	window.GameModal = {
		open: openModal,
		close: closeModal,
		reset: resetGame,
	};
})();
