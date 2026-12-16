# SmartPantry

SmartPantry is a collaborative full-stack web application for managing household pantry inventory, planning shopping lists, and tracking product-related food warnings.

**[Live demo](https://smartpantry-portfolio.onrender.com/)**

Created as a collaborative educational project, this portfolio copy presents the application and Anna Chernii's frontend and UI/UX work. It is published with both contributors' consent.

## Features

- User registration and authentication
- Session restoration after page reload and automatic token renewal for authenticated requests
- Household creation and selection
- Pantry inventory with quantities, storage locations, fill levels, and best-before dates
- Product search and manual product creation
- Independent and inventory-linked shopping lists
- Transfer of purchased shopping-list items into inventory
- Food-warning retrieval and product warning indicators
- Inventory search, filtering, and sorting

Features labelled **Coming soon** in the interface, including offers and recipes, are not implemented.

A household is currently required to use inventory and shopping lists; personal use without a household is planned.

Educational portfolio project with an English interface. Food warnings come from [lebensmittelwarnung.de](https://www.lebensmittelwarnung.de/) in German; name-based matching may miss results across languages.

## Screenshots

Screenshots use illustrative sample data supplied in the browser.

### Pantry inventory

![Pantry inventory with quantities, storage locations and low-stock status](./docs/screenshots/inventory-desktop.png)

### Shopping list

![Inventory-linked shopping list with purchased items and shopping progress](./docs/screenshots/shopping-list-desktop.png)

<details>
<summary>Welcome, household dashboard, food-warning badge and mobile inventory</summary>

#### Welcome

![SmartPantry welcome screen](./docs/screenshots/welcome-desktop.png)

#### Household dashboard

![Household dashboard with inventory and shopping-list navigation](./docs/screenshots/home-desktop.png)

#### Mobile inventory

<img src="./docs/screenshots/inventory-mobile.png" alt="Inventory on a 390-pixel-wide mobile screen" width="300" />

#### Food-warning badge

Illustrative warning supplied in the browser to demonstrate the badge UI. This is not a real recall or evidence of an end-to-end live-feed match.

![Inventory card showing a related food-warning badge with sample data](./docs/screenshots/warning-inventory.png)

</details>

## Technology

- **Frontend:** React 19, TypeScript, Vite, CSS.
- **Backend:** Bun, Express 5, TypeScript, PostgreSQL, Sequelize 6, Zod, JWT access tokens and rotating refresh-token cookies.

## Collaboration and contributions

- **Anna Chernii** — frontend, UI/UX, wireframes, and visual design of the project presentation.
- **Thomas Engel** — backend and text content for the project presentation.

Anna Chernii and Thomas Engel jointly designed the database schema and table relationships using dbdiagram.io.

## Local setup

### Prerequisites

- Node.js 24 LTS with npm (frontend verified with Node.js 24.22.3)
- [Bun](https://bun.sh/)
- PostgreSQL

### 1. Configure and start the backend

Start PostgreSQL and create an empty database. From the repository root:

```bash
cd backend
cp .env.example .env
```

In `backend/.env`, configure `PG_HOST`, `PG_PORT`, `PG_DB`, `PG_USER`, and `PG_PASS` for your database. Generate two different random JWT secrets with `openssl rand -hex 32`, one for each `JWT_*_SECRET` variable. Keep `.env` private.

For cloud PostgreSQL, set `DATABASE_URL` instead of `PG_*`; this connection uses TLS with certificate verification.

Install dependencies and start the API:

```bash
bun install
bun run dev
```

The API defaults to `http://localhost:3000`. Sequelize creates missing tables on startup. Users and products are created through the application.

### 2. Configure and start the frontend

In a second terminal, start from the repository root:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend defaults to `http://localhost:5173`. If the backend runs elsewhere, update `VITE_API_URL` and the backend `FRONTEND_ORIGIN`.

Keep both servers running. Open the frontend URL and select **Create Account** before logging in for the first time.

For hosting the portfolio demo, see [Render + Neon setup](./docs/deployment.md).

## Design and presentation

- [Wireframes](./Wireframes.svg) — created by Anna Chernii during development.
- [Project presentation (PDF)](./Intelligente%20Einkaufsliste.pdf) — visual design by Anna Chernii, text content by Thomas Engel; presented to classmates and teachers and includes the authors and their roles.

