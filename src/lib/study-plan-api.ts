import type {
  StrapiResponse,
  StrapiSingleResponse,
  Student,
  Tutor,
  StudyPlan,
  StudyPlanItem,
} from "@/types/study-plan";

const API_BASE = process.env.NEXT_PUBLIC_STRAPI_URL || "";

async function fetchAPI<T>(path: string): Promise<T> {
  const url = `${API_BASE}/api${path}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText} for ${url}`);
  }
  return res.json();
}

// Students
export async function getStudents(): Promise<StrapiResponse<Student>> {
  return fetchAPI("/students?populate=*");
}

export async function getStudent(id: number): Promise<StrapiSingleResponse<Student>> {
  return fetchAPI(`/students/${id}?populate=*`);
}

// Tutors
export async function getTutors(): Promise<StrapiResponse<Tutor>> {
  return fetchAPI("/tutors?populate=*");
}

export async function getTutor(id: number): Promise<StrapiSingleResponse<Tutor>> {
  return fetchAPI(`/tutors/${id}?populate=*`);
}

// Study Plans
export async function getStudyPlans(): Promise<StrapiResponse<StudyPlan>> {
  return fetchAPI("/study-plans?populate=*");
}

export async function getStudyPlan(id: number): Promise<StrapiSingleResponse<StudyPlan>> {
  return fetchAPI(`/study-plans/${id}?populate=*`);
}

// Study Plan Items
export async function getStudyPlanItems(): Promise<StrapiResponse<StudyPlanItem>> {
  return fetchAPI("/study-plan-items?populate=*");
}

// Dashboard stats
export async function getDashboardStats() {
  const [students, tutors, plans] = await Promise.all([
    getStudents(),
    getTutors(),
    getStudyPlans(),
  ]);

  const activePlans = plans.data.filter(
    (p) => p.status === "active"
  ).length;
  const completedPlans = plans.data.filter(
    (p) => p.status === "completed"
  ).length;

  return {
    totalStudents: students.meta.pagination.total,
    totalTutors: tutors.meta.pagination.total,
    totalPlans: plans.meta.pagination.total,
    activePlans,
    completedPlans,
    recentPlans: plans.data.slice(0, 5),
  };
}

// Notifications
export async function getNotifications(): Promise<StrapiResponse<Notification>> {
  return fetchAPI("/notifications?populate=*&sort=createdAt:desc");
}

export async function getNotification(id: number): Promise<StrapiSingleResponse<Notification>> {
  return fetchAPI(`/notifications/${id}?populate=*`);
}

export async function markNotificationAsRead(id: number): Promise<StrapiSingleResponse<Notification>> {
  const url = `${API_BASE}/api/notifications/${id}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { read: true } }),
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}
