# 🎓 Computer Science Student Portal

A modern web platform designed for computer science students.  
The application centralizes academic collaboration, course materials, announcements, and communication between students and teachers.

This project aims to simulate a real university platform that helps students organize their studies, access learning resources, and interact with the academic community.

---

## Local development

Use Bun with the committed `bun.lock`. With Convex configured in `.env.local`, start the frontend with the following commands.

```sh
bun install --frozen-lockfile
bun run dev:frontend
```

Run `bun run dev` to start both the frontend and Convex. Use `bun run lint`, `bun run tsc --noEmit` and `bun run build` to check the project.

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
- Next.js
- TypeScript
- TailwindCSS
- shadcn/ui
- TanStack Form and Zod
- dnd-kit

### Backend
- Convex

### Authentication
- Better Auth

### File Storage
- Amazon Web Services (AWS S3)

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
