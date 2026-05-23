# StayFlow - Hotel Management System

A full-stack hotel management system with real-time room monitoring, booking management, guest tracking, and admin dashboard.

## Tech Stack

- **Backend:** Node.js, Express.js, MongoDB (Mongoose)
- **Frontend:** HTML5, CSS3, JavaScript, Socket.IO
- **Security:** JWT, bcrypt, Helmet, express-rate-limit, express-mongo-sanitize, HPP
- **Real-time:** Socket.IO for live room status updates and service orders
- **Sessions:** express-session with MongoDB store (connect-mongo)

## Features

- **Admin Dashboard** - Full hotel analytics, revenue charts, room management, user management, audit logs
- **Reception Dashboard** - Real-time room grid with status indicators (Available/Occupied/Cleaning/Offline), live service order tracking
- **Room Management** - Add/edit/delete rooms, toggle status, online/offline control, auto-cleaning timer
- **Booking System** - Create bookings, check-in/check-out, cancellation, payment tracking
- **Guest Management** - Guest records, stay history, VIP tracking
- **Service Orders** - Room service requests with real-time delivery tracking
- **Transaction Tracking** - All financial records with filtering and export
- **Security** - JWT authentication, session management, rate limiting, input sanitization, audit logging

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Installation

```bash
# Clone the repository
git clone https://github.com/Niyomugabo-charles/stayflow.git
cd stayflow

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your MongoDB URI and other settings

# Seed the database with sample data
npm run seed

# Start the server
npm run dev
```

### Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@stayflow.com | Admin123! |
| Receptionist | reception@stayflow.com | Reception123! |
| Manager | manager@stayflow.com | Manager123! |

## Project Structure

```
stayflow/
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Route handlers
│   ├── middleware/       # Auth, validation, error handling
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── seeds/           # Database seeding
│   └── server.js        # Main server entry point
├── frontend/
│   ├── admin-dashboard.html  # Admin panel with room grid
│   ├── reception.html        # Reception command center
│   ├── js/                   # Frontend JavaScript (API, Auth, Utils)
│   └── ...                   # Other frontend pages
├── .env.example
├── package.json
└── README.md
```

## API Endpoints

### Auth
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh-token` - Refresh JWT token

### Rooms
- `GET /api/rooms` - Get all rooms
- `GET /api/rooms/available` - Get available rooms
- `GET /api/rooms/stats` - Room statistics
- `POST /api/rooms` - Create room
- `PUT /api/rooms/:id` - Update room
- `DELETE /api/rooms/:id` - Delete room

### Bookings
- `GET /api/bookings` - Get all bookings
- `POST /api/bookings` - Create booking
- `PUT /api/bookings/:id/check-in` - Check in
- `PUT /api/bookings/:id/check-out` - Check out
- `PUT /api/bookings/:id/cancel` - Cancel booking

### Guests
- `GET /api/guests` - Get all guests
- `GET /api/guests/search?q=` - Search guests
- `POST /api/guests` - Create guest
- `PUT /api/guests/:id` - Update guest

### Orders
- `GET /api/orders` - Get all orders
- `GET /api/orders/active` - Get active orders
- `POST /api/orders` - Create order
- `POST /api/orders/delivered` - Mark delivered

### Admin
- `GET /api/admin/dashboard` - Dashboard stats
- `GET /api/admin/users` - All users
- `POST /api/admin/add-room` - Add room
- `POST /api/admin/toggle-status` - Toggle room status
- `GET /api/admin/transactions` - All transactions
- `GET /api/admin/logs` - Audit logs
