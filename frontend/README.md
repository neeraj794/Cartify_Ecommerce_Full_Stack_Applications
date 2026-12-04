# Cartify

Cartify is a responsive React and Vite e-commerce demo with separate customer and administrator experiences. It uses JSON Server as a local mock API for products, users, and shopping-cart records.

The application supports product browsing and filtering, product details, customer cart operations, admin product management, and admin user management. Authentication is frontend/demo-only and the project is not ready for production use.

## Features

### Customer experience

- Switch between the admin and user login forms on the landing page
- Browse products by category
- Open a product detail page
- Add products to a cart
- Increase or decrease cart quantities
- Remove items from the cart
- View the calculated cart subtotal
- Read the Cartify About page

### Administrator experience

- Log in with a fixed demo admin credential
- View a store dashboard
- Browse and filter products
- Add new products
- View and delete products
- View registered users
- Add users
- Delete users

### Shared UI

- Role-specific navigation
- Cartify logo and responsive layouts
- Toast notifications for success, errors, and warnings
- A placeholder forgot-password page
- A fallback page for unknown routes

## Technology stack

| Area | Technology |
| --- | --- |
| UI | React 19 |
| Routing | React Router |
| Build tool | Vite 8 |
| HTTP client | Axios |
| Styling | Custom CSS |
| Icons | Material UI Icons |
| Notifications | React Toastify |
| Mock API | JSON Server |
| Code quality | ESLint |

## Application routes

### Public routes

| Route | Component | Description |
| --- | --- | --- |
| `/` | `Landingpage` | Login switcher for admin and customer accounts |
| `/forget` | `ForgotPassword` | Placeholder forgot-password screen |
| `/*` | `Pagenotfound` | Fallback for unmatched routes |

### Customer routes

| Route | Component | Description |
| --- | --- | --- |
| `/usersportal/` | `Home` | Customer welcome page |
| `/usersportal/products` | `Product` | Product catalog and category filters |
| `/usersportal/viewmore/:id` | `ViewMore` | Product details and add-to-cart action |
| `/usersportal/addcarts/:id` | `AddCarts` | Confirm and add a product to the cart |
| `/usersportal/carts` | `Carts` | Cart items, quantities, and subtotal |
| `/usersportal/about` | `About` | Cartify information and values |

### Administrator routes

| Route | Component | Description |
| --- | --- | --- |
| `/adminportal/` | `Home` | Admin dashboard |
| `/adminportal/products` | `Product` | Product catalog and add-product action |
| `/adminportal/viewmore/:id` | `ViewMore` | Product details and delete action |
| `/adminportal/addproducts` | `AddProduct` | Create a product |
| `/adminportal/users` | `Users` | User table and delete actions |
| `/adminportal/addusers` | `AddUsers` | Register a user in JSON Server |

## Requirements

- Node.js `20.19+` or `22.12+` for Vite 8
- npm
- Two terminal sessions for local development

Check the local versions:

```bash
node --version
npm --version
```

## Installation

Clone the repository and install dependencies:

```bash
git clone <repository-url>
cd cartify
npm install
```

## Run locally

Start JSON Server on port `4000`:

```bash
npx json-server --watch src/jsondata/appdata.json --port 4000
```

JSON Server is included as a development dependency in `package.json`.

In a second terminal, start Vite:

```bash
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

Both processes must remain running: the React application calls `http://localhost:4000` directly.

## Demo credentials

The admin login uses fixed values in `src/components/Admin/Adminlogin.jsx`:

- Email: `Admin@gmail.com`
- Password: `Admin@123`

Customer accounts are read from the `users` collection. A user can log in with a matching email and password from `src/jsondata/appdata.json`, or add a new account through the admin user form.

> Replace demo records and credentials before sharing the project. Never use real passwords or personal data in the local JSON file.

## Mock API

The API database is [`src/jsondata/appdata.json`](src/jsondata/appdata.json). JSON Server exposes each top-level collection as an endpoint.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/products` | Retrieve all products |
| `GET` | `/products/:id` | Retrieve one product |
| `POST` | `/products` | Add a product |
| `DELETE` | `/products/:id` | Delete a product |
| `GET` | `/users` | Retrieve all users |
| `POST` | `/users` | Add a user |
| `DELETE` | `/users/:id` | Delete a user |
| `GET` | `/carts` | Retrieve cart records |
| `POST` | `/carts` | Add a cart record |
| `PATCH` | `/carts/:id` | Update cart quantity |
| `DELETE` | `/carts/:id` | Remove a cart record |

### Product data

Products use `title`, `price`, `description`, `category`, `image`, and `rating`. `rating` contains `rate` and `count`.

The supported category values are:

- `men's clothing`
- `jewelery`
- `electronics`
- `women's clothing`

