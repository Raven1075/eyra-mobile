declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "https://eyra-api.onrender.com";

type ApiErrorBody = {
  error?: string;
  message?: string;
};

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...options.headers
      }
    });
  } catch {
    throw new Error("Could not reach EYRA. Check your internet connection and try again.");
  }

  const body = await response.json().catch(() => ({})) as ApiErrorBody & T;
  if (!response.ok) {
    throw new Error(body.error || body.message || `Request failed (${response.status}).`);
  }
  return body as T;
}

export type AuthUser = {
  id: string;
  email: string;
  displayName: string;
};

export type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  user: AuthUser;
};

export const authApi = {
  register: (displayName: string, email: string, password: string) =>
    request<{ message: string; user: AuthUser & { emailVerified: boolean } }>(
      "/api/v1/auth/register",
      { method: "POST", body: JSON.stringify({ displayName, email, password }) }
    ),

  login: (email: string, password: string) =>
    request<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    }),

  resendVerification: (email: string) =>
    request<{ message: string }>("/api/v1/auth/resend-verification", {
      method: "POST",
      body: JSON.stringify({ email })
    }),

  verifyEmail: (token: string) =>
    request<{ message: string }>("/api/v1/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ token })
    }),

  forgotPassword: (email: string) =>
    request<{ message: string }>("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email })
    }),

  resetPassword: (token: string, password: string) =>
    request<{ message: string }>("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password })
    }),

  refresh: (refreshToken: string) =>
    request<Omit<AuthResponse, "user">>("/api/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken })
    }),

  logout: (refreshToken: string) =>
    request<{ message: string }>("/api/v1/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken })
    })
};

export type PersonalTask = {
  _id: string;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "completed" | "cancelled";
  priority: "low" | "normal" | "high" | "urgent";
  dueAt?: string | null;
  projectId?: string | null;
};

type WorkspaceList = {
  workspaces: Array<{ id: string; name: string; type: string }>;
};

async function authenticatedRequest<T>(
  path: string,
  accessToken: string,
  workspaceId?: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
    ...(workspaceId ? { "x-workspace-id": workspaceId } : {}),
    ...(options.headers as Record<string, string> | undefined)
  };
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not reach EYRA. Check your internet connection and try again.");
  }
  const body = await response.json().catch(() => ({})) as ApiErrorBody & T;
  if (!response.ok) throw new Error(body.error || body.message || `Request failed (${response.status}).`);
  return body as T;
}

export type PersonalEvent = {
  _id: string;
  title: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  allDay?: boolean;
  location?: string;
};

export type PersonalReminder = {
  _id: string;
  title: string;
  body?: string;
  remindAt: string;
  status: "scheduled" | "completed" | "dismissed";
};

export type PersonalRoutineAnalytics = { routineId: string; title: string; frequency: "daily" | "weekly" | "monthly"; isActive: boolean; scheduled30: number; completed30: number; completionRate30: number; currentStreak: number; bestStreak90: number };

export type PersonalRoutineHistoryEntry = { _id: string; title: string; status: "todo" | "in_progress" | "completed" | "cancelled"; dueAt?: string; completedAt?: string; routineOccurrenceKey: string };

export type PersonalRoutine = {
  _id: string;
  title: string;
  description?: string;
  frequency: "daily" | "weekly" | "monthly";
  daysOfWeek?: number[];
  dayOfMonth?: number;
  timeOfDay?: string;
  timezone?: string;
  startsAt: string;
  endsAt?: string;
  isActive: boolean;
  lastCompletedAt?: string;
};

export type PersonalNote = {
  _id: string;
  title: string;
  content?: string;
  tags?: string[];
  pinnedAt?: string | null;
  archivedAt?: string | null;
  updatedAt?: string;
};

