FROM node:22-alpine

WORKDIR /app

# Install dependencies first so Docker caches them
COPY package*.json ./
RUN npm install

# Copy the rest of your app
COPY . .

EXPOSE 5173

# --host exposes the Vite dev server outside the container
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

#Run following command to create docker image
#docker build -t my-react-app .
#docker run -d --name react-app -p 5173:5173 -v "${PWD}:/app" -v /app/node_modules my-react-app
