# Virtual Shopping Gallery (`shop-gallery`)

A browser-based 3D virtual electronics showroom built with **Three.js** and **Vite**, featuring first-person navigation, raycast product inspection, floating 3D price tags, procedural PBR architectural finishes, and an interactive shopping cart.

## Key Features

- **3D Showroom Layout & Lighting:** Polished procedural terrazzo tile floor, two-tone architectural walls with backlit wall posters, ceiling beams with recessed warm-white LED troffers, `ACESFilmicToneMapping`, and `RoomEnvironment` image-based lighting (IBL).
- **3-Tier Display Racks & Signage:** White-oak retail shelves with brushed-metal trim strips, dark-metal support posts, circular product display risers, and high-DPI canvas aisle category signs (`Audio & Wearables`, `Smart Home & Accessories`).
- **GLTFLoader with Procedural Fallbacks:** Loads `.glb` models from `public/assets/models/` and automatically falls back to custom procedural 3D meshes (`THREE.Group`) when `.glb` files are not present.
- **3D Price Placards (`CSS2DRenderer`):** Crisp, formatted USD price tags anchored to each product shelf slot.
- **First-Person Navigation & Collisions:** `PointerLockControls` with `WASD` / Arrow key movement, eye-level height locking, and smooth sliding AABB collision against walls, racks, checkout counter, and indoor planters.
- **Raycast Hover Highlights & Product Info Modal:** Center-screen raycasting highlights targeted products and opens an inspection modal with category badge, description, price, and `"Add to Cart"` action.
- **Persistent Shopping Cart HUD:** Collapsible top-right cart panel with item count badge, running total, per-item quantity (`-` / `+`) and remove (`×`) controls, `"Clear"`, `"Checkout"`, and confirmation toast notifications.

## Controls

| Input | Action |
| --- | --- |
| **Click** (on overlay / canvas) | Lock pointer and start browsing |
| **WASD** / **Arrow Keys** | Walk around the showroom |
| **Mouse** | Look around |
| **Click** (on highlighted product) | Open Product Info Modal |
| **C** | Unlock cursor to interact with the Cart HUD |
| **ESC** | Release pointer lock / close modal |

## Project Structure

```text
shop-gallery/
├── index.html                  # App entry HTML, HUD overlays, modal & cart containers
├── package.json                # Dependencies (three, vite) and npm scripts
├── public/
│   └── assets/
│       ├── models/             # Optional .glb 3D product models
│       └── textures/           # Optional product thumbnails / textures
└── src/
    ├── main.js                 # Three.js scene, PBR textures, controls, raycasting & cart
    ├── style.css               # Full-viewport canvas, HUD, price tag, modal & cart styles
    └── data/
        └── products.js         # Product catalog, rack placement & formatPrice() helper
```

## Getting Started (Local Development)

```bash
# Install dependencies
npm install

# Start Vite development server
npm run dev

# Build production bundle
npm run build
```

## Adding Custom `.glb` Models

Drop `.glb` files matching the `modelPath` entries in `src/data/products.js` into `public/assets/models/` (for example, `public/assets/models/headphones.glb`). On load, `GLTFLoader` automatically scales and centers each `.glb` model onto its shelf riser in place of the procedural 3D fallback.
