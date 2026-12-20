# Smart Task Manager

A full-stack task management web application built with a **Spring Boot** backend, **React (Vite)** frontend, and **MySQL** database.

## Features

- **Authentication & Role-Based Security:** Secured with Spring Security (`SecurityConfig`, `CustomUserDetailsService`) and BCrypt password hashing, including `ADMIN` role support.
- **Task Management:** Create, view, update, and manage tasks through a layered Spring Boot backend (`TaskController`, `TaskService`, `Task`).
- **Subtasks:** Organize larger tasks into subtasks (`Subtask`, `SubtaskRepository`).
- **Activity Logging:** Track task updates and actions (`ActivityLog`, `ActivityLogRepository`).
- **Admin Module:** Dedicated controller and service layer for administrative operations (`AdminController`, `AdminService`).
- **React + Vite Frontend:** Decoupled client interface connecting to the backend via `smart-task-frontend/src/api.js`.

## Tech Stack

- **Backend:** Java, Spring Boot, Spring Security, Spring Data JPA (Hibernate), Maven Wrapper (`mvnw` / `mvnw.cmd`)
- **Frontend:** React, Vite, Oxlint
- **Database:** MySQL

## Project Structure

```text
smart-task-manager/
├── .gitignore
├── smart-task-frontend/         # React + Vite frontend
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── api.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── task-manager/                # Spring Boot backend
    ├── mvnw
    ├── mvnw.cmd
    ├── pom.xml
    └── src/
        ├── main/
        │   ├── java/com/smarttask/task_manager/
        │   │   ├── config/
        │   │   ├── controller/
        │   │   ├── dto/
        │   │   ├── entity/
        │   │   ├── repository/
        │   │   ├── security/
        │   │   ├── service/
        │   │   └── TaskManagerApplication.java
        │   └── resources/
        │       └── application.properties.example
        └── test/
```

## Prerequisites

- **Java JDK** (version matching `task-manager/pom.xml`)
- **Node.js & npm**
- **MySQL Server** (running locally on port `3306` by default)

*(Maven Wrapper is included in `task-manager/`, so a separate global Maven installation is not required.)*

## Local Setup

### 1. Clone the repository

```bash
git clone [https://github.com/Divya-hub-af/smart-task-manager.git](https://github.com/Divya-hub-af/smart-task-manager.git)
cd smart-task-manager
```

### 2. Configure MySQL

Create the database:

```sql
CREATE DATABASE smart_task_db;
```

> **Note:** `application.properties.example` uses `spring.jpa.hibernate.ddl-auto=validate`, so the database tables must exist before starting the backend (matching the JPA entities under `entity/`).

### 3. Configure and run the backend

Copy the example configuration file and add your local MySQL password:

**Windows (CMD):**
```cmd
cd task-manager
copy src\main\resources\application.properties.example src\main\resources\application.properties
```

**macOS / Linux:**
```bash
cd task-manager
cp src/main/resources/application.properties.example src/main/resources/application.properties
```

Open `src/main/resources/application.properties` and replace `YOUR_MYSQL_PASSWORD` with your actual MySQL password (update `spring.datasource.username` if needed).

Start the Spring Boot server (runs on `http://localhost:8080`):

**Windows (CMD):**
```cmd
mvnw.cmd spring-boot:run
```

**macOS / Linux:**
```bash
./mvnw spring-boot:run
```

### 4. Run the frontend

Open a new terminal from the repository root:

```bash
cd smart-task-frontend
npm install
npm run dev
```

## Security & Ignored Files

Sensitive and generated files are excluded from version control via `.gitignore`:

- `task-manager/src/main/resources/application.properties` (real database credentials)
- `task-manager/target/`
- `smart-task-frontend/node_modules/`
- `smart-task-frontend/dist/`
- `cookies.txt`, `*.log`, and `.env`

Use `task-manager/src/main/resources/application.properties.example` as the template for local setup.

## Author

- **GitHub:** [Divya-hub-af](https://github.com/Divya-hub-af)