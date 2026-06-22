# ==========================================
# STAGE 1: Build the NestJS Application
# ==========================================
FROM node:20-alpine AS builder

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy application manifests
COPY package*.json ./

# Install all dependencies (including devDependencies) to allow building the TS project
RUN npm ci

# Copy the application source code
COPY . .

# Compile the NestJS application to JavaScript (dist/ folder)
RUN npm run build

# ==========================================
# STAGE 2: Build the Production Runner
# ==========================================
FROM node:20-alpine AS runner

# Set environment to production
ENV NODE_ENV=production

# Set the working directory
WORKDIR /usr/src/app

# Copy application manifests
COPY package*.json ./

# Install only production dependencies (to keep the image lightweight)
RUN npm ci --omit=dev

# Copy the compiled production code from the builder stage
COPY --from=builder /usr/src/app/dist ./dist

# Expose the API server port
EXPOSE 3000

# Start the NestJS production server
CMD ["node", "dist/main.js"]