export type PersonalProject = {
  _id: string;
  title: string;
  description?: string;
  status: "active" | "on_hold" | "completed" | "archived";
  color?: string;
  startAt?: string;
  dueAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

export const personalApi = {
  getPersonalWorkspace: async (accessToken: string) => {
    const result = await authenticatedRequest<WorkspaceList>("/api/v1/workspaces", accessToken);
    const workspace = result.workspaces.find(item => item.type === "personal");
    if (!workspace) throw new Error("Your Personal workspace could not be found.");
    return workspace;
  },
  listProjects: (accessToken: string, workspaceId: string, status?: PersonalProject["status"]) =>
    authenticatedRequest<{ projects: PersonalProject[] }>(`/api/v1/personal/projects${status ? `?status=${status}` : ""}`, accessToken, workspaceId),
  createProject: (accessToken: string, workspaceId: string, project: { title: string; description?: string; startAt?: string; dueAt?: string }) =>
    authenticatedRequest<{ project: PersonalProject }>("/api/v1/personal/projects", accessToken, workspaceId, { method: "POST", body: JSON.stringify(project) }),
  updateProject: (accessToken: string, workspaceId: string, projectId: string, update: Partial<Pick<PersonalProject, "title" | "description" | "status" | "startAt" | "dueAt">>) =>
    authenticatedRequest<{ project: PersonalProject }>(`/api/v1/personal/projects/${projectId}`, accessToken, workspaceId, { method: "PATCH", body: JSON.stringify(update) }),
  archiveProject: (accessToken: string, workspaceId: string, projectId: string) =>
    authenticatedRequest<{ project: PersonalProject; message: string }>(`/api/v1/personal/projects/${projectId}`, accessToken, workspaceId, { method: "DELETE" }),
  listTasks: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ tasks: PersonalTask[] }>("/api/v1/personal/tasks?limit=100", accessToken, workspaceId),
  createTask: (accessToken: string, workspaceId: string, task: { title: string; description?: string; priority?: PersonalTask["priority"]; dueAt?: string | null; projectId?: string | null }) =>
    authenticatedRequest<{ task: PersonalTask }>("/api/v1/personal/tasks", accessToken, workspaceId, {
      method: "POST",
      body: JSON.stringify({ priority: "normal", ...task, projectId: task.projectId || null })
    }),
  updateTask: (accessToken: string, workspaceId: string, taskId: string, update: Partial<Pick<PersonalTask, "title" | "description" | "priority" | "dueAt" | "status" | "projectId">>) =>
    authenticatedRequest<{ task: PersonalTask }>(`/api/v1/personal/tasks/${taskId}`, accessToken, workspaceId, {
      method: "PATCH",
      body: JSON.stringify(update)
    }),
  deleteTask: (accessToken: string, workspaceId: string, taskId: string) =>
    authenticatedRequest<{ message: string }>(`/api/v1/personal/tasks/${taskId}`, accessToken, workspaceId, { method: "DELETE" }),
  listEvents: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ events: PersonalEvent[] }>("/api/v1/personal/events", accessToken, workspaceId),
  createEvent: (accessToken: string, workspaceId: string, event: { title: string; startsAt: string; endsAt: string; description?: string }) =>
    authenticatedRequest<{ event: PersonalEvent }>("/api/v1/personal/events", accessToken, workspaceId, { method: "POST", body: JSON.stringify(event) }),
  deleteEvent: (accessToken: string, workspaceId: string, eventId: string) =>
    authenticatedRequest<{ message: string }>(`/api/v1/personal/events/${eventId}`, accessToken, workspaceId, { method: "DELETE" }),
  listReminders: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ reminders: PersonalReminder[] }>("/api/v1/personal/reminders", accessToken, workspaceId),
  createReminder: (accessToken: string, workspaceId: string, reminder: { title: string; body?: string; remindAt: string }) =>
    authenticatedRequest<{ reminder: PersonalReminder }>("/api/v1/personal/reminders", accessToken, workspaceId, { method: "POST", body: JSON.stringify(reminder) }),
  updateReminder: (accessToken: string, workspaceId: string, reminderId: string, status: PersonalReminder["status"]) =>
    authenticatedRequest<{ reminder: PersonalReminder }>(`/api/v1/personal/reminders/${reminderId}`, accessToken, workspaceId, { method: "PATCH", body: JSON.stringify({ status }) }),
  listRoutines: (accessToken: string, workspaceId: string, active?: boolean) =>
    authenticatedRequest<{ routines: PersonalRoutine[] }>(`/api/v1/personal/routines${active === undefined ? "" : `?active=${active}`}`, accessToken, workspaceId),
  createRoutine: (accessToken: string, workspaceId: string, routine: { title: string; description?: string; frequency: PersonalRoutine["frequency"]; daysOfWeek?: number[]; dayOfMonth?: number; timeOfDay?: string; timezone?: string; startsAt: string; endsAt?: string; isActive?: boolean }) =>
    authenticatedRequest<{ routine: PersonalRoutine }>("/api/v1/personal/routines", accessToken, workspaceId, { method: "POST", body: JSON.stringify(routine) }),
  updateRoutine: (accessToken: string, workspaceId: string, routineId: string, update: Partial<Pick<PersonalRoutine, "title" | "description" | "frequency" | "daysOfWeek" | "dayOfMonth" | "timeOfDay" | "timezone" | "startsAt" | "endsAt" | "isActive">>) =>
    authenticatedRequest<{ routine: PersonalRoutine }>(`/api/v1/personal/routines/${routineId}`, accessToken, workspaceId, { method: "PATCH", body: JSON.stringify(update) }),
  completeRoutine: (accessToken: string, workspaceId: string, routineId: string) =>
    authenticatedRequest<{ routine: PersonalRoutine; task: PersonalRoutineHistoryEntry; message: string }>(`/api/v1/personal/routines/${routineId}/complete`, accessToken, workspaceId, { method: "POST", body: JSON.stringify({}) }),
  getRoutineHistory: (accessToken: string, workspaceId: string, routineId: string) =>
    authenticatedRequest<{ entries: PersonalRoutineHistoryEntry[]; summary: { total: number; completed: number; pending: number } }>(`/api/v1/personal/routines/${routineId}/history`, accessToken, workspaceId),
  getRoutineAnalytics: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ analytics: PersonalRoutineAnalytics[]; periodDays: number; streakWindowDays: number }>("/api/v1/personal/routines/analytics/summary", accessToken, workspaceId),
  listNotes: (accessToken: string, workspaceId: string, archived = false) =>
    authenticatedRequest<{ notes: PersonalNote[] }>(`/api/v1/personal/notes${archived ? "?archived=true" : ""}`, accessToken, workspaceId),
  createNote: (accessToken: string, workspaceId: string, note: { title: string; content: string; tags?: string[] }) =>
    authenticatedRequest<{ note: PersonalNote }>("/api/v1/personal/notes", accessToken, workspaceId, { method: "POST", body: JSON.stringify(note) }),
  updateNote: (accessToken: string, workspaceId: string, noteId: string, update: Partial<Pick<PersonalNote, "title" | "content" | "tags">> & { pinned?: boolean; archived?: boolean }) =>
    authenticatedRequest<{ note: PersonalNote }>(`/api/v1/personal/notes/${noteId}`, accessToken, workspaceId, { method: "PATCH", body: JSON.stringify(update) }),
  deleteNote: (accessToken: string, workspaceId: string, noteId: string) =>
    authenticatedRequest<{ message: string }>(`/api/v1/personal/notes/${noteId}`, accessToken, workspaceId, { method: "DELETE" })
};

