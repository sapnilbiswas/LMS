FROM node:20-alpine

# Add necessary build tools and openssl for Prisma
RUN apk add --no-cache python3 make g++ openssl openjdk17

WORKDIR /app

# Copy root package files
COPY package*.json ./

# Copy workspace package files
COPY apps/student/package.json apps/student/
COPY apps/admin/package.json apps/admin/
COPY apps/superadmin/package.json apps/superadmin/
COPY server/package.json server/
COPY packages/shared/package.json packages/shared/

# Install dependencies for Linux environment
RUN npm install

# Copy the rest of the application code
COPY . .

# Generate Prisma client
RUN cd server && npx prisma generate

# Build student frontend so the backend can serve it statically
RUN cd apps/student && npx vite build

# Build admin frontend so the backend can serve it statically
RUN cd apps/admin && npx vite build

# Expose backend ports
EXPOSE 4000 3666 3333

# Start only the backend servers (frontend is served statically from dist/)
CMD ["npx", "concurrently", "npm:dev:student --prefix server", "npm:dev:admin --prefix server", "npm:dev:super --prefix server"]