### Cart data

Cart records contain `productId`, `title`, `price`, `image`, and `quantity`. Adding an existing product increments its quantity instead of creating a duplicate cart record.

### Price display

Product and cart prices are stored in the mock data as USD-like numeric values. The UI currently converts them to Indian rupees with a fixed `92.65` multiplier and displays rounded integer values.

## Available npm scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create the production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |

## Project structure

```text
cartify/
├── public/
├── src/
│   ├── assets/
│   │   └── images/
│   ├── components/
│   │   ├── Admin/
│   │   │   ├── Adminlogin.jsx
│   │   │   ├── AdminNavbar.jsx
│   │   │   ├── AdminPortal.jsx
│   │   │   ├── AddProduct.jsx
│   │   │   ├── AddUsers.jsx
│   │   │   └── Users.jsx
│   │   ├── User/
│   │   │   ├── AddCarts.jsx
│   │   │   ├── Carts.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── UserNavbar.jsx
│   │   │   ├── Userlogin.jsx
│   │   │   └── Usersportal.jsx
│   │   ├── Home.jsx
│   │   ├── Landingpage.jsx
│   │   ├── Pagenotfound.jsx
│   │   └── Product.jsx
│   ├── jsondata/
│   │   └── appdata.json
│   ├── pages/
│   │   ├── About.jsx
│   │   ├── ForgotPassword.jsx
│   │   └── ViewMore.jsx
│   ├── App.css
│   ├── App.jsx
│   └── main.jsx
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

## Architecture and data flow

`src/main.jsx` mounts the React application inside `BrowserRouter` and configures the shared toast container.

`src/App.jsx` defines public, customer, and admin route groups. `AdminPortal` and `Usersportal` each provide nested routes and role-specific navigation.

Product and cart pages communicate with JSON Server through Axios. There is no global state store or backend session; page state is local React state, and cart/user/product records persist only in `appdata.json`.

The `Navbar` component determines the navigation type from the current URL, allowing the same shell to render admin or customer links.

## Styling

Most application styles are maintained in [`src/App.css`](src/App.css). It contains the landing, dashboard, catalog, product details, user management, cart, About, and shared navigation styles.

Public images and the Cartify logo are stored in `public/` and [`src/assets/images/`](src/assets/images/).

## Current limitations

- Login credentials are checked in the browser and are not protected or server-validated.
- The forgot-password page is only a placeholder.
- The app has no real checkout or payment flow.
- JSON Server is for local development and is not a production database.
- Data is stored in a shared local JSON file rather than per-user sessions.
- Passwords and personal fields are stored in plain text in the demo JSON data.
- API and conversion URLs/values are hard-coded in components.
- The frontend does not provide a secure authorization guard; routes can be opened directly.
- Some add and update flows include basic error handling, but not every network edge case is covered.
- Product prices and stock ratings use demo/mock values.

## Troubleshooting

### JSON Server does not start

Confirm that port `4000` is available and that the database file is valid JSON:

```bash
npx json-server --watch src/jsondata/appdata.json --port 4000
```

### Products, users, or carts do not load

- Keep JSON Server running on port `4000`
- Verify `http://localhost:4000/products`, `/users`, and `/carts`
- Restart JSON Server after manually editing `appdata.json`
- Check the browser developer console for Axios or CORS errors

### Dependency or Node.js errors

Use a supported Node.js version and reinstall dependencies if needed:

```bash
npm install
```

### Reset demo data

Stop JSON Server and restore or edit `src/jsondata/appdata.json`, then start JSON Server again.

## Production recommendations

Before deploying Cartify, replace JSON Server and client-side credential checks with a secure backend. Add password hashing, server-side authentication, authorization, database-backed cart ownership, validated API inputs, environment-based API URLs, real checkout/payment integration, and appropriate privacy and retention controls.

## License

No license is currently specified in this repository.
