const CACHE_NAME = "arsalan-afzal-portfolio-v1";
const PRECACHE_URLS = [
	"/",
	"/hidden/easter",
	"/offline",
	"/static/js/app.js",
	"/static/js/terminal.js",
	"/static/js/game.js",
	"/static/js/sound.js",
	"/static/js/three-widget.js",
	"/static/js/easter.js",
	"/static/js/pwa.js",
	"/static/manifest.webmanifest",
	"/static/icons/icon.svg",
	"/static/icons/icon-maskable.svg",
];

self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(PRECACHE_URLS))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys.map((key) => {
						if (key !== CACHE_NAME) {
							return caches.delete(key);
						}
						return undefined;
					})
				)
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener("fetch", (event) => {
	const { request } = event;

	if (
		request.method !== "GET" ||
		!request.url.startsWith(self.location.origin)
	) {
		return;
	}

	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request)
				.then((response) => {
					const clone = response.clone();
					caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
					return response;
				})
				.catch(() =>
					caches
						.match(request)
						.then((match) => match || caches.match("/offline"))
				)
		);
		return;
	}

	event.respondWith(
		caches.match(request).then((cachedResponse) => {
			if (cachedResponse) {
				return cachedResponse;
			}

			return fetch(request)
				.then((networkResponse) => {
					if (
						!networkResponse ||
						networkResponse.status !== 200 ||
						networkResponse.type === "opaque"
					) {
						return networkResponse;
					}
					const responseClone = networkResponse.clone();
					caches
						.open(CACHE_NAME)
						.then((cache) => cache.put(request, responseClone));
					return networkResponse;
				})
				.catch(() => caches.match("/offline"));
		})
	);
});
