# Bandhan Cafe 🍽️

A full-stack React and Express application for managing a cafe's operations with TypeScript, Postgres with Supabase, and JWT authentication.

## 🚀 Features

- **Frontend**: React-based responsive user interface
- **Backend**: Express.js REST API with TypeScript
- **Database**: Postgres DB with Supabase
- **Authentication**: JWT-based user authentication
- **Security**: Helmet, CORS, rate limiting
- **Production Ready**: Optimized for deployment on cloud platforms

## 📦 Installation

```bash
# Install dependencies with yarn
yarn install

# Copy environment variables
cp .env.example .env
# Edit .env with your actual values
```

## 🏃‍♂️ Development

```bash
# Start both client and server with hot reload
yarn dev

# Start only server
yarn dev:server

# Start only client
yarn dev:client
```

## 🏗️ Production Build

```bash
# Build both client and server
yarn build

# Build only client
yarn build:client

# Build only server
yarn build:server
```

## 🚀 Deployment

### Environment Variables

Create a `.env` file with the following variables:

```env
NODE_ENV=development
PORT=9000

VITE_SUPABASE_URL=supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_key
```

### Deploy to Production

```bash
# Build the application
yarn build

# Start the production server
yarn start
```

### Cloud Deployment Options

#### Vercel

1. Connect your GitHub repo to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push

## 📁 Project Structure

```
src/
├── client/              # React frontend
│   ├── index.html
│   ├── index.tsx
│   ├── components/
│   └── hooks/
├── server/              # Express backend
│   ├── index.ts         # Server configuration
│   ├── routes/          # API routes
│   ├── models/          # Database models
│   ├── middleware/      # Custom middleware
│   └── utils/           # Utility functions
└── index.ts             # Application entry point

public/                  # Built client assets
dist/                    # Compiled server code
```

## 🔧 Available Scripts

| Command             | Description                                   |
| ------------------- | --------------------------------------------- |
| `yarn dev`          | Start development with both client and server |
| `yarn dev:server`   | Start only Express server                     |
| `yarn dev:client`   | Start only React client                       |
| `yarn build`        | Build for production                          |
| `yarn build:client` | Build only client                             |
| `yarn build:server` | Build only server                             |
| `yarn start`        | Start production server                       |
| `yarn clean`        | Clean build files                             |
| `yarn type-check`   | Run TypeScript checks                         |

## 🌐 API Endpoints

All JSON request bodies should use `Content-Type: application/json`. Admin API
routes are mounted under `/api/admin`; login is mounted under `/auth`.

### Authentication

| Method and path    | Request                                 | Response                                                                                                                                   |
| ------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /auth/login` | JSON: `{"username":"…","password":"…"}` | `200 {"success":true,"message":"Login successful"}` or `401 {"success":false,"message":"Invalid username or password. Please try again."}` |

### Dashboard

| Method and path                  | Request                                                                                                                                                    | Response                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `GET /api/admin/dashboard/stats` | Optional query parameters: `year` (four-digit year or `all`) and `month` (`1`–`12` or `all`). Month is applied only when a specific year is also provided. | The totals object described below. |

Response:

```json
{
  "totalRevenue": 0,
  "totalExpenses": 0,
  "totalBeverageExpenses": 0,
  "totalHookahRevenue": 0,
  "totalHookahExpense": 0,
  "totalPayout": 0,
  "totalRoomRevenue": 0,
  "netProfit": 0
}
```

### Employees

Employee objects use `name`, `email`, `phone`, `role`, `salary`, `hire_date`,
and `status` (`active` or `inactive`). `address` and `emergency_contact` are
optional.

| Method and path                   | Request                                                              | Response                                        |
| --------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------- |
| `GET /api/admin/employees`        | No body.                                                             | `{"success":true,"data":[employee, ...]}`       |
| `POST /api/admin/employees`       | JSON employee fields. `status` is optional and defaults to `active`. | `201 {"success":true,"data":employee}`          |
| `PUT /api/admin/employees/:id`    | Employee ID in the path; JSON object with fields to update.          | `{"success":true,"data":employee}`              |
| `DELETE /api/admin/employees/:id` | Employee ID in the path; no body.                                    | `{"success":true,"message":"Employee deleted"}` |

Errors include `400` for an invalid ID, `404` when the employee does not
exist, `502` for a database failure, and `500` for an unexpected server error.

### Staff payments

| Method and path                        | Request                                             | Response                                                          |
| -------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| `GET /api/admin/staff-payments`        | No body.                                            | `{"payments":[payment, ...]}`, ordered by date and ID descending. |
| `POST /api/admin/staff-payments`       | JSON shown below.                                   | `201 {"payment":payment}`                                         |
| `PUT /api/admin/staff-payments/:id`    | Payment ID in the path; same JSON fields as create. | `{"payment":payment}`                                             |
| `DELETE /api/admin/staff-payments/:id` | Payment ID in the path; no body.                    | `{"message":"Staff payment deleted successfully"}`                |

Create request:

```json
{
  "date": "2026-11-19",
  "name": "Employee Name",
  "description": "Payment details",
  "type": "salary",
  "amount": 25000
}
```

`date` must be a valid `YYYY-MM-DD` date, `name` and `description` must be
non-empty strings, `amount` must be a positive integer, and `type` must be
`salary` or `personal` (`personal` is used for food expenses). Creating,
updating, and deleting a payment only changes its `staff_payments` row; it does
not create or modify Cashflow entries. Run `script/staffPayments.sql` in
Supabase to create the table.

Invalid input or IDs return `400`; missing payment IDs return `404`; database
failures return `502`; unexpected server errors return `500`.

### Cashflow

Cashflow objects use `date`, `category`, `description`, `amount`, `type`
(`revenue` or `expense`) and `paymentMethod` (`cash` or `online`). `id` is
returned for saved entries.

| Method and path                  | Request                                                                            | Response                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET /api/admin/cashflow`        | No body.                                                                           | `{"cashflow":[entry, ...]}`, newest date first.                                          |
| `POST /api/admin/cashflow`       | JSON Cashflow fields. Returns the inserted entry.                                  | `201 {"entry":entry}`                                                                    |
| `PUT /api/admin/cashflow/:id`    | Entry ID in the path; JSON `pin` plus fields to update. `pin` is the admin-key ID. | `{"entry":entry}`; the response includes `updated_by` when the PIN matches an admin key. |
| `DELETE /api/admin/cashflow/:id` | Entry ID in the path; JSON `{"pin":123}`.                                          | `{"message":"Cashflow entry deleted successfully"}`                                      |