export type EyraWorkspace = { id: string; name: string; type: "personal" | "business"; role?: string; settings?: { currency?: string; timezone?: string } };

export const workspaceApi = {
  list: (accessToken: string) =>
    authenticatedRequest<{ workspaces: EyraWorkspace[] }>("/api/v1/workspaces", accessToken),
  create: (accessToken: string, name: string, currency = "KES", timezone = "Africa/Nairobi") =>
    authenticatedRequest<{ workspace: EyraWorkspace }>("/api/v1/workspaces", accessToken, undefined, {
      method: "POST", body: JSON.stringify({ name, currency, timezone })
    })
};

export type EyraOrder = {
  _id: string;
  orderNumber: string;
  customer: { name: string; phone: string; email?: string };
  total: number;
  currency: string;
  paymentStatus: "unpaid" | "pending" | "paid" | "failed" | "refunded";
  status: "new" | "processing" | "ready" | "dispatched" | "delivered" | "on_hold" | "cancelled";
  createdAt: string;
};

export const ordersApi = {
  list: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ orders: EyraOrder[]; total: number }>(
      "/api/v1/orders?limit=50", accessToken, workspaceId
    )
};

export type MmluxeStoreProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  brand?: string;
  image?: string;
  slug?: string;
  available: boolean;
};

export type MmluxeStoreCatalogue = {
  store: "M&M Luxe House";
  connected: boolean;
  syncedAt: string;
  categories: string[];
  products: MmluxeStoreProduct[];
};


export type MmluxeStoreOrder = {
  id: string;
  orderNumber: string;
  customer: { name: string; phone: string; email?: string };
  items: Array<{ productId?: string; name: string; category?: string; color?: string; variant?: string; unitPrice: number; quantity: number; lineTotal: number }>;
  subtotal: number;
  delivery: { method?: string; locationName?: string; fee: number; trackingReference?: string; trackingUrl?: string };
  total: number;
  currency: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
};

export type MmluxeStoreOrders = {
  store: "M&M Luxe House";
  connected: boolean;
  syncedAt: string;
  orders: MmluxeStoreOrder[];
  pagination?: { page: number; limit: number; total: number; pages: number } | null;
};


export type MmluxeManagementProduct = {
  id: string; legacyId: number; sku: string; name: string; slug: string; category: string;
  categoryId: string; brand: string; brandId: string; price: number; salePrice: number | null;
  available: boolean; image: string; images: string[]; colors: string[];
  variants: Array<{ id: string; name: string; price: number | null; salePrice: number | null }>;
  variationsEnabled: boolean; stockQuantity: number | null; updatedAt: string;
};
export type MmluxeManagementCatalogue = {
  store: "M&M Luxe House"; connected: boolean; syncedAt: string;
  products: MmluxeManagementProduct[];
  categories: Array<{ id: string; name: string; slug: string; active: boolean; parentId: string | null }>;
  brands: Array<{ id: string; name: string; slug: string; category: string; active: boolean; featured: boolean }>;
  pagination: { page: number; limit: number; total: number; pages: number };
};

