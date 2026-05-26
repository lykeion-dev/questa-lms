# Questa LMS — Strapi-powered Learning Management System

A role-based learning management system built with Next.js 15 and Strapi v5. Designed for tutoring schools to manage study plans, assignments, tests, handouts, and student-teacher communication.

## Features

| Feature | Description |
|---------|-------------|
| **Study Plans** | Weekly learning plans with per-day scheduling, image attachments, tutor/student comments |
| **Assignments** | Create assignments with file attachments, due dates, completion tracking |
| **Tests** | 6 question types (multiple choice, multi-select, short answer, essay, reorder, image upload), auto-grading, timer |
| **Handouts** | Upload and distribute files to students |
| **Messages** | Private messaging between tutors and students |
| **Course/Class/Lesson** | Hierarchical course structure with class-based student/tutor assignment |
| **Admin Panel** | User management, role assignment, scope-based access control |
| **Dashboard** | Role-specific overview with stats and recent activity |

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Frontend                         │
│              (Static Export via FTP)                        │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────────────┐  │
│  │ Plans   │ │ Assign- │ │ Tests   │ │ Handouts/Messages│  │
│  │         │ │ ments   │ │         │ │                 │  │
│  └────┬────┘ └────┬────┘ └────┬────┘ └────────┬────────┘  │
│       └───────────┼──────────┘                │            │
│                   ▼                           ▼            │
│            ┌──────────────────────────────────────┐        │
│            │   Strapi CMS (REST API + JWT Auth)   │        │
│            └──────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
                    PostgreSQL DB
```

- **Frontend**: Next.js 15, static export (`output: "export"`), client-side rendering
- **Backend**: Strapi v5 headless CMS with Public REST API
- **Auth**: JWT via Strapi users-permissions plugin
- **Roles**: Student, Tutor, Parent, Admin

## Data Model

```
Course (1) ──→ Class (N) ──→ Lesson (N)
                  │
                  ├── Tutors (many-to-many) → tutor-profile
                  └── Students (many-to-many) → student

StudyPlan (1) ──→ StudyPlanItem (N)
                  ├── date, subject, content
                  └── images, comments

Assignment ──→ Student, images, attachments, comments
Test ──→ Questions (N) ──→ Choices (N)
      ──→ TestResult (N) ──→ Answer (N)
```

## Strapi Content Types

Schema definitions are included in `strapi-schemas/` for reference:

| Content Type | Purpose |
|---|---|
| `course` | Course definition |
| `class` | Class within a course (links tutors + students) |
| `lesson` | Individual lesson session |
| `study-plan` | Weekly learning plan for a student |
| `study-plan-item` | Individual day/subject entry in a plan |
| `assignment` | Assignment with attachments |
| `test` | Test definition with questions |
| `test-result` | Student's test submission and grading |
| `notification` | System notifications |
| `message` | Private messages between users |
| `handout` | Distributable files |
| `student` | Student profile |
| `tutor-profile` | Tutor profile |
| `booking` | Booking/appointment |

## Getting Started

### Prerequisites

- Node.js 18+
- Strapi v5 backend (see `strapi-schemas/` for content type definitions)
- PostgreSQL database

### Installation

```bash
git clone https://github.com/lykeion-dev/questa-lms.git
cd questa-lms
npm install
cp .env.example .env.local
# Edit .env.local with your Strapi URL
npm run dev
```

### Build

```bash
npm run build
# Static output in out/
```

### Strapi Setup

1. Create a Strapi v5 project
2. Import content types from `strapi-schemas/` 
3. Set up permissions for the Authenticated role (find, findOne, create, update, delete for each content type)
4. Create users with `role_type` field: `student`, `tutor`, `parent`, or `admin`

## Role-Based Access

| Feature | Student | Tutor | Parent | Admin |
|---------|---------|-------|--------|-------|
| View own plans | ✅ | ✅ | ✅ (child) | ✅ |
| Create/edit plans | ❌ | ✅ | ❌ | ✅ |
| View assignments | ✅ (own) | ✅ | ✅ (child) | ✅ |
| Create assignments | ❌ | ✅ | ❌ | ✅ |
| Take tests | ✅ | ❌ | ❌ | ✅ |
| Grade tests | ❌ | ✅ | ❌ | ✅ |
| Upload handouts | ❌ | ✅ | ❌ | ✅ |
| Send messages | ✅ | ✅ | ✅ | ✅ |
| Admin panel | ❌ | ❌ | ❌ | ✅ |

## Tech Stack

- [Next.js 15](https://nextjs.org/) — React framework (static export)
- [TypeScript](https://www.typescriptlang.org/) — Type safety
- [Tailwind CSS 4](https://tailwindcss.com/) — Styling
- [Strapi v5](https://strapi.io/) — Headless CMS backend

## License

MIT License
