// Strapi v5 response types (flat, no attributes wrapper)

export interface StrapiResponse<T> {
  data: (T & StrapiMeta)[];
  meta: {
    pagination: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

export interface StrapiSingleResponse<T> {
  data: T & StrapiMeta;
  meta: {};
}

export interface StrapiMeta {
  id: number;
  documentId: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
}

// Content Types (Strapi v5 flat format)
export interface Student {
  firstName: string;
  lastName: string;
  grade: string;
  school: string;
  email: string;
  parent?: (Parent & StrapiMeta) | null;
  tutor?: (Tutor & StrapiMeta) | null;
  studyPlans?: (StudyPlan & StrapiMeta)[];
}

export interface Tutor {
  firstName: string;
  lastName: string;
  email: string;
  subjects: string;
  students?: (Student & StrapiMeta)[];
}

export interface Parent {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  lineUserId?: string;
  students?: (Student & StrapiMeta)[];
}

export interface TutorComment {
  id?: number;
  text: string;
  createdAt: string;
  tutor?: (Tutor & StrapiMeta) | null;
}

export interface StudentComment {
  id?: number;
  text: string;
  createdAt: string;
  student?: (Student & StrapiMeta) | null;
}

export interface StudyPlan {
  title: string;
  student?: (Student & StrapiMeta) | null;
  weekStart: string;
  status: "draft" | "active" | "completed";
  items?: (StudyPlanItem & StrapiMeta)[];
  completionConfirmedAt?: string | null;
  tutorComments?: TutorComment[];
  studentComments?: StudentComment[];
  images?: { id: number; image: { id: number; url: string; alternativeText?: string }; caption?: string; uploadedBy?: { id: number }; createdAt?: string }[];
}

export interface StudyPlanItem {
  subject: string;
  task: string;
  estimatedMinutes: number;
  dueDate: string;
  status: "pending" | "in_progress" | "completed" | "skipped";
  studyPlan?: (StudyPlan & StrapiMeta) | null;
  completedAt?: string | null;
  studentNote?: string | null;
}

export interface Assignment {
  title: string;
  description?: string | null;
  subject?: string | null;
  tutor?: (Tutor & StrapiMeta) | null;
  student?: (Student & StrapiMeta) | null;
  status: "assigned" | "submitted" | "reviewed" | "completed";
  dueDate?: string | null;
  maxScore?: number | null;
  submission?: string | null;
  submittedAt?: string | null;
  reviewNotes?: string | null;
  reviewedAt?: string | null;
  completionConfirmedAt?: string | null;
  images?: { id: number; image: { id: number; url: string; alternativeText?: string }; caption?: string; uploadedBy?: { id: number }; createdAt?: string }[];
  comments?: { id: number; text: string; createdAt?: string }[];
}

export interface Submission {
  assignment?: (Assignment & StrapiMeta) | null;
  student?: (Student & StrapiMeta) | null;
  content?: string;
  score?: number;
  feedback?: string;
  status: "submitted" | "graded" | "returned";
  submittedAt: string;
}

export interface Notification {
  title: string;
  body?: string;
  recipient?: (Student & StrapiMeta) | null;
  type: "assignment" | "grade" | "reminder" | "announcement";
  read: boolean;
  sentVia: "app" | "line" | "both";
}

// Lesson types
export interface LessonType {
  name: string;
  description?: string | null;
  maxStudents?: number | null;
  icon?: string | null;
  sortOrder?: number | null;
  isActive?: boolean | null;
}

export interface DeliveryMode {
  name: string;
  description?: string | null;
  requiresLink?: boolean | null;
  requiresLocation?: boolean | null;
  icon?: string | null;
  sortOrder?: number | null;
  isActive?: boolean | null;
}

export interface Lesson {
  tutor?: (Tutor & StrapiMeta) | null;
  students?: (Student & StrapiMeta)[];
  lessonType?: (LessonType & StrapiMeta) | null;
  deliveryMode?: (DeliveryMode & StrapiMeta) | null;
  subject?: string | null;
  date?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string | null;
  rating?: number | null;
  meetLink?: string | null;
  location?: string | null;
}

// Lesson Booking types
export interface LessonBooking {
  tutor?: (Tutor & StrapiMeta) | null;
  student?: (Student & StrapiMeta) | null;
  lessonType?: (LessonType & StrapiMeta) | null;
  deliveryMode?: (DeliveryMode & StrapiMeta) | null;
  date: string;
  startTime: string;
  endTime: string;
  subject?: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  meetLink?: string | null;
  notes?: string | null;
  price?: number | null;
}

// Test types
export interface TestChoice {
  id?: number;
  text: string;
  isCorrect: boolean;
}

export interface TestQuestion {
  id?: number;
  questionText: string;
  questionType: "multiple_choice" | "short_answer" | "essay";
  choices?: TestChoice[];
  correctAnswer?: string | null;
  score?: number | null;
  explanation?: string | null;
}

export interface Test {
  title: string;
  subject: string;
  testType: "online" | "paper";
  description?: string | null;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  timeLimitMinutes?: number | null;
  questions?: TestQuestion[];
  maxScore?: number | null;
  tutor?: (Tutor & StrapiMeta) | null;
  students?: (Student & StrapiMeta)[];
  status: "draft" | "published" | "completed";
}

export interface TestResult {
  test?: (Test & StrapiMeta) | null;
  student?: (Student & StrapiMeta) | null;
  score?: number | null;
  answers?: Record<string, unknown> | null;
  startedAt?: string | null;
  submittedAt?: string | null;
  gradedBy?: (Tutor & StrapiMeta) | null;
  gradedAt?: string | null;
  feedback?: string | null;
  status: "not_started" | "in_progress" | "submitted" | "graded";
}