export type MmluxeStoreOverview = {
  store: "M&M Luxe House";
  connected: boolean;
  syncedAt: string;
  generatedAt: string;
  totals: { orders: number; activeOrders: number; sales: number; paidSales: number; unpaidOrders: number };
  today: { orders: number; sales: number };
  byStatus: Record<string, number>;
};

export const storeIntegrationApi = {
  updateManagementProduct: (accessToken: string, workspaceId: string, id: string, fields: Record<string, unknown>) =>
    authenticatedRequest<{ product: { id: string; name: string; price: number; salePrice: number | null; available: boolean; stockQuantity: number | null } }>(
      `/api/v1/integrations/mmluxe/management/products/${encodeURIComponent(id)}`, accessToken, workspaceId,
      { method: "PATCH", body: JSON.stringify(fields) }
    ),
  createManagementCategory: (accessToken: string, workspaceId: string, name: string) =>
    authenticatedRequest<{ category: { id: string; name: string; slug: string; active: boolean } }>(
      "/api/v1/integrations/mmluxe/management/categories", accessToken, workspaceId,
      { method: "POST", body: JSON.stringify({ name }) }
    ),
  updateManagementCategory: (accessToken: string, workspaceId: string, id: string, fields: Record<string, unknown>) =>
    authenticatedRequest<{ category: { id: string; name: string; slug: string; active: boolean } }>(
      `/api/v1/integrations/mmluxe/management/categories/${encodeURIComponent(id)}`, accessToken, workspaceId,
      { method: "PATCH", body: JSON.stringify(fields) }
    ),
  createManagementBrand: (accessToken: string, workspaceId: string, name: string, category = "Watches") =>
    authenticatedRequest<{ brand: { id: string; name: string; slug: string; category: string; active: boolean } }>(
      "/api/v1/integrations/mmluxe/management/brands", accessToken, workspaceId,
      { method: "POST", body: JSON.stringify({ name, category }) }
    ),
  updateManagementBrand: (accessToken: string, workspaceId: string, id: string, fields: Record<string, unknown>) =>
    authenticatedRequest<{ brand: { id: string; name: string; slug: string; category: string; active: boolean } }>(
      `/api/v1/integrations/mmluxe/management/brands/${encodeURIComponent(id)}`, accessToken, workspaceId,
      { method: "PATCH", body: JSON.stringify(fields) }
    ),
  managementCatalogue: (accessToken: string, workspaceId: string, search = "", page = 1, limit = 50) =>
    authenticatedRequest<MmluxeManagementCatalogue>(
      `/api/v1/integrations/mmluxe/management/catalogue?page=${page}&limit=${limit}${search ? `&search=${encodeURIComponent(search)}` : ""}`, accessToken, workspaceId
    ),
  catalogue: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<MmluxeStoreCatalogue>(
      "/api/v1/integrations/mmluxe/catalogue", accessToken, workspaceId
    ),
  orders: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<MmluxeStoreOrders>(
      "/api/v1/integrations/mmluxe/orders", accessToken, workspaceId
    ),
  overview: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<MmluxeStoreOverview>(
      "/api/v1/integrations/mmluxe/overview", accessToken, workspaceId
    ),
  updateOrderStatus: (accessToken: string, workspaceId: string, orderId: string, status: string, expectedStatus: string) =>
    authenticatedRequest<{ order: { id: string; orderNumber: string; status: string; paymentStatus: string; updatedAt: string } }>(
      `/api/v1/integrations/mmluxe/orders/${encodeURIComponent(orderId)}/status`, accessToken, workspaceId,
      { method: "PATCH", body: JSON.stringify({ status, expectedStatus }) }
    )
};

export type EyraNotification = {
  _id: string;
  category: "orders" | "payments" | "inventory" | "delivery" | "workspace" | "personal";
  type: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  readAt?: string | null;
  createdAt: string;
};

export const notificationsApi = {
  list: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ notifications: EyraNotification[]; unread: number }>(
      "/api/v1/notifications?limit=30", accessToken, workspaceId
    ),
  markRead: (accessToken: string, workspaceId: string, notificationId: string) =>
    authenticatedRequest<{ notification: EyraNotification }>(
      `/api/v1/notifications/${notificationId}/read`, accessToken, workspaceId, { method: "PATCH" }
    ),
  markAllRead: (accessToken: string, workspaceId: string) =>
    authenticatedRequest<{ updated: number }>(
      "/api/v1/notifications/read-all", accessToken, workspaceId, { method: "POST", body: JSON.stringify({}) }
    )
};
