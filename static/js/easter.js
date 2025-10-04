(() => {
	const config = window.LUMI_CONFIG || {};
	const messagesEl = document.getElementById("lumi-messages");
	const typingEl = document.getElementById("lumi-typing");
	const emptyEl = document.getElementById("lumi-empty");
	const form = document.getElementById("lumi-form");
	const input = document.getElementById("lumi-input");
	const suggestionContainer = document.getElementById("lumi-suggestions");
	const delayMs = 450;

	if (!messagesEl || !form || !input) {
		return;
	}

	const normalise = (value) =>
		(value || "")
			.toString()
			.toLowerCase()
			.normalize("NFD")
			.replace(/\p{Diacritic}/gu, "");

	const scrollToBottom = () => {
		messagesEl.scrollTop = messagesEl.scrollHeight;
	};

	const toggleEmptyState = (hasMessages) => {
		if (!emptyEl) return;
		emptyEl.classList.toggle("hidden", hasMessages);
	};

	const createMessageBubble = (role, text) => {
		const wrapper = document.createElement("div");
		wrapper.className = "flex gap-3";

		const bubble = document.createElement("div");
		bubble.className =
			role === "user"
				? "ml-auto max-w-[85%] rounded-2xl bg-brand text-slate-950 px-4 py-3 shadow-md"
				: "mr-auto max-w-[90%] rounded-2xl border border-slate-200 bg-white/90 px-4 py-3 shadow dark:border-slate-800 dark:bg-slate-900/80";
		bubble.textContent = text;

		const avatar = document.createElement("div");
		avatar.className =
			role === "user"
				? "hidden"
				: "mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/20 text-brand";
		if (role !== "user") {
			avatar.textContent = "✶";
		}

		if (role === "user") {
			wrapper.appendChild(bubble);
		} else {
			wrapper.appendChild(avatar);
			wrapper.appendChild(bubble);
		}

		return wrapper;
	};

	const addMessage = (role, text) => {
		const node = createMessageBubble(role, text);
		messagesEl.appendChild(node);
		toggleEmptyState(true);
		scrollToBottom();
	};

	const findReply = (message) => {
		const responses = Array.isArray(config.responses) ? config.responses : [];
		const normalisedMessage = normalise(message);

		for (const response of responses) {
			const keywords = Array.isArray(response.keywords)
				? response.keywords
				: [];
			const match = keywords.some((keyword) =>
				normalisedMessage.includes(normalise(keyword))
			);
			if (match && response.reply) {
				return response.reply;
			}
		}

		return (
			config.fallback ||
			"Lumi is still learning that story. Try asking about projects, experiments, or collaboration."
		);
	};

	const respond = (prompt) => {
		typingEl?.classList.remove("hidden");
		window.SoundBoard?.play("open");

		window.setTimeout(() => {
			typingEl?.classList.add("hidden");
			const reply = findReply(prompt);
			addMessage("lumi", reply);
			scrollToBottom();
		}, delayMs);
	};

	const handleSubmit = (prompt) => {
		const value = prompt.trim();
		if (!value) {
			input.focus();
			return;
		}

		addMessage("user", value);
		window.SoundBoard?.play("send");
		respond(value);
	};

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const prompt = input.value;
		input.value = "";
		handleSubmit(prompt);
	});

	if (suggestionContainer) {
		suggestionContainer.addEventListener("click", (event) => {
			const target = event.target;
			if (!(target instanceof HTMLElement)) return;
			const suggestion = target.getAttribute("data-lumi-suggestion");
			if (!suggestion) return;
			input.value = "";
			handleSubmit(suggestion);
		});
	}

	const intro = config.intro;
	if (intro) {
		addMessage("lumi", intro);
	}
})();
