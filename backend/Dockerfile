# Use Node.js as the base image
FROM node:18

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json to cache layers
COPY package.json package-lock.json ./

# Install dependencies
RUN npm install --legacy-peer-deps

# Maintain correct file structure when copying
COPY . .

# Expose port
EXPOSE 5000

# Command to start the backend server
CMD ["npm", "run", "server"]
