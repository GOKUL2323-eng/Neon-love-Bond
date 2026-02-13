const CACHE_NAME = 'neon-bond-v3-cache';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './script.js',
    './icon.svg',
    './manifest.json',
    'https://fonts.googleapis.com/css2?family=Fredoka+One&family=Poppins:wght@300;400;600;700;800&family=Nunito:wght@400;700;800&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js'
];

// Install event - cache all assets
self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                return cache.addAll(ASSETS)
                    .catch(err => {
                        console.log('Some assets could not be cached:', err);
                        return cache.addAll([
                            './',
                            './index.html',
                            './style.css',
                            './script.js'
                        ]);
                    });
            })
    );
    self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch event - serve from cache, fall back to network
self.addEventListener('fetch', (e) => {
    // For document requests, try network first
    if (e.request.mode === 'navigate') {
        e.respondWith(
            fetch(e.request)
                .then(response => {
                    return caches.open(CACHE_NAME).then(cache => {
                        cache.put(e.request, response.clone());
                        return response;
                    });
                })
                .catch(() => {
                    return caches.match(e.request);
                })
        );
    } else {
        // For other requests, serve from cache with network fallback
        e.respondWith(
            caches.match(e.request)
                .then((response) => {
                    return response || fetch(e.request)
                        .then(response => {
                            // Don't cache if it's not a success
                            if (!response || response.status !== 200) {
                                return response;
                            }
                            const responseClone = response.clone();
                            caches.open(CACHE_NAME)
                                .then(cache => {
                                    cache.put(e.request, responseClone);
                                });
                            return response;
                        })
                        .catch(() => {
                            // Return offline page if available
                            return caches.match('./index.html');
                        });
                })
        );
    }
});

// Handle messages from the app
self.addEventListener('message', (e) => {
    if (e.data && e.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
