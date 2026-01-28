#!/bin/sh

# Run migrations
npx prisma migrate deploy

# Run seed
npx prisma db seed

# Start the application
npm run dev
