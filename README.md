# monopoly-frontend

## Development

```sh
pnpm install
pnpm dev        # http://localhost:3000
```

The backend is expected at `http://localhost:8080` (override with
`NEXT_PUBLIC_API_URL`). Its `CORS_ORIGINS` must include `http://localhost:3000`.

### Login

Put this into `.env` and restart the server:

```sh
NEXT_PUBLIC_POCKET_ID_URL=https://id.example.com
NEXT_PUBLIC_POCKET_ID_CLIENT_ID=
# Resource URI of the backend's API in Pocket ID
NEXT_PUBLIC_POCKET_ID_RESOURCE=
```

In Pocket ID, the client is public with PKCE. Callback URL:
`http://localhost:3000/auth/callback`. Logout callback URL:
`http://localhost:3000`. Use your own domain in production.

## Docker

```sh
docker compose up -d --build
```

Compose reads `.env`: the `NEXT_PUBLIC_*` values above and `APP_PORT` (default
3000). The `NEXT_PUBLIC_*` values are built into the pages, so rebuild after
changing one. They must be addresses the **browser** can reach, not container
names.

On another address or port, also add it to the backend's `CORS_ORIGINS`, and
use it for the callback and logout URLs in Pocket ID.

## Layout

```
src/app/            routes
src/components/
  layout/           header, page title, login guard
  game/             lobby form, play view, trading, replay
  maps/             map editor
  ui/               shadcn parts
src/three/          everything in 3D
  board/            the game board, figures, camera, close-up views
  environment/      ground, water, scenery, things on the fields
  engine/           building and loading models, materials
  worlds/           the four looks
  avatar/           choosing your figure
  ui/               3D icons and page scenes
src/hooks/          data loading, live stream, move playback
src/lib/            server API, login, types, small stores
public/models/      KayKit models (CC0)
```
