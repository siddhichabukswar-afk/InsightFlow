# InsightFlow — AI-Powered Business Analytics Dashboard

InsightFlow is a full-stack business analytics dashboard designed to help businesses manage customers, products, sales, and performance analytics from one place.

## Features

- User registration and login
- Secure password hashing and JWT authentication
- Business-specific accounts and data isolation
- Interactive dashboard with Chart.js
- Revenue, orders, customers, and gross profit analytics
- Customer management (add, edit, delete)
- Product management (add, edit, delete)
- Sales recording and sales history
- Automatic dashboard updates after recording sales
- Demo data generator
- Responsive mobile-friendly interface

## Technology Stack

**Frontend**
- HTML
- CSS
- JavaScript
- Chart.js

**Backend**
- Node.js
- Express.js
- PostgreSQL
- JWT
- bcryptjs

## Project Structure

```text
insightflow-dashboard/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── dashboard.js
│   │   ├── product-management.js
│   │   └── sales-management.js
│   └── assets/
├── backend/
│   ├── server.js
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── config/
│   └── package.json
├── database/
│   └── schema.sql
└── README.md
```

## Installation and Setup

### 1. Requirements

Install:
- Node.js
- PostgreSQL
- Visual Studio Code
- Live Server extension for VS Code

### 2. Database Setup

1. Open PostgreSQL.
2. Create a database named `insightflow`.
3. Run the SQL commands from `database/schema.sql`.

### 3. Backend Setup

Open a terminal in the backend folder:

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
DB_USER=your_postgres_username
DB_HOST=localhost
DB_NAME=insightflow
DB_PASSWORD=your_postgres_password
DB_PORT=5432
PORT=5000
JWT_SECRET=your_secure_random_secret
```

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

### 4. Frontend Setup

1. Open the `frontend` folder in VS Code.
2. Right-click `index.html`.
3. Select **Open with Live Server**.
4. Open the login page and register an account.

## Usage

1. Register a business account.
2. Log in to InsightFlow.
3. Add customers and products.
4. Record sales.
5. Monitor business performance through the dashboard.
6. Use the demo data generator to populate an empty account with sample data.

## Security

- Passwords are stored as bcrypt hashes.
- Authentication uses JWT tokens.
- Protected API routes require authentication.
- Business records are scoped to the authenticated account.
- Environment secrets should never be committed to version control.

## Project Status

Core dashboard, authentication, customer management, product management, sales management, analytics, and responsive layout are implemented.

---

**InsightFlow — Turn Business Data Into Better Decisions.**