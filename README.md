# Home Driver 🚗🏠

A modern, self-hosted home server management and file storage application.

## 🌟 Features

- **File Management**: Securely store and manage your personal files.
- **Admin Dashboard**: Comprehensive control over users and system settings.
- **Dockerized**: Easy deployment using Docker and Docker Compose.
- **Modern Stack**: Built with Next.js, Express, and Prisma.

## 🏗️ Architecture

- **Frontend**: Next.js (App Router), Tailwind CSS
- **Backend**: Node.js, Express, Prisma (PostgreSQL)
- **Infrastructure**: Docker, Nginx (Reverse Proxy)

## 🚀 Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js (for local development)

### Deployment

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd home-driver
   ```

2. Start the services:
   ```bash
   docker-compose up -d --build
   ```

3. Access the application:
   - Frontend: `http://localhost`
   - Backend API: `http://localhost/api` (via Nginx)

## 🛠️ Development

### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 📄 License

MIT
