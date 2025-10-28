const CACHE_NAME = "arsalan-afzal-portfolio-v2.0";
const RUNTIME_CACHE = "arsalan-runtime-v2.0";
const IMAGE_CACHE = "arsalan-images-v2.0";

const PRECACHE_URLS = [
	"/",
	"/projects",
	"/about",
	"/skills",
	"/contact",
	"/resume",
	"/stats",
	"/hidden/easter",
	"/offline",
	"/static/js/app.js",
	"/static/js/terminal.js",
	"/static/js/game.js",
	"/static/js/sound.js",
	"/static/js/three-widget.js",
	"/static/js/easter.js",
	"/static/js/pwa.js",
	"/static/js/cursor.js",
	"/static/js/scroll-animations.js",
	"/static/js/hero-3d.js",
	"/static/js/achievements.js",
	"/static/js/story-mode.js",
	"/static/manifest.webmanifest",
	"/static/icons/icon.svg",
	"/static/icons/icon-maskable.svg",
	"https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
	"https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js",
	"https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js",
	"https://cdnjs.cloudflare.com/ajax/libs/three.js/r152/three.min.js",
];

// Cache size limits
const MAX_RUNTIME_CACHE_SIZE = 50;
const MAX_IMAGE_CACHE_SIZE = 30;
const CACHE_EXPIRATION_TIME = 7 * 24 * 60 * 60 * 1000; // 7 days

// Install event - precache essential resources
self.addEventListener("install", (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => {
				return cache.addAll(PRECACHE_URLS).catch((err) => {
					console.error("Precaching failed:", err);
					// Continue even if some resources fail
					return Promise.resolve();
				});
			})
			.then(() => self.skipWaiting())
	);
});

// Activate event - cleanup old caches
self.addEventListener("activate", (event) => {
	const currentCaches = [CACHE_NAME, RUNTIME_CACHE, IMAGE_CACHE];

	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys.map((key) => {
						if (!currentCaches.includes(key)) {
							console.log("Deleting old cache:", key);
							return caches.delete(key);
						}
						return undefined;
					})
				)
			)
			.then(() => self.clients.claim())
	);
});

// Helper function to limit cache size
async function limitCacheSize(cacheName, maxItems) {
	const cache = await caches.open(cacheName);
	const keys = await cache.keys();

	if (keys.length > maxItems) {
		// Delete oldest entries
		const deletePromises = keys
			.slice(0, keys.length - maxItems)
			.map((key) => cache.delete(key));
		await Promise.all(deletePromises);
	}
}

// Helper function to check cache freshness
async function isCacheFresh(response) {
	if (!response) return false;

	const dateHeader = response.headers.get("date");
	if (!dateHeader) return false;

	const cacheDate = new Date(dateHeader).getTime();
	const now = Date.now();

	return now - cacheDate < CACHE_EXPIRATION_TIME;
}

// Network-first strategy for HTML
async function networkFirstStrategy(request) {
	try {
		const response = await fetch(request);
		const cache = await caches.open(RUNTIME_CACHE);
		cache.put(request, response.clone());
		await limitCacheSize(RUNTIME_CACHE, MAX_RUNTIME_CACHE_SIZE);
		return response;
	} catch (error) {
		const cachedResponse = await caches.match(request);
		if (cachedResponse) {
			return cachedResponse;
		}
		// Return offline page for navigation requests
		if (request.mode === "navigate") {
			return caches.match("/offline");
		}
		throw error;
	}
}

// Cache-first strategy with network fallback
async function cacheFirstStrategy(request) {
	const cachedResponse = await caches.match(request);

	if (cachedResponse && (await isCacheFresh(cachedResponse))) {
		// Update cache in background (stale-while-revalidate)
		fetch(request)
			.then((response) => {
				if (response.ok) {
					const cache = caches.open(CACHE_NAME);
					cache.then((c) => c.put(request, response));
				}
			})
			.catch(() => {});

		return cachedResponse;
	}

	try {
		const response = await fetch(request);
		if (response.ok) {
			const cache = await caches.open(CACHE_NAME);
			cache.put(request, response.clone());
		}
		return response;
	} catch (error) {
		if (cachedResponse) {
			return cachedResponse;
		}
		throw error;
	}
}

