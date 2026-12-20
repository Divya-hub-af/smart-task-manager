# Stage 1: Build React + Vite frontend
FROM node:22-alpine AS frontend-build
WORKDIR /app/smart-task-frontend
COPY smart-task-frontend/package*.json ./
RUN npm ci
COPY smart-task-frontend/ .
RUN npm run build

# Stage 2: Build Spring Boot backend and embed frontend dist into static resources
FROM eclipse-temurin:21-jdk AS backend-build
WORKDIR /app/task-manager
COPY task-manager/mvnw task-manager/pom.xml ./
COPY task-manager/.mvn ./.mvn
RUN chmod +x mvnw && ./mvnw -B -DskipTests dependency:go-offline
COPY task-manager/src ./src
COPY --from=frontend-build /app/smart-task-frontend/dist ./src/main/resources/static
RUN ./mvnw -B -DskipTests package

# Stage 3: Run JAR
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend-build /app/task-manager/target/*.jar app.jar
EXPOSE 8080
ENV SERVER_PORT=8080
ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]