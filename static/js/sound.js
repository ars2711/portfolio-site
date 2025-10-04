(() => {
	const SOUND_PREF_KEY = "arsalan_sound_enabled";

	const SOUND_DEFS = {
		typing: { frequency: 860, duration: 0.05, volume: 0.25, throttle: 60 },
		send: { frequency: 520, duration: 0.12, volume: 0.4 },
		hover: { frequency: 720, duration: 0.09, volume: 0.3 },
		toggle: { frequency: 430, duration: 0.08, volume: 0.28 },
		open: { frequency: 360, duration: 0.12, volume: 0.22 },
	};

	const createToneDataUri = (frequency, duration, amplitude = 0.5) => {
		const sampleRate = 44100;
		const numChannels = 1;
		const bitsPerSample = 8;
		const samples = Math.max(1, Math.floor(sampleRate * duration));
		const subChunk2Size = samples * numChannels * (bitsPerSample / 8);
		const chunkSize = 36 + subChunk2Size;

		const buffer = new ArrayBuffer(44 + subChunk2Size);
		const view = new DataView(buffer);
		const data = new Uint8Array(buffer);

		const writeString = (offset, string) => {
			for (let i = 0; i < string.length; i += 1) {
				data[offset + i] = string.charCodeAt(i);
			}
		};

		writeString(0, "RIFF");
		view.setUint32(4, chunkSize, true);
		writeString(8, "WAVE");
		writeString(12, "fmt ");
		view.setUint32(16, 16, true);
		view.setUint16(20, 1, true);
		view.setUint16(22, numChannels, true);
		view.setUint32(24, sampleRate, true);
		view.setUint32(28, sampleRate * numChannels * (bitsPerSample / 8), true);
		view.setUint16(32, numChannels * (bitsPerSample / 8), true);
		view.setUint16(34, bitsPerSample, true);
		writeString(36, "data");
		view.setUint32(40, subChunk2Size, true);

		for (let i = 0; i < samples; i += 1) {
			const t = i / sampleRate;
			const attack = Math.min(1, i / (sampleRate * 0.01));
			const release = Math.min(1, (samples - i) / (sampleRate * 0.02));
			const envelope = Math.max(0, Math.min(1, attack * release));
			const sample =
				Math.sin(2 * Math.PI * frequency * t) * amplitude * envelope;
			const value = Math.round(sample * 127 + 128);
			data[44 + i] = Math.max(0, Math.min(255, value));
		}

		let binary = "";
		const chunk = 0x8000;
		for (let i = 0; i < data.length; i += chunk) {
			const subArray = data.subarray(i, i + chunk);
			binary += String.fromCharCode.apply(null, Array.from(subArray));
		}

		return `data:audio/wav;base64,${btoa(binary)}`;
	};

	const audioPool = new Map();
	const lastPlayed = {};

	const state = {
		enabled: true,
		toggleButton: null,
	};

	const ensureAudio = (key) => {
		if (audioPool.has(key)) return audioPool.get(key);
		const def = SOUND_DEFS[key];
		if (!def) return null;
		const uri =
			def.src ||
			createToneDataUri(def.frequency, def.duration, def.amplitude ?? 0.5);
		const audio = new Audio(uri);
		audio.volume = def.volume ?? 0.3;
		audioPool.set(key, audio);
		return audio;
	};

	const updateToggleVisual = () => {
		if (!state.toggleButton) return;
		state.toggleButton.setAttribute(
			"aria-pressed",
			state.enabled ? "true" : "false"
		);
		state.toggleButton.dataset.soundOn = state.enabled ? "true" : "false";
		state.toggleButton.classList.toggle("opacity-50", !state.enabled);
		const nextLabel = state.enabled
			? state.toggleButton.dataset.labelOn ||
			  state.toggleButton.getAttribute("data-label-on")
			: state.toggleButton.dataset.labelOff ||
			  state.toggleButton.getAttribute("data-label-off");
		if (nextLabel) {
			state.toggleButton.setAttribute("aria-label", nextLabel);
		}
		const icon = state.toggleButton.querySelector("span[aria-hidden='true']");
		if (icon) {
			icon.textContent = state.enabled ? "🔊" : "🔇";
		}
	};

	const setEnabled = (value) => {
		state.enabled = Boolean(value);
		localStorage.setItem(SOUND_PREF_KEY, state.enabled ? "1" : "0");
		updateToggleVisual();
	};

	const playSound = (name) => {
		if (!state.enabled) return;
		const def = SOUND_DEFS[name];
		if (!def) return;
		const now = performance.now();
		const throttle = def.throttle || 0;
		if (throttle && lastPlayed[name] && now - lastPlayed[name] < throttle) {
			return;
		}
		lastPlayed[name] = now;
		const audio = ensureAudio(name);
		if (!audio) return;
		try {
			audio.currentTime = 0;
			void audio.play();
		} catch (error) {
			console.warn("Audio playback blocked", error);
		}
	};

	const attachToggle = (button) => {
		if (!button || state.toggleButton === button) return;
		state.toggleButton = button;
		updateToggleVisual();
		button.addEventListener("click", () => {
			setEnabled(!state.enabled);
			if (state.enabled) {
				playSound("toggle");
			}
		});
	};

	const initialise = () => {
		const stored = localStorage.getItem(SOUND_PREF_KEY);
		if (stored === "0") {
			state.enabled = false;
		}
		updateToggleVisual();
	};

	window.SoundBoard = {
		play: playSound,
		attachToggle,
		setEnabled,
		isEnabled: () => state.enabled,
	};

	initialise();
})();
