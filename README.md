# 🎓 Computer Science Student Portal

A modern web platform designed for computer science students.  
The application centralizes academic collaboration, course materials, announcements, and communication between students and teachers.

This project aims to simulate a real university platform that helps students organize their studies, access learning resources, and interact with the academic community.

---

## Local development

Use Bun with the committed lockfile. Portal pages require an active Better Auth session. Configure the two public Convex URLs in Next.js as shown in `.env.example`. On the local Convex deployment, set `SITE_URL` to the exact frontend origin (usually `http://localhost:3000`) and use a separate random `BETTER_AUTH_SECRET` of at least 32 characters.

```sh
bun install --frozen-lockfile
bun run dev
```

Only an operator can provision an account via the internal `users:createUserWithProfile` mutation (also available as `admin:createUser`). Provide `name`, `email`, a unique `password`, and the intended `role`. Accounts start with no course memberships. A course manager must enroll each student explicitly.

For isolated development data, `seed:populate` creates sample courses. The optional internal `seed:attachUserByEmail` helper only enrolls the specified account in courses marked as demo. Existing unmarked courses require explicit enrollment.

Uploads go to the authenticated Convex HTTP endpoint. Downloads use the portal's `/api/files` route and recheck permissions. Before release, review legacy enrollments, file references and any previously issued direct Storage URLs. Changing the application does not revoke old URLs.

Verify the project with:

```sh
bun run lint
bun run typecheck
bun run typecheck:convex
bun run test:once
bun run build
bun run test:routes
```

The production build uses Webpack. The route checks start and stop a local server for that build. Login tests use Better Auth with an in-memory Convex backend.

## 📌 Project Overview

Computer Science Student Portal is a full-stack web application that integrates organizational, educational, and social features for university students.

The platform provides a central hub where students can:

- access course materials
- communicate with other students
- participate in discussions
- track academic events
- receive important announcements

The project demonstrates modern web development practices including role-based access control, real-time data synchronization, and modular application architecture.

---

## 🛠 Tech Stack

### Frontend
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- shadcn/ui & Radix UI
- TanStack Form & Zod
- `@event-calendar/react`

### Backend & File Storage
- Convex (realtime queries/mutations, search indexes, Convex File Storage)

### Authentication
- Better Auth (`@convex-dev/better-auth`)

### Testing & CI
- Vitest + `convex-test` (`@edge-runtime/vm` & `jsdom`)
- GitHub Actions CI (`lint`, `typecheck`, `typecheck:convex`, `test:once`, `build`)

---

## 👥 User Roles

The application supports three types of users.

### 🎓 Student
Students can:

- participate in forum discussions
- view and download course materials
- communicate with other users via messaging
- manage their personal calendar
- view course announcements
- manage their profile and settings

### 👨‍🏫 Teacher
Teachers can:

- create and manage courses
- upload learning materials
- publish course announcements
- manage students enrolled in their courses

### 🏛 Admin
Administrators can:

- manage user accounts
- create student and teacher profiles
- moderate forum posts
- manage courses
- publish faculty-wide announcements

---

## ⚙️ Core Features

### 🔐 Authentication
- secure login system
- role-based access control
- session management

### 💬 Forum
- discussion threads
- comments and replies
- community interaction between students

### 📢 Announcements
- faculty announcements (admin)
- course announcements (teachers)

### 📚 Courses
- course management
- enrolled student list
- materials and resources
- course announcements

### 📁 Materials Repository
- downloadable learning files
- categorized by courses
- uploaded by teachers

### 💬 Messaging System
- private conversations between users
- real-time communication

### 📅 Student Calendar
- personal event management
- academic reminders

### 👤 User Profiles
- profile information
- avatar support
- role-based features

---

## 📱 Application Goals

The goal of this project is to build a realistic academic platform that demonstrates:

- modern full-stack web development
- scalable application architecture
- role-based authorization
- real-time communication
- intuitive and modern UI/UX

This project also serves as a portfolio application demonstrating practical development skills.

---

## 🚀 Future Improvements

Potential future enhancements include:

- notification system
- assignment submission module
- grading system
- advanced search functionality
- mobile optimization
- integration with university systems