Cashflow create request example:

```json
{
  "date": "2026-11-19",
  "category": "Staff",
  "description": "Salary payment",
  "amount": 25000,
  "type": "expense",
  "paymentMethod": "cash"
}
```

Cashflow `PUT` and `DELETE` require a valid admin PIN and return `401` if it is
invalid. Other database errors are returned with an `error` field.

### Menu

Menu items have `category`, `name`, `description`, `full_price`, and optional
`half_price` (defaults to `null`).

| Method and path                        | Request                                     | Response                                                                                                |
| -------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /api/admin/menu`                  | No body.                                    | Array of categories: `[{"category":"…","items":[item, ...]}]`. Items and categories are sorted by name. |
| `POST /api/admin/menu/items`           | JSON menu item fields.                      | `{"success":true,"item":item}`                                                                          |
| `PUT /api/admin/menu/items/:itemId`    | Item ID in the path; JSON menu item fields. | `{"success":true,"item":item}`                                                                          |
| `DELETE /api/admin/menu/items/:itemId` | Item ID in the path; no body.               | `{"success":true,"message":"Menu item deleted successfully"}`                                           |

Create and update require non-empty `category`, `name`, `description`, and
`full_price`. Invalid IDs or missing fields return `400`; an item that cannot
be found returns `404`.

### Legacy salary records

These endpoints are separate from Staff Payments. The current UI uses
`/api/admin/staff-payments`.

| Method and path                  | Request                                                                                            | Response                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `GET /api/admin/salaries`        | No body.                                                                                           | `{"salaries":[salary, ...]}`. Reads the `Salary` table if it has rows; otherwise returns sample records. |
| `POST /api/admin/salaries`       | JSON salary fields such as `employeeId`, `employeeName`, `baseSalary`, `paymentDate`, and `month`. | `{"salary":salary}`                                                                                      |
| `PUT /api/admin/salaries/:id`    | Salary ID in the path; JSON salary fields.                                                         | `{"salary":salary}` or `404 {"error":"Salary record not found"}`                                         |
| `DELETE /api/admin/salaries/:id` | Salary ID in the path; no body.                                                                    | `{"message":"Salary record deleted successfully"}` or `404 {"error":"Salary record not found"}`          |

Create, update, and delete currently modify in-memory sample records only; they
do not persist to Supabase.

### API access notes

The current server does not apply login authentication middleware to these
routes. The Cashflow update and delete endpoints independently check an admin
PIN. Do not treat the other admin endpoints as access-protected.

## 🛠️ Technologies Used

- **Frontend**: React 18, TypeScript, Webpack
- **Backend**: Express.js, TypeScript, Node.js
- **Database**: Postgres with Supabase
- **Security**: Helmet, CORS, bcryptjs, express-rate-limit
- **Development**: Nodemon, Concurrently, Webpack Dev Server

## 📝 Environment Variables

| Variable         | Description               | Default               |
| ---------------- | ------------------------- | --------------------- |
| `NODE_ENV`       | Environment mode          | development           |
| `PORT`           | Server port               | 8000                  |
| `MONGODB_URI`    | MongoDB connection string | -                     |
| `JWT_SECRET`     | JWT signing secret        | -                     |
| `JWT_EXPIRES_IN` | JWT expiration time       | 7d                    |
| `CLIENT_URL`     | Frontend URL for CORS     | http://localhost:8000 |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and type checks
5. Submit a pull request