// Image caching strategy
async function imageCacheStrategy(request) {
	const cachedResponse = await caches.match(request);

	if (cachedResponse) {
		return cachedResponse;
	}

	try {
		const response = await fetch(request);
		if (response.ok) {
			const cache = await caches.open(IMAGE_CACHE);
			cache.put(request, response.clone());
			await limitCacheSize(IMAGE_CACHE, MAX_IMAGE_CACHE_SIZE);
		}
		return response;
	} catch (error) {
		// Return a placeholder or throw error
		throw error;
	}
}

// Fetch event - smart caching strategies
self.addEventListener("fetch", (event) => {
	const { request } = event;
	const url = new URL(request.url);

	// Skip non-GET requests and non-HTTP(S) requests
	if (request.method !== "GET" || !url.protocol.startsWith("http")) {
		return;
	}

	// Skip Chrome extensions and other non-app requests
	if (
		url.origin !== self.location.origin &&
		!url.href.includes("cdnjs.cloudflare.com") &&
		!url.href.includes("cdn.jsdelivr.net")
	) {
		return;
	}

	// HTML pages - network-first
	if (
		request.mode === "navigate" ||
		request.headers.get("accept")?.includes("text/html")
	) {
		event.respondWith(networkFirstStrategy(request));
		return;
	}

	// Images - cache-first
	if (request.headers.get("accept")?.includes("image")) {
		event.respondWith(imageCacheStrategy(request));
		return;
	}

	// Scripts, styles, fonts - cache-first with stale-while-revalidate
	if (
		request.url.includes("/static/") ||
		request.url.includes("cdnjs.cloudflare.com") ||
		request.url.includes("cdn.jsdelivr.net") ||
		request.headers.get("accept")?.includes("css") ||
		request.headers.get("accept")?.includes("javascript")
	) {
		event.respondWith(cacheFirstStrategy(request));
		return;
	}

	// Default - network with cache fallback
	event.respondWith(networkFirstStrategy(request));
});

// Background sync for offline form submissions
self.addEventListener("sync", (event) => {
	if (event.tag === "sync-contact-form") {
		event.waitUntil(syncContactForm());
	}
});

async function syncContactForm() {
	// Placeholder for background sync logic
	// Would retrieve queued form data and submit when online
	console.log("Background sync triggered");
}

// Push notification support
self.addEventListener("push", (event) => {
	const data = event.data?.json() ?? {};
	const title = data.title || "New Notification";
	const options = {
		body: data.body || "You have a new notification",
		icon: "/static/icons/icon-192x192.png",
		badge: "/static/icons/icon-maskable.svg",
		vibrate: [200, 100, 200],
		data: data.url || "/",
		actions: [
			{ action: "open", title: "Open" },
			{ action: "close", title: "Close" },
		],
	};

	event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click handler
self.addEventListener("notificationclick", (event) => {
	event.notification.close();

	if (event.action === "open" || !event.action) {
		const urlToOpen = event.notification.data || "/";
		event.waitUntil(
			clients
				.matchAll({ type: "window", includeUncontrolled: true })
				.then((clientList) => {
					// Check if there's already a window open
					for (const client of clientList) {
						if (client.url === urlToOpen && "focus" in client) {
							return client.focus();
						}
					}
					// Open new window if needed
					if (clients.openWindow) {
						return clients.openWindow(urlToOpen);
					}
				})
		);
	}
});

// Message handler for communication with app
self.addEventListener("message", (event) => {
	if (event.data?.type === "SKIP_WAITING") {
		self.skipWaiting();
	}

	if (event.data?.type === "CLEAR_CACHE") {
		event.waitUntil(
			caches.keys().then((keys) => {
				return Promise.all(keys.map((key) => caches.delete(key)));
			})
		);
	}
});
