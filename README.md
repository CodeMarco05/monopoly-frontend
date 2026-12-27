# monopoly-frontend

A web client for a Monopoly-style game on maps you draw yourself. The board is a
low-poly 3D world, the rules live in the backend, and you log in with Pocket ID.

![Gameplay](assets/gameplay.gif)

A sharper version of the clip: [assets/gameplay.mp4](assets/gameplay.mp4).

The pictures show made-up players on a test server.

## Worlds

Pick the look in the header; it is remembered in your browser. There are five:
Roman Empire, Middle Ages, Futuristic, Everyday and a plain one called Simple.

### Roman Empire

![Board in the Roman Empire world](assets/world-roman.jpg)

### Middle Ages

![Board in the Middle Ages world](assets/world-medieval.jpg)

### Futuristic

<img src="assets/world-future.jpg" alt="Board in the Futuristic world" width="420">

## Reading the board

- The bottom of each field wears the color of its street group.
- A colored border and a flag show who owns it. Nobody else gets a border.
- Unowned properties stay bare; buildings appear once somebody buys them.
- The camera follows whoever is playing, or shows the whole board or a top view.
  Drag or use WASD to move, right-drag or Q and E to turn, scroll to zoom.
- Double-click a field or a figure to look at it up close.

![The camera following a player](assets/follow-player.jpg)

## Playing

### Payments

Every payment is shown from left to right: who pays, how much and why, and who
gets it. The dice land in a basket beside the board.

![A payment](assets/payment.jpg)

### Auctions

The auction stays at the bottom of the board until it is over, with the highest
bid, who has passed and quick bid amounts.

![An auction](assets/auction.jpg)

### Special moves

Lucky dice, cheat dice, the robber and attacks, each explained before you pay.
To pick a field you look straight down at the targets; an attack shows what it
takes off price and rent.

| Special moves | Aiming an attack |
| --- | --- |
| ![Special moves](assets/specials.jpg) | ![Targets](assets/targeting.jpg) |

At a crossing you can pay to go another way. Each way says beforehand whether it
is free and what it costs.

### Your properties

"My properties" lists what you own by street group and marks it on the map.

- Build a house with one click, here or on the card of a field. If you cannot,
  it says why.
- See who holds the streets you are missing, and offer them a trade.
- Sell a street: players who collect that group are offered first.

![My properties](assets/my-properties.jpg)

### Trading and loans

Offer money and properties at any time. You are told when your offer is accepted
or refused. Loans show their interest before you take one, also without a login.

![The trade window](assets/trade.jpg)

### Your figure

Choose a car, a character or a creature, each with its own animation. The choice
stays in your browser.

![Choosing a figure](assets/figures.jpg)

## Replay and ranking

Go through a finished or running game: drag or scroll on the chart, jump by turn,
change the speed, or click a move in the list.

![Replay](assets/replay.jpg)

The detailed view shows what every player's score is made of, a chart for each
category and the statistics up to that move. A report opens when a game ends.

![Detailed replay](assets/replay-detailed.jpg)

## Setting up a game

Start from a preset or set every house rule yourself. Games can have a password,
a join link and code, and bots.

| New game | House rules |
| --- | --- |
| ![New game](assets/new-game.jpg) | ![House rules](assets/house-rules.jpg) |

## Maps

Draw your own board: place fields, connect them with arrows, set prices, street
groups and settings, and check it in 3D.

| Your maps | Editor |
| --- | --- |
| ![Maps](assets/maps.jpg) | ![Map editor](assets/map-editor.jpg) |

## Comfort

"View" sets what is drawn and how fast it plays: signs beside fields, scenery,
animations, payments, interface size and more. Panels and windows can be resized,
Escape closes what is open, and there is a flat 2D board that is fully playable.

| View settings | 2D board |
| --- | --- |
| ![View settings](assets/view-settings.jpg) | ![2D board](assets/board-2d.jpg) |

## Built with

Next.js, React, TypeScript, Tailwind CSS, shadcn/ui and three.js through React
Three Fiber. Most models are built in code; the characters and vehicles are
[KayKit](https://kaylousberg.com/game-assets) models (CC0).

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
3000). The container reads them when it starts, so restart it after changing
one; the image needs none of them to build. They must be addresses the
**browser** can reach, not container names.

To run a released image:

```sh
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=https://api.example.com \
  -e NEXT_PUBLIC_POCKET_ID_URL=https://id.example.com \
  -e NEXT_PUBLIC_POCKET_ID_CLIENT_ID=your-client-id \
  ghcr.io/codemarco05/monopoly-frontend:latest
```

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
