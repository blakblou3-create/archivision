/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "7af12cc734ec2565c0b14d15fdceb203"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5a5a8b68c787c4fa85945912739595a4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d179335d147239d17e41911be8c9e953"
  }, {
    "url": "index.html",
    "revision": "576af649bbc1a8ccdea6a767508eac51"
  }, {
    "url": "icon.svg",
    "revision": "dfd9b2d731a40344493e9b78491e97fd"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ff754e27de514ec50b864d5913856ba9"
  }, {
    "url": "src/assets/images/villa_travertine_courtyard_1797322769689.jpg",
    "revision": "81dba10b7796a5fef23e9fab0d0654cd"
  }, {
    "url": "src/assets/images/villa_modern_cantilever_1797322769419.jpg",
    "revision": "1a50ffe34aa04ab014b1701cfbbdb56c"
  }, {
    "url": "src/assets/images/building_urban_monolith_1797322770317.jpg",
    "revision": "18fe911597dbaa6150da8a55aac42fdf"
  }, {
    "url": "src/assets/images/building_contemporary_facade_1797322769944.jpg",
    "revision": "683b49377e6fb44e9c70138abeccc63b"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-Ounxo31Z.js",
    "revision": null
  }, {
    "url": "assets/index-C1YqaEBe.css",
    "revision": null
  }, {
    "url": "assets/aistudio/image_85a880b8.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "ff754e27de514ec50b864d5913856ba9"
  }, {
    "url": "icon.svg",
    "revision": "dfd9b2d731a40344493e9b78491e97fd"
  }, {
    "url": "pwa-192x192.png",
    "revision": "d179335d147239d17e41911be8c9e953"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5a5a8b68c787c4fa85945912739595a4"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "7af12cc734ec2565c0b14d15fdceb203"
  }, {
    "url": "manifest.webmanifest",
    "revision": "dc8df90a8f22541e84d4c03c989f846c"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
