document.addEventListener("DOMContentLoaded", () => {
	if (!("serviceWorker" in navigator)) {
		return;
	}

	const register = () => {
		navigator.serviceWorker
			.register("/static/js/service-worker.js", { scope: "/" })
			.then((registration) => {
				registration.onupdatefound = () => {
					const installingWorker = registration.installing;
					if (!installingWorker) return;
					installingWorker.addEventListener("statechange", () => {
						if (
							installingWorker.state === "installed" &&
							navigator.serviceWorker.controller
						) {
							window.dispatchEvent(new CustomEvent("pwa:update-available"));
						}
					});
				};
			})
			.catch((error) => {
				console.warn("Service worker registration failed", error);
			});
	};

	register();
});
