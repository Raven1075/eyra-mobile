import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import { authApi, personalApi, notificationsApi, workspaceApi, ordersApi, storeIntegrationApi, type EyraWorkspace, type EyraOrder, type MmluxeStoreOrder, type MmluxeStoreCatalogue, type MmluxeStoreOverview, type MmluxeManagementCatalogue, type AuthUser, type PersonalTask, type PersonalEvent, type PersonalReminder, type PersonalNote, type PersonalProject, type PersonalRoutine, type PersonalRoutineAnalytics, type EyraNotification } from "./src/api/client";
import { clearSession, readSession, saveSession } from "./src/auth/session";

type Screen = "login" | "register" | "forgot" | "reset" | "verify" | "home";
type HomeTab = "Home" | "Planner" | "Tasks" | "Projects" | "Notes" | "AI" | "Business" | "More" | "Workspace";

const C = {
  bg: "#0C0F12",
  surface: "#171C21",
  surface2: "#222A30",
  line: "#30383F",
  text: "#F3F4F2",
  muted: "#929BA3",
  silver: "#B9C1C8",
  cyan: "#20C5D7",
  danger: "#D66D76",
  success: "#55B895"
};

type FieldProps = { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; secure?: boolean; keyboardType?: "default" | "email-address"; showPassword?: boolean; onTogglePassword?: () => void };

function Field({ label, value, onChangeText, placeholder, secure = false, keyboardType = "default", showPassword = false, onTogglePassword }: FieldProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputShell}>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#68737C" secureTextEntry={secure} keyboardType={keyboardType} autoCapitalize="none" autoCorrect={false} style={styles.input} selectionColor={C.cyan} />
        {onTogglePassword ? <Pressable onPress={onTogglePassword} hitSlop={10}><Text style={styles.inputAction}>{showPassword ? "HIDE" : "SHOW"}</Text></Pressable> : null}
      </View>
    </View>
  );
}

function ActionButton({ title, onPress, secondary = false, busy = false }: { title: string; onPress: () => void; secondary?: boolean; busy?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => [styles.button, secondary && styles.secondaryButton, pressed && { opacity: 0.78 }, busy && { opacity: 0.6 }]}>
      {busy && !secondary ? <ActivityIndicator color={C.bg} /> : <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>}
    </Pressable>
  );
}

function Link({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text style={styles.link}>{title}</Text>
    </Pressable>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [homeTab, setHomeTab] = useState<HomeTab>("Business");
  const [accessToken, setAccessToken] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [workspaces, setWorkspaces] = useState<EyraWorkspace[]>([]);
  const [businessWorkspaceName, setBusinessWorkspaceName] = useState("");
  const [activeBusinessWorkspace, setActiveBusinessWorkspace] = useState<EyraWorkspace | null>(null);
  const [businessSection, setBusinessSection] = useState<"Overview" | "Orders" | "Products" | "Categories" | "Brands">("Overview");
  const [businessOrders, setBusinessOrders] = useState<Array<EyraOrder | (MmluxeStoreOrder & { _id: string })>>([]);
  const [storeCatalogue, setStoreCatalogue] = useState<MmluxeStoreCatalogue | null>(null);
  const [managementCatalogue, setManagementCatalogue] = useState<MmluxeManagementCatalogue | null>(null);
  const [storeCatalogueSearch, setStoreCatalogueSearch] = useState("");
  const [storeCataloguePage, setStoreCataloguePage] = useState(1);
  const [editingStoreProductId, setEditingStoreProductId] = useState<string | null>(null);
  const [storeProductName, setStoreProductName] = useState("");
  const [storeProductPrice, setStoreProductPrice] = useState("");
  const [storeProductSalePrice, setStoreProductSalePrice] = useState("");
  const [storeProductStock, setStoreProductStock] = useState("");
  const [newStoreCategory, setNewStoreCategory] = useState("");
  const [newStoreBrand, setNewStoreBrand] = useState("");
  const [newStoreBrandCategory, setNewStoreBrandCategory] = useState("Watches");
  const [storeOverview, setStoreOverview] = useState<MmluxeStoreOverview | null>(null);
  const [selectedStoreOrder, setSelectedStoreOrder] = useState<MmluxeStoreOrder | null>(null);
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [taskTitle, setTaskTitle] = useState("");
  const [selectedTaskProjectId, setSelectedTaskProjectId] = useState<string | null>(null);
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState<PersonalTask["priority"]>("normal");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskStatusFilter, setTaskStatusFilter] = useState<"all" | "open" | "completed">("all");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState<"all" | PersonalTask["priority"]>("all");
  const [taskProjectFilter, setTaskProjectFilter] = useState<"all" | "none" | string>("all");
  const [taskSort, setTaskSort] = useState<"newest" | "deadline" | "priority">("newest");
  const [events, setEvents] = useState<PersonalEvent[]>([]);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [eventStart, setEventStart] = useState("09:00");
  const [eventEnd, setEventEnd] = useState("10:00");
  const [reminders, setReminders] = useState<PersonalReminder[]>([]);
  const [notifications, setNotifications] = useState<EyraNotification[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [routines, setRoutines] = useState<PersonalRoutine[]>([]);
  const [routineAnalytics, setRoutineAnalytics] = useState<PersonalRoutineAnalytics[] | null>(null);
  const [routineHistoryId, setRoutineHistoryId] = useState<string | null>(null);
  const [routineHistory, setRoutineHistory] = useState<Record<string, { entries: { _id: string; title: string; status: string; routineOccurrenceKey: string; completedAt?: string }[]; summary: { total: number; completed: number; pending: number } }>>({});
  const [routineTitle, setRoutineTitle] = useState("");
  const [routineFrequency, setRoutineFrequency] = useState<PersonalRoutine["frequency"]>("daily");
  const [routineDays, setRoutineDays] = useState("1,3,5");
  const [routineDayOfMonth, setRoutineDayOfMonth] = useState("1");
  const [routineTime, setRoutineTime] = useState("08:00");
  const [routineStartDate, setRoutineStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDate, setReminderDate] = useState(new Date().toISOString().slice(0, 10));
  const [reminderTime, setReminderTime] = useState("12:00");
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [showArchivedNotes, setShowArchivedNotes] = useState(false);
  const [projects, setProjects] = useState<PersonalProject[]>([]);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectDueDate, setProjectDueDate] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);

  const openDashboardTasks = tasks.filter(task => task.status !== "completed" && task.status !== "cancelled");
  const todayDashboardTasks = openDashboardTasks.filter(task => task.dueAt && new Date(task.dueAt).toDateString() === new Date().toDateString());
  const dashboardTasks = (todayDashboardTasks.length ? todayDashboardTasks : openDashboardTasks).slice(0, 3);
  const upcomingDashboardEvents = events.filter(event => new Date(event.startsAt).getTime() >= Date.now()).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 3);
  const activeDashboardProjects = projects.filter(project => project.status === "active").length;

  const visibleTasks = tasks.filter(task => {
    if (taskStatusFilter === "open" && task.status === "completed") return false;
    if (taskStatusFilter === "completed" && task.status !== "completed") return false;
    if (taskPriorityFilter !== "all" && task.priority !== taskPriorityFilter) return false;
    if (taskProjectFilter === "none" && task.projectId) return false;
    if (taskProjectFilter !== "all" && taskProjectFilter !== "none" && task.projectId !== taskProjectFilter) return false;
    return true;
  }).sort((a, b) => {
    if (taskSort === "deadline") return (a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER) - (b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER);
    if (taskSort === "priority") {
      const rank: Record<PersonalTask["priority"], number> = { urgent: 0, high: 1, normal: 2, low: 3 };
      return rank[a.priority] - rank[b.priority];
    }
    return 0;
  });

  function message(text: string, isError = false) {
    setNotice(isError ? "" : text);
    setError(isError ? text : "");
  }

  async function loadPersonalTasks(token: string) {
    const workspaceResult = await workspaceApi.list(token);
    setWorkspaces(workspaceResult.workspaces);
    const workspace = workspaceResult.workspaces.find(item => item.type === "personal");
    if (!workspace) throw new Error("Your Personal workspace could not be found.");
    setWorkspaceId(workspace.id);
    const result = await personalApi.listTasks(token, workspace.id);
    setTasks(result.tasks);
    const projectResult = await personalApi.listProjects(token, workspace.id);
    setProjects(projectResult.projects.filter(project => project.status !== "archived"));
    const eventResult = await personalApi.listEvents(token, workspace.id);
    setEvents(eventResult.events);
    const reminderResult = await personalApi.listReminders(token, workspace.id);
    setReminders(reminderResult.reminders);
    const routineResult = await personalApi.listRoutines(token, workspace.id);
    setRoutines(routineResult.routines);
    const noteResult = await personalApi.listNotes(token, workspace.id);
    setNotes(noteResult.notes);

    // Restore the connected M&M business workspace from the API on every session.
    try {
      let businessWorkspace = workspaceResult.workspaces.find(item =>
        item.type === "business" && item.name.trim().toLowerCase() === "m&m luxe house"
      );
      if (!businessWorkspace) {
        const created = await workspaceApi.create(token, "M&M Luxe House");
        businessWorkspace = created.workspace;
        setWorkspaces(current => [...current, created.workspace]);
      }
      // Activate the workspace independently of optional data panels so one
      // failing endpoint cannot make the entire business workspace disappear.
      setActiveBusinessWorkspace(businessWorkspace);
      setHomeTab("Business");
      const [catalogue, orders, overview, management] = await Promise.all([
        storeIntegrationApi.catalogue(token, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.orders(token, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.overview(token, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.managementCatalogue(token, businessWorkspace.id).catch(() => null)
      ]);
      if (catalogue) setStoreCatalogue(catalogue);
      if (orders) setBusinessOrders(orders.orders.map(order => ({ ...order, _id: order.id })));
      if (overview) setStoreOverview(overview);
      if (management) setManagementCatalogue(management);
      if (!catalogue || !orders || !overview || !management) {
        message("M&M Luxe House opened with partial data. Use Refresh to retry unavailable sections.", true);
      }
    } catch (e) {
      message(e instanceof Error ? "M&M Luxe House could not be refreshed: " + e.message : "M&M Luxe House could not be refreshed.", true);
    }
  }

  useEffect(() => {
    readSession().then(async session => {
      if (session) {
        setUser(session.user);
        setAccessToken(session.accessToken);
        setScreen("home");
        try { await loadPersonalTasks(session.accessToken); }
        catch (e) { message(e instanceof Error ? e.message : "Could not load tasks.", true); }
      }
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (screen !== "home" || !accessToken || !workspaceId) return;
    void refreshNotifications();
    const timer = setInterval(() => void refreshNotifications(), 30_000);
    return () => clearInterval(timer);
  }, [screen, accessToken, workspaceId]);

  useEffect(() => {
    const handleUrl = async (url: string) => {
      try {
        const parsed = new URL(url);
        const token = parsed.searchParams.get("token");
        if (!token) return;
        if (parsed.pathname.includes("verify-email") || parsed.hostname.includes("verify-email")) {
          setBusy(true);
          const result = await authApi.verifyEmail(token);
          setEmail(parsed.searchParams.get("email") ?? email);
          setScreen("login");
          message(result.message);
        } else if (parsed.pathname.includes("reset-password") || parsed.hostname.includes("reset-password")) {
          setResetToken(token);
          setScreen("reset");
          message("Choose a new password to finish resetting your account.");
        }
      } catch (e) {
        message(e instanceof Error ? e.message : "The link could not be processed.", true);
      } finally {
        setBusy(false);
      }
    };

    Linking.getInitialURL().then(url => {
      if (url) void handleUrl(url);
    });
    const subscription = Linking.addEventListener("url", event => {
      void handleUrl(event.url);
    });
    return () => subscription.remove();
  }, []);


  async function connectMmluxeStore() {
    if (!accessToken) return;
    await run(async () => {
      let businessWorkspace = workspaces.find(item => item.type === "business" && item.name.trim().toLowerCase() === "m&m luxe house");
      if (!businessWorkspace) {
        const created = await workspaceApi.create(accessToken, "M&M Luxe House");
        businessWorkspace = created.workspace;
        setWorkspaces(current => [...current, created.workspace]);
      }
      setActiveBusinessWorkspace(businessWorkspace);
      setHomeTab("Business");
      setSelectedStoreOrder(null);
      const [catalogue, orders, overview, management] = await Promise.all([
        storeIntegrationApi.catalogue(accessToken, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.orders(accessToken, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.overview(accessToken, businessWorkspace.id).catch(() => null),
        storeIntegrationApi.managementCatalogue(accessToken, businessWorkspace.id).catch(() => null)
      ]);
      if (catalogue) setStoreCatalogue(catalogue);
      if (orders) setBusinessOrders(orders.orders.map(order => ({ ...order, _id: order.id })));
      if (overview) setStoreOverview(overview);
      if (management) setManagementCatalogue(management);
      message(catalogue && orders
        ? `${catalogue.products.length} live products and ${orders.orders.length} recent orders loaded from M&M Luxe House.`
        : "M&M Luxe House opened, but some store data could not be loaded.");
    });
  }

  async function searchStoreCatalogue() {
    if (!accessToken || !activeBusinessWorkspace) return;
    await run(async () => {
      const result = await storeIntegrationApi.managementCatalogue(accessToken, activeBusinessWorkspace.id, storeCatalogueSearch.trim(), 1, 50);
      setManagementCatalogue(result);
      setStoreCataloguePage(1);
      message(result.pagination.total + " matching products found.");
    });
  }

  async function loadMoreStoreProducts() {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue || storeCataloguePage >= managementCatalogue.pagination.pages) return;
    await run(async () => {
      const nextPage = storeCataloguePage + 1;
      const result = await storeIntegrationApi.managementCatalogue(accessToken, activeBusinessWorkspace.id, storeCatalogueSearch.trim(), nextPage, 50);
      setManagementCatalogue(current => current ? { ...result, products: [...current.products, ...result.products] } : result);
      setStoreCataloguePage(nextPage);
    });
  }

  async function toggleStoreProductAvailability(product: NonNullable<MmluxeManagementCatalogue>["products"][number]) {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue) return;
    await run(async () => {
      const result = await storeIntegrationApi.updateManagementProduct(accessToken, activeBusinessWorkspace.id, product.id, { available: !product.available });
      setManagementCatalogue(current => current ? { ...current, products: current.products.map(item => item.id === product.id ? { ...item, available: result.product.available } : item) } : current);
      message("Product " + (result.product.available ? "published" : "hidden") + ".");
    });
  }
  function beginStoreProductEdit(product: NonNullable<MmluxeManagementCatalogue>["products"][number]) {
    setEditingStoreProductId(product.id);
    setStoreProductName(product.name);
    setStoreProductPrice(String(product.price));
    setStoreProductSalePrice(product.salePrice == null ? "" : String(product.salePrice));
    setStoreProductStock(product.stockQuantity == null ? "" : String(product.stockQuantity));
  }

  async function saveStoreProduct() {
    if (!accessToken || !activeBusinessWorkspace || !editingStoreProductId || !managementCatalogue) return;
    const price = Number(storeProductPrice);
    const salePrice = storeProductSalePrice.trim() ? Number(storeProductSalePrice) : null;
    const stockQuantity = storeProductStock.trim() ? Number(storeProductStock) : null;
    if (!storeProductName.trim() || !Number.isFinite(price) || price < 0 ||
        (salePrice !== null && (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)) ||
        (stockQuantity !== null && (!Number.isInteger(stockQuantity) || stockQuantity < 0))) {
      message("Check the product name, price, sale price and stock quantity.", true);
      return;
    }
    await run(async () => {
      const result = await storeIntegrationApi.updateManagementProduct(accessToken, activeBusinessWorkspace.id, editingStoreProductId, {
        name: storeProductName.trim(), price, salePrice, stockQuantity
      });
      setManagementCatalogue(current => current ? {
        ...current,
        products: current.products.map(item => item.id === editingStoreProductId ? {
          ...item, name: result.product.name, price: result.product.price,
          salePrice: result.product.salePrice, stockQuantity: result.product.stockQuantity
        } : item)
      } : current);
      setEditingStoreProductId(null);
      message("Product updated and recorded in the store audit log.");
    });
  }

  async function createStoreCategory() {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue || !newStoreCategory.trim()) return;
    await run(async () => {
      await storeIntegrationApi.createManagementCategory(accessToken, activeBusinessWorkspace.id, newStoreCategory.trim());
      const refreshed = await storeIntegrationApi.managementCatalogue(accessToken, activeBusinessWorkspace.id);
      setManagementCatalogue(refreshed);
      setNewStoreCategory("");
      message("Category created.");
    });
  }

  async function toggleStoreCategory(category: NonNullable<MmluxeManagementCatalogue>["categories"][number]) {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue) return;
    await run(async () => {
      const result = await storeIntegrationApi.updateManagementCategory(accessToken, activeBusinessWorkspace.id, category.id, { active: !category.active });
      setManagementCatalogue(current => current ? { ...current, categories: current.categories.map(item => item.id === category.id ? { ...item, active: result.category.active } : item) } : current);
      message("Category " + (result.category.active ? "activated" : "deactivated") + ".");
    });
  }

  async function toggleStoreBrand(brand: NonNullable<MmluxeManagementCatalogue>["brands"][number]) {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue) return;
    await run(async () => {
      const result = await storeIntegrationApi.updateManagementBrand(accessToken, activeBusinessWorkspace.id, brand.id, { active: !brand.active });
      setManagementCatalogue(current => current ? { ...current, brands: current.brands.map(item => item.id === brand.id ? { ...item, active: result.brand.active } : item) } : current);
      message("Brand " + (result.brand.active ? "activated" : "deactivated") + ".");
    });
  }
  async function createStoreBrand() {
    if (!accessToken || !activeBusinessWorkspace || !managementCatalogue || !newStoreBrand.trim()) return;
    await run(async () => {
      await storeIntegrationApi.createManagementBrand(accessToken, activeBusinessWorkspace.id, newStoreBrand.trim(), newStoreBrandCategory.trim() || "Watches");
      const refreshed = await storeIntegrationApi.managementCatalogue(accessToken, activeBusinessWorkspace.id);
      setManagementCatalogue(refreshed);
      setNewStoreBrand("");
      message("Brand created.");
    });
  }

  async function updateMmluxeOrderStatus(nextStatus: string) {
    if (!accessToken || !activeBusinessWorkspace || !selectedStoreOrder) return;
    const current = selectedStoreOrder;
    await run(async () => {
      const result = await storeIntegrationApi.updateOrderStatus(
        accessToken, activeBusinessWorkspace.id, current.id, nextStatus, current.status
      );
      const updated = { ...current, status: result.order.status, updatedAt: result.order.updatedAt };
      setSelectedStoreOrder(updated);
      setBusinessOrders(items => items.map(item =>
        item._id === current.id && "items" in item ? { ...item, status: result.order.status, updatedAt: result.order.updatedAt } : item
      ));
      message(`Order ${current.orderNumber} moved to ${result.order.status}.`);
    });
  }

  async function openBusinessWorkspace(workspace: EyraWorkspace) {
    if (!accessToken) return;
    await run(async () => {
      if (workspace.name.trim().toLowerCase() === "m&m luxe house") {
        setActiveBusinessWorkspace(workspace);
        setHomeTab("Business");
        setSelectedStoreOrder(null);
        const [catalogue, orders, overview, management] = await Promise.all([
          storeIntegrationApi.catalogue(accessToken, workspace.id).catch(() => null),
          storeIntegrationApi.orders(accessToken, workspace.id).catch(() => null),
          storeIntegrationApi.overview(accessToken, workspace.id).catch(() => null),
          storeIntegrationApi.managementCatalogue(accessToken, workspace.id).catch(() => null)
        ]);
        if (catalogue) setStoreCatalogue(catalogue);
        if (orders) setBusinessOrders(orders.orders.map(order => ({ ...order, _id: order.id })));
        if (overview) setStoreOverview(overview);
        if (management) setManagementCatalogue(management);
        if (!catalogue || !orders || !overview || !management) {
          message(workspace.name + " opened with partial data. Some sections could not refresh.", true);
        }
      } else {
        setStoreOverview(null);
        setStoreCatalogue(null);
        setManagementCatalogue(null);
        const result = await ordersApi.list(accessToken, workspace.id);
        setBusinessOrders(result.orders);
      }
      setActiveBusinessWorkspace(workspace);
      setHomeTab("Business");
      if (workspace.name.trim().toLowerCase() !== "m&m luxe house") {
        message(workspace.name + " opened.");
      }
    });
  }

  function returnToPersonalWorkspace() {
    setActiveBusinessWorkspace(null);
    setHomeTab("Home");
    message("Personal workspace active.");
  }

  async function refreshNotifications() {
    if (!accessToken || !workspaceId) return;
    try {
      const result = await notificationsApi.list(accessToken, workspaceId);
      setNotifications(result.notifications);
      setUnreadNotifications(result.unread);
    } catch {
      // Keep the last successfully loaded notification state.
    }
  }

  async function markNotificationRead(notificationId: string) {
    if (!accessToken || !workspaceId) return;
    try {
      await notificationsApi.markRead(accessToken, workspaceId, notificationId);
      setNotifications(current => current.map(item => item._id === notificationId ? { ...item, readAt: new Date().toISOString() } : item));
      setUnreadNotifications(current => Math.max(0, current - 1));
    } catch (e) {
      message(e instanceof Error ? e.message : "Could not update notification.", true);
    }
  }

  async function markAllNotificationsRead() {
    if (!accessToken || !workspaceId) return;
    try {
      await notificationsApi.markAllRead(accessToken, workspaceId);
      const now = new Date().toISOString();
      setNotifications(current => current.map(item => ({ ...item, readAt: item.readAt || now })));
      setUnreadNotifications(0);
    } catch (e) {
      message(e instanceof Error ? e.message : "Could not update notifications.", true);
    }
  }

  function go(next: Screen) {
    setError("");
    setNotice("");
    setPassword("");
    setScreen(next);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (e) {
      message(e instanceof Error ? e.message : "Something went wrong. Try again.", true);
    } finally {
      setBusy(false);
    }
  }

  async function signIn() {
    await run(async () => {
      const result = await authApi.login(email.trim().toLowerCase(), password);
      await saveSession(result.accessToken, result.refreshToken, result.user);
      setUser(result.user);
      setAccessToken(result.accessToken);
      setPassword("");
      setScreen("home");
      try { await loadPersonalTasks(result.accessToken); }
      catch (e) { message(e instanceof Error ? e.message : "Could not load tasks.", true); }
    });
  }

  async function register() {
    await run(async () => {
      if (password.length < 12) throw new Error("Use a password with at least 12 characters.");
      const result = await authApi.register(name.trim(), email.trim().toLowerCase(), password);
      setPassword("");
      setScreen("verify");
      message(result.message);
    });
  }

  async function resend() {
    await run(async () => {
      const result = await authApi.resendVerification(email.trim().toLowerCase());
      message(result.message);
    });
  }

  async function forgot() {
    await run(async () => {
      const result = await authApi.forgotPassword(email.trim().toLowerCase());
      message(result.message);
    });
  }

  async function reset() {
    await run(async () => {
      if (password.length < 12) throw new Error("Use a password with at least 12 characters.");
      const result = await authApi.resetPassword(resetToken, password);
      setPassword("");
      setResetToken("");
      setScreen("login");
      message(result.message);
    });
  }

  async function addTask() {
    const title = taskTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      const dateValue = taskDueDate.trim();
      if (dateValue && !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) throw new Error("Use YYYY-MM-DD for the task deadline.");
      const dueAt = dateValue ? new Date(dateValue + "T23:59:00") : null;
      if (dueAt && Number.isNaN(dueAt.getTime())) throw new Error("Enter a valid task deadline.");
      const payload = { title, description: taskDescription.trim(), priority: taskPriority, dueAt: dueAt ? dueAt.toISOString() : null, projectId: selectedTaskProjectId };
      if (editingTaskId) {
        const result = await personalApi.updateTask(accessToken, workspaceId, editingTaskId, payload);
        setTasks(current => current.map(item => item._id === editingTaskId ? result.task : item));
      } else {
        const result = await personalApi.createTask(accessToken, workspaceId, payload);
        setTasks(current => [result.task, ...current]);
      }
      setTaskTitle(""); setTaskDescription(""); setTaskPriority("normal"); setTaskDueDate(""); setSelectedTaskProjectId(null); setEditingTaskId(null);
    });
  }

  function editTask(task: PersonalTask) {
    setEditingTaskId(task._id); setTaskTitle(task.title); setTaskDescription(task.description ?? ""); setTaskPriority(task.priority ?? "normal"); setTaskDueDate(task.dueAt ? task.dueAt.slice(0, 10) : ""); setSelectedTaskProjectId(task.projectId ?? null);
  }

  function cancelTaskEdit() {
    setEditingTaskId(null); setTaskTitle(""); setTaskDescription(""); setTaskPriority("normal"); setTaskDueDate(""); setSelectedTaskProjectId(null);
  }

  async function toggleTask(task: PersonalTask) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      const status = task.status === "completed" ? "todo" : "completed";
      const result = await personalApi.updateTask(accessToken, workspaceId, task._id, { status });
      setTasks(current => current.map(item => item._id === task._id ? result.task : item));
    });
  }

  async function removeTask(taskId: string) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      await personalApi.deleteTask(accessToken, workspaceId, taskId);
      setTasks(current => current.filter(item => item._id !== taskId));
    });
  }

  async function addEvent() {
    const title = eventTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventStart) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventEnd)) throw new Error("Enter a valid date and time.");
      const startsAt = new Date(eventDate + "T" + eventStart + ":00");
      const endsAt = new Date(eventDate + "T" + eventEnd + ":00");
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) throw new Error("The end time must be later than the start time.");
      const result = await personalApi.createEvent(accessToken, workspaceId, { title, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
      setEvents(current => [...current, result.event].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
      setEventTitle("");
    });
  }

  async function removeEvent(eventId: string) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      await personalApi.deleteEvent(accessToken, workspaceId, eventId);
      setEvents(current => current.filter(event => event._id !== eventId));
    });
  }
  async function addReminder() {
    const title = reminderTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(reminderDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) throw new Error("Enter a valid reminder date and time.");
      const remindAt = new Date(reminderDate + "T" + reminderTime + ":00");
      if (Number.isNaN(remindAt.getTime())) throw new Error("Enter a valid reminder date and time.");
      const result = await personalApi.createReminder(accessToken, workspaceId, { title, remindAt: remindAt.toISOString() });
      setReminders(current => [...current, result.reminder].sort((a, b) => a.remindAt.localeCompare(b.remindAt)));
      setReminderTitle("");
    });
  }

  async function setReminderStatus(reminderId: string, status: PersonalReminder["status"]) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      const result = await personalApi.updateReminder(accessToken, workspaceId, reminderId, status);
      setReminders(current => current.map(item => item._id === reminderId ? result.reminder : item));
    });
  }
  async function saveRoutine() {
    const title = routineTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(routineStartDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(routineTime)) throw new Error("Enter a valid routine date and time.");
      const startsAt = new Date(routineStartDate + "T00:00:00");
      if (Number.isNaN(startsAt.getTime())) throw new Error("Enter a valid start date.");
      const daysOfWeek = routineFrequency === "weekly" ? [...new Set(routineDays.split(",").map(value => Number(value.trim())).filter(value => Number.isInteger(value) && value >= 0 && value <= 6))] : undefined;
      if (routineFrequency === "weekly" && !daysOfWeek?.length) throw new Error("Enter weekdays as numbers 0–6, separated by commas (0 is Sunday).");
      const dayOfMonth = routineFrequency === "monthly" ? Number(routineDayOfMonth) : undefined;
      if (routineFrequency === "monthly" && (!Number.isInteger(dayOfMonth) || dayOfMonth! < 1 || dayOfMonth! > 31)) throw new Error("Enter a monthly day from 1 to 31.");
      const result = await personalApi.createRoutine(accessToken, workspaceId, { title, frequency: routineFrequency, ...(daysOfWeek ? { daysOfWeek } : {}), ...(dayOfMonth ? { dayOfMonth } : {}), timeOfDay: routineTime, startsAt: startsAt.toISOString() });
      setRoutines(current => [result.routine, ...current]);
      setRoutineTitle("");
    });
  }

  async function completeRoutine(routineId: string) {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.completeRoutine(accessToken, workspaceId, routineId); setRoutines(current => current.map(item => item._id === routineId ? result.routine : item)); setRoutineHistory(current => { const previous = current[routineId]; if (!previous) return current; const entries = [result.task, ...previous.entries.filter(entry => entry._id !== result.task._id)]; return { ...current, [routineId]: { entries, summary: { total: previous.summary.total + (previous.entries.some(entry => entry._id === result.task._id) ? 0 : 1), completed: previous.summary.completed + (previous.entries.some(entry => entry._id === result.task._id && entry.status === "completed") ? 0 : 1), pending: Math.max(0, previous.summary.pending - (previous.entries.some(entry => entry._id === result.task._id) ? 0 : 1)) } } }; }); });
  }

  async function loadRoutineAnalytics() {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.getRoutineAnalytics(accessToken, workspaceId); setRoutineAnalytics(result.analytics); });
  }

  async function showRoutineHistory(routineId: string) {
    if (!accessToken || !workspaceId) return;
    if (routineHistoryId === routineId) { setRoutineHistoryId(null); return; }
    await run(async () => {
      const result = await personalApi.getRoutineHistory(accessToken, workspaceId, routineId);
      setRoutineHistory(current => ({ ...current, [routineId]: { entries: result.entries, summary: result.summary } }));
      setRoutineHistoryId(routineId);
    });
  }

  async function toggleRoutine(routine: PersonalRoutine) {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.updateRoutine(accessToken, workspaceId, routine._id, { isActive: !routine.isActive }); setRoutines(current => current.map(item => item._id === routine._id ? result.routine : item)); });
  }

  async function saveProject() {
    const title = projectTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      if (projectDueDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(projectDueDate.trim())) throw new Error("Use YYYY-MM-DD for the project deadline.");
      const dueAt = projectDueDate.trim() ? new Date(projectDueDate.trim() + "T23:59:00").toISOString() : undefined;
      if (dueAt && Number.isNaN(new Date(dueAt).getTime())) throw new Error("Enter a valid project deadline.");
      if (editingProjectId) {
        const result = await personalApi.updateProject(accessToken, workspaceId, editingProjectId, { title, description: projectDescription, dueAt });
        setProjects(current => current.map(project => project._id === editingProjectId ? result.project : project));
      } else {
        const result = await personalApi.createProject(accessToken, workspaceId, { title, description: projectDescription, ...(dueAt ? { dueAt } : {}) });
        setProjects(current => [result.project, ...current]);
      }
      setProjectTitle(""); setProjectDescription(""); setProjectDueDate(""); setEditingProjectId(null);
    });
  }

  function editProject(project: PersonalProject) { setEditingProjectId(project._id); setProjectTitle(project.title); setProjectDescription(project.description ?? ""); setProjectDueDate(project.dueAt ? project.dueAt.slice(0, 10) : ""); setShowArchivedProjects(false); }

  async function changeProjectStatus(projectId: string, status: PersonalProject["status"]) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      const result = await personalApi.updateProject(accessToken, workspaceId, projectId, { status });
      setProjects(current => status === "archived" ? current.filter(project => project._id !== projectId) : current.map(project => project._id === projectId ? result.project : project));
    });
  }

  async function loadArchivedProjects() {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.listProjects(accessToken, workspaceId, "archived"); setProjects(result.projects); setShowArchivedProjects(true); });
  }

  async function loadActiveProjects() {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.listProjects(accessToken, workspaceId); setProjects(result.projects.filter(project => project.status !== "archived")); setShowArchivedProjects(false); });
  }

  async function archiveProject(projectId: string) {
    if (!accessToken || !workspaceId) return;
    await run(async () => { await personalApi.archiveProject(accessToken, workspaceId, projectId); setProjects(current => current.filter(project => project._id !== projectId)); if (editingProjectId === projectId) { setEditingProjectId(null); setProjectTitle(""); setProjectDescription(""); setProjectDueDate(""); } });
  }

  async function saveNote() {
    const title = noteTitle.trim();
    if (!title || !accessToken || !workspaceId) return;
    await run(async () => {
      if (editingNoteId) {
        const result = await personalApi.updateNote(accessToken, workspaceId, editingNoteId, { title, content: noteContent });
        setNotes(current => current.map(note => note._id === editingNoteId ? result.note : note).sort((a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt))));
      } else {
        const result = await personalApi.createNote(accessToken, workspaceId, { title, content: noteContent });
        setNotes(current => [result.note, ...current]);
      }
      setNoteTitle(""); setNoteContent(""); setEditingNoteId(null);
    });
  }

  function editNote(note: PersonalNote) { setEditingNoteId(note._id); setNoteTitle(note.title); setNoteContent(note.content ?? ""); setShowArchivedNotes(false); }

  async function updateNoteFlag(noteId: string, update: { pinned?: boolean; archived?: boolean }) {
    if (!accessToken || !workspaceId) return;
    await run(async () => {
      const result = await personalApi.updateNote(accessToken, workspaceId, noteId, update);
      setNotes(current => (showArchivedNotes ? (result.note.archivedAt ? current.map(note => note._id === noteId ? result.note : note) : current.filter(note => note._id !== noteId)) : (result.note.archivedAt ? current.filter(note => note._id !== noteId) : current.map(note => note._id === noteId ? result.note : note))).sort((a, b) => Number(Boolean(b.pinnedAt)) - Number(Boolean(a.pinnedAt))));
    });
  }

  async function loadArchivedNotes() {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.listNotes(accessToken, workspaceId, true); setNotes(result.notes); setShowArchivedNotes(true); });
  }

  async function loadActiveNotes() {
    if (!accessToken || !workspaceId) return;
    await run(async () => { const result = await personalApi.listNotes(accessToken, workspaceId); setNotes(result.notes); setShowArchivedNotes(false); });
  }

  async function deleteNote(noteId: string) {
    if (!accessToken || !workspaceId) return;
    await run(async () => { await personalApi.deleteNote(accessToken, workspaceId, noteId); setNotes(current => current.filter(note => note._id !== noteId)); if (editingNoteId === noteId) { setEditingNoteId(null); setNoteTitle(""); setNoteContent(""); } });
  }
  async function signOut() {
    await run(async () => {
      const session = await readSession();
      if (session) {
        try {
          await authApi.logout(session.refreshToken);
        } catch {
          // Clear local credentials even when the network is unavailable.
        }
      }
      await clearSession();
      setUser(null);
      setAccessToken("");
      setWorkspaceId("");
      setWorkspaces([]);
      setActiveBusinessWorkspace(null);
      setBusinessOrders([]);
      setStoreCatalogue(null);
      setStoreOverview(null);
      setSelectedStoreOrder(null);
      setHomeTab("Home");
      setTasks([]);
      setTaskTitle("");
      setEvents([]);
      setEventTitle("");
      setReminders([]);
      setRoutines([]); setRoutineTitle("");
      setReminderTitle("");
      setNotes([]);
      setProjects([]); setProjectTitle(""); setProjectDescription(""); setProjectDueDate(""); setEditingProjectId(null); setShowArchivedProjects(false);
      setNoteTitle(""); setNoteContent(""); setEditingNoteId(null); setShowArchivedNotes(false);
      setScreen("login");
      message("You have signed out.");
    });
  }

  const title =
    screen === "login" ? "Welcome back." :
    screen === "register" ? "Create your account." :
    screen === "forgot" ? "Recover access." :
    screen === "reset" ? "Set a new password." :
    screen === "verify" ? "Verify your email." : "Your workspace.";

  const subtitle =
    screen === "login" ? "Sign in to continue." :
    screen === "register" ? "A better way to plan, manage and move forward." :
    screen === "forgot" ? "We’ll send a secure password reset link if the account exists." :
    screen === "reset" ? "Choose a strong password for your EYRA account." :
    screen === "verify" ? "Check your inbox for the verification message." :
    "Your EYRA account is ready.";

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.brandMark}><Text style={styles.brandE}>E</Text></View>
            <Text style={styles.brand}>EYRA</Text>
            <View style={styles.headerSpacer} />
            <Text style={styles.accountTag}>ACCOUNT</Text>
          </View>

          {screen === "home" ? (
            <View style={styles.homeContent}>
              <View style={styles.dashboardTop}>
                <View>
                  <Text style={styles.eyebrow}>{homeTab === "Business" ? "BUSINESS WORKSPACE" : "PERSONAL WORKSPACE"}</Text>
                  <Text style={styles.dashboardGreeting}>Good to have you{user?.displayName ? "," : ""}</Text>
                  <Text style={styles.dashboardName}>{user?.displayName || "back"}.</Text>
                </View>
                <View style={styles.avatar}><Text style={styles.avatarText}>{(user?.displayName || "E").trim().charAt(0).toUpperCase()}</Text></View>
              </View>

              {homeTab === "Business" && activeBusinessWorkspace ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>BUSINESS OVERVIEW</Text>
                  <Text style={styles.tabTitle}>{activeBusinessWorkspace.name}</Text>
                  <Text style={styles.tabCopy}>Manage your store from dedicated operational sections.</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 18 }}>
                    {(["Overview", "Orders", "Products", "Categories", "Brands"] as const).map(section => (
                      <Pressable key={section} onPress={() => { setBusinessSection(section); setSelectedStoreOrder(null); }}
                        style={{ paddingVertical: 9, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: businessSection === section ? C.cyan : C.line, backgroundColor: businessSection === section ? "#203138" : C.surface }}>
                        <Text style={{ color: businessSection === section ? C.cyan : C.silver, fontSize: 11, fontWeight: "700" }}>{section}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {businessSection === "Overview" ? (
                    <View>

                  {storeOverview ? (
                    <View style={{ gap: 9, marginBottom: 18 }}>
                      <View style={{ flexDirection: "row", gap: 9 }}>
                        <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                          <Text style={{ color: C.silver, fontSize: 20, fontWeight: "600" }}>KES {Number(storeOverview.totals.sales || 0).toLocaleString()}</Text>
                          <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>TOTAL SALES</Text>
                        </View>
                        <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                          <Text style={{ color: C.silver, fontSize: 20, fontWeight: "600" }}>{storeOverview.totals.activeOrders}</Text>
                          <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>ACTIVE ORDERS</Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: "row", gap: 9 }}>
                        <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                          <Text style={{ color: C.silver, fontSize: 20, fontWeight: "600" }}>KES {Number(storeOverview.totals.paidSales || 0).toLocaleString()}</Text>
                          <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>PAID SALES</Text>
                        </View>
                        <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                          <Text style={{ color: C.silver, fontSize: 20, fontWeight: "600" }}>{storeOverview.totals.unpaidOrders}</Text>
                          <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>UNPAID ORDERS</Text>
                        </View>
                      </View>
                      <View style={styles.infoCard}>
                        <Text style={styles.infoTitle}>Today · {storeOverview.today.orders} orders</Text>
                        <Text style={styles.infoCopy}>KES {Number(storeOverview.today.sales || 0).toLocaleString()} in sales · {storeOverview.totals.orders} orders overall. Updated {new Date(storeOverview.syncedAt).toLocaleTimeString()}.</Text>
                      </View>
                    </View>
                  ) : null}
                  {storeCatalogue ? (
                    <View style={styles.infoCard}>
                      <Text style={styles.infoTitle}>M&M Luxe House · Catalogue connected</Text>
                      <Text style={styles.infoCopy}>{storeCatalogue.products.length} live products across {storeCatalogue.categories.length} categories. Last refreshed {new Date(storeCatalogue.syncedAt).toLocaleString()}.</Text>
                      {storeCatalogue.products.slice(0, 5).map(product => (
                        <View key={String(product.id)} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.line }}>
                          <Text numberOfLines={1} style={{ color: C.text, fontSize: 11, flex: 1, marginRight: 10 }}>{product.name}</Text>
                          <Text style={{ color: C.silver, fontSize: 11 }}>KES {Number(product.price || 0).toLocaleString()}</Text>
                        </View>
                      ))}
                      <Pressable onPress={() => void connectMmluxeStore()} style={{ alignSelf: "flex-start", paddingTop: 9 }}><Text style={styles.textActionLabel}>Refresh store catalogue →</Text></Pressable>
                    </View>
                  ) : null}
                  <View style={{ flexDirection: "row", gap: 9, marginBottom: 22 }}>
                    <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{businessOrders.length}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>RECENT ORDERS</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{businessOrders.filter(order => order.status === "new").length}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>NEW ORDERS</Text>
                    </View>
                    <View style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{businessOrders.filter(order => order.paymentStatus === "paid").length}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>PAID</Text>
                    </View>
                  </View>
                  </View>
                  {businessSection === "Orders" ? (
                  <View>
                  {selectedStoreOrder ? (
                    <View style={[styles.infoCard, { marginBottom: 16 }]}>
                      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                        <Text style={styles.infoTitle}>Order {selectedStoreOrder.orderNumber}</Text>
                        <Pressable onPress={() => setSelectedStoreOrder(null)}><Text style={styles.textActionLabel}>Close</Text></Pressable>
                      </View>
                      <Text style={styles.infoCopy}>{selectedStoreOrder.customer.name} · {selectedStoreOrder.customer.phone}</Text>
                      {selectedStoreOrder.customer.email ? <Text style={styles.infoCopy}>{selectedStoreOrder.customer.email}</Text> : null}
                      <View style={{ borderTopWidth: 1, borderTopColor: C.line, marginTop: 10, paddingTop: 9 }}>
                        {selectedStoreOrder.items.map((item, index) => (
                          <View key={String(index)} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
                            <Text style={{ color: C.text, fontSize: 11, flex: 1, marginRight: 8 }}>{item.name}{item.color ? " · " + item.color : ""} × {item.quantity}</Text>
                            <Text style={{ color: C.silver, fontSize: 11 }}>KES {Number(item.lineTotal || 0).toLocaleString()}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={styles.infoCopy}>Subtotal: KES {Number(selectedStoreOrder.subtotal || 0).toLocaleString()}</Text>
                      <Text style={styles.infoCopy}>Delivery: KES {Number(selectedStoreOrder.delivery.fee || 0).toLocaleString()} · {selectedStoreOrder.delivery.locationName || selectedStoreOrder.delivery.method || "Delivery"}</Text>
                      <Text style={styles.infoTitle}>Total: {selectedStoreOrder.currency} {Number(selectedStoreOrder.total || 0).toLocaleString()}</Text>
                      <Text style={styles.infoCopy}>Status: {selectedStoreOrder.status.toUpperCase()} · Payment: {selectedStoreOrder.paymentStatus.toUpperCase()} ({selectedStoreOrder.paymentMethod || "—"})</Text>
                      {(() => {
                        const nextStatus: Record<string, string> = { new: "confirmed", confirmed: "processing", processing: "dispatched", dispatched: "delivered" };
                        const next = nextStatus[selectedStoreOrder.status];
                        const paymentBlocksFulfilment = ["processing", "dispatched", "delivered"].includes(next || "") &&
                          selectedStoreOrder.paymentMethod === "paystack" && selectedStoreOrder.paymentStatus !== "paid";
                        return next && !paymentBlocksFulfilment ? (
                          <Pressable onPress={() => Alert.alert("Update order status", `Move order ${selectedStoreOrder.orderNumber} from ${selectedStoreOrder.status} to ${next}?`, [{ text: "Keep current", style: "cancel" }, { text: "Confirm", onPress: () => void updateMmluxeOrderStatus(next) }])} style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.cyan, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 14, marginTop: 12, alignItems: "center" }}>
                            <Text style={{ color: C.cyan, fontSize: 11, fontWeight: "700", letterSpacing: 0.6 }}>MOVE TO {next.toUpperCase()}</Text>
                          </Pressable>
                        ) : paymentBlocksFulfilment ? (
                          <Text style={[styles.infoCopy, { marginTop: 8 }]}>Awaiting verified M-Pesa payment before fulfilment can continue.</Text>
                        ) : null;
                      })()}
                      {selectedStoreOrder.delivery.trackingReference ? <Text style={styles.infoCopy}>Tracking: {selectedStoreOrder.delivery.trackingReference}</Text> : null}
                      {selectedStoreOrder.delivery.trackingUrl ? <Pressable onPress={() => Linking.openURL(selectedStoreOrder.delivery.trackingUrl!)}><Text style={styles.textActionLabel}>Open tracking link →</Text></Pressable> : null}
                      <Text style={styles.infoCopy}>Placed {new Date(selectedStoreOrder.createdAt).toLocaleString()}</Text>
                    </View>
                  ) : null}
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent orders</Text><Pressable onPress={() => void openBusinessWorkspace(activeBusinessWorkspace)}><Text style={styles.textActionLabel}>Refresh</Text></Pressable></View>
                  {businessOrders.length === 0 ? (
                    <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No orders yet</Text><Text style={styles.emptyCopy}>Orders created in this business workspace will appear here.</Text></View>
                  ) : businessOrders.slice(0, 12).map(order => (
                    <Pressable key={order._id} onPress={() => { if ("items" in order) setSelectedStoreOrder(order as MmluxeStoreOrder); }} style={[styles.reminderRow, { opacity: "items" in order ? 1 : 0.85 }]}>
                      <View style={styles.reminderDetails}>
                        <Text style={styles.eventName}>{order.orderNumber}</Text>
                        <Text style={styles.eventTime}>{order.customer?.name || "Customer"} · {order.currency || "KES"} {Number(order.total || 0).toLocaleString()}</Text>
                        <Text style={styles.reminderStatus}>{order.status.toUpperCase()} · PAYMENT {order.paymentStatus.toUpperCase()}</Text>
                      </View>
                      {"items" in order ? <Text style={styles.textActionLabel}>Details →</Text> : null}
                    </Pressable>
                  ))}
                  </View>
                  ) : null}
                  {businessSection === "Products" ? (
                    <View>
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Products</Text><Text style={styles.sectionMeta}>{managementCatalogue?.pagination.total ?? 0} TOTAL</Text></View>
                      <View style={styles.eventComposer}>
                        <Text style={styles.formLabel}>SEARCH CATALOGUE</Text>
                        <TextInput value={storeCatalogueSearch} onChangeText={setStoreCatalogueSearch} onSubmitEditing={searchStoreCatalogue} returnKeyType="search" placeholder="Product name, SKU or brand" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={searchStoreCatalogue} disabled={busy} style={styles.eventButton}><Text style={styles.eventButtonText}>Search products</Text></Pressable>
                      </View>
                      {managementCatalogue?.products.map(product => (
                        <View key={product.id} style={styles.projectCard}>
                          <Text style={styles.noteTitle}>{product.name}</Text>
                          <Text style={styles.eventTime}>{product.brand || "Unbranded"} · {product.category || "Uncategorised"} · {product.sku || "NO SKU"}</Text>
                          <Text style={styles.eventName}>KES {(product.salePrice ?? product.price).toLocaleString()}</Text>
                          <Text style={styles.eventTime}>{product.available ? "PUBLISHED" : "HIDDEN"} · STOCK {product.stockQuantity == null ? "NOT TRACKED" : product.stockQuantity}</Text>
                          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                            <Pressable onPress={() => beginStoreProductEdit(product)} style={styles.reminderAction}><Text style={styles.reminderActionText}>Edit</Text></Pressable>
                            <Pressable onPress={() => void toggleStoreProductAvailability(product)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{product.available ? "Hide" : "Publish"}</Text></Pressable>
                          </View>
                          {editingStoreProductId === product.id ? (
                            <View style={{ marginTop: 12, gap: 7 }}>
                              <Text style={styles.formLabel}>PRODUCT NAME</Text>
                              <TextInput value={storeProductName} onChangeText={setStoreProductName} style={styles.eventInput} placeholder="Product name" placeholderTextColor="#68737C" editable={!busy} />
                              <Text style={styles.formLabel}>PRICE (KES)</Text>
                              <TextInput value={storeProductPrice} onChangeText={setStoreProductPrice} style={styles.eventInput} keyboardType="decimal-pad" placeholder="Price" placeholderTextColor="#68737C" editable={!busy} />
                              <Text style={styles.formLabel}>SALE PRICE (OPTIONAL)</Text>
                              <TextInput value={storeProductSalePrice} onChangeText={setStoreProductSalePrice} style={styles.eventInput} keyboardType="decimal-pad" placeholder="Sale price" placeholderTextColor="#68737C" editable={!busy} />
                              <Text style={styles.formLabel}>STOCK QUANTITY (OPTIONAL)</Text>
                              <TextInput value={storeProductStock} onChangeText={setStoreProductStock} style={styles.eventInput} keyboardType="number-pad" placeholder="Stock quantity" placeholderTextColor="#68737C" editable={!busy} />
                              <View style={{ flexDirection: "row", gap: 8 }}>
                                <View style={{ flex: 1 }}><ActionButton title="Save changes" onPress={saveStoreProduct} busy={busy} /></View>
                                <View style={{ flex: 1 }}><ActionButton title="Cancel" onPress={() => setEditingStoreProductId(null)} secondary /></View>
                              </View>
                            </View>
                          ) : null}
                        </View>
                      ))}
                      {managementCatalogue && storeCataloguePage < managementCatalogue.pagination.pages ? <ActionButton title="Load more products" onPress={loadMoreStoreProducts} busy={busy} secondary /> : null}
                      {!managementCatalogue?.products.length ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No products found</Text><Text style={styles.emptyCopy}>Refresh the catalogue or change your search.</Text></View> : null}
                    </View>
                  ) : null}
                  {businessSection === "Categories" ? (
                    <View>
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text><Text style={styles.sectionMeta}>{managementCatalogue?.categories.length ?? 0} TOTAL</Text></View>
                      <View style={styles.eventComposer}>
                        <Text style={styles.formLabel}>NEW CATEGORY</Text>
                        <TextInput value={newStoreCategory} onChangeText={setNewStoreCategory} placeholder="Category name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={createStoreCategory} disabled={busy || !newStoreCategory.trim()} style={[styles.eventButton, (busy || !newStoreCategory.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create category</Text></Pressable>
                      </View>
                      {managementCatalogue?.categories.map(category => <View key={category.id} style={styles.workspaceStrip}><View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{category.name}</Text><Text style={styles.workspaceSub}>{category.slug} · {category.active ? "ACTIVE" : "INACTIVE"}</Text></View><Pressable onPress={() => void toggleStoreCategory(category)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{category.active ? "Deactivate" : "Activate"}</Text></Pressable></View>)}
                    </View>
                  ) : null}
                  {businessSection === "Brands" ? (
                    <View>
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Brands</Text><Text style={styles.sectionMeta}>{managementCatalogue?.brands.length ?? 0} TOTAL</Text></View>
                      <View style={styles.eventComposer}>
                        <Text style={styles.formLabel}>NEW BRAND</Text>
                        <TextInput value={newStoreBrand} onChangeText={setNewStoreBrand} placeholder="Brand name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <TextInput value={newStoreBrandCategory} onChangeText={setNewStoreBrandCategory} placeholder="Brand category · e.g. Watches" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={createStoreBrand} disabled={busy || !newStoreBrand.trim()} style={[styles.eventButton, (busy || !newStoreBrand.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create brand</Text></Pressable>
                      </View>
                      {managementCatalogue?.brands.map(brand => <View key={brand.id} style={styles.workspaceStrip}><View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{brand.name}</Text><Text style={styles.workspaceSub}>{brand.category}{brand.featured ? " · FEATURED" : ""} · {brand.active ? "ACTIVE" : "INACTIVE"}</Text></View><Pressable onPress={() => void toggleStoreBrand(brand)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{brand.active ? "Deactivate" : "Activate"}</Text></Pressable></View>)}
                    </View>
                  ) : null}
                  <View style={styles.infoCard}><Text style={styles.infoTitle}>Business records are isolated</Text><Text style={styles.infoCopy}>This view reads orders only from the selected business workspace. Personal tasks, notes and calendar data remain separate.</Text></View>
                  <ActionButton title="Return to Personal" onPress={returnToPersonalWorkspace} secondary />
                </View>
              ) : homeTab === "Home" ? (
                <>
                  <View style={styles.focusCard}>
                    <Text style={styles.cardEyebrow}>A CLEARER WAY FORWARD</Text>
                    <Text style={styles.focusTitle}>Make room for what matters.</Text>
                    <Text style={styles.cardCopy}>Plan with purpose. Keep your priorities in view. Move at your own pace.</Text>
                    <View style={styles.focusAccent} />
                  </View>
                  <Pressable onPress={() => setHomeTab("Business")} style={{ backgroundColor: C.surface, borderWidth: 1, borderColor: C.cyan, borderRadius: 15, padding: 17, marginBottom: 25 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                      <Text style={{ color: C.cyan, fontSize: 9, fontWeight: "700", letterSpacing: 1.8 }}>BUSINESS WORKSPACE</Text>
                      <Text style={{ color: C.cyan, fontSize: 16 }}>→</Text>
                    </View>
                    <Text style={{ color: C.text, fontSize: 18, fontWeight: "600", marginBottom: 5 }}>Run your business from EYRA.</Text>
                    <Text style={{ color: C.muted, fontSize: 11, lineHeight: 17 }}>{workspaces.filter(item => item.type === "business").length ? `${workspaces.filter(item => item.type === "business").length} business workspace${workspaces.filter(item => item.type === "business").length === 1 ? "" : "s"} available · Orders and operations` : "Set up your first business workspace and bring your operations together."}</Text>
                  </Pressable>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Notifications</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      <Text style={styles.sectionMeta}>{unreadNotifications} UNREAD</Text>
                      {unreadNotifications > 0 ? <Pressable onPress={markAllNotificationsRead}><Text style={styles.textActionLabel}>Mark all read</Text></Pressable> : null}
                    </View>
                  </View>
                  {notifications.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No notifications</Text><Text style={styles.emptyCopy}>Reminder alerts and workspace updates will appear here.</Text></View> : notifications.slice(0, 5).map(item => <Pressable key={item._id} onPress={() => !item.readAt && markNotificationRead(item._id)} style={styles.reminderRow}><View style={styles.reminderDetails}><Text style={[styles.eventName, item.readAt && styles.reminderDone]}>{item.title}</Text><Text style={styles.eventTime}>{item.body}</Text><Text style={styles.reminderStatus}>{item.readAt ? "READ" : "UNREAD"} · {new Date(item.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</Text></View>{!item.readAt ? <View style={styles.reminderAction}><Text style={styles.reminderActionText}>Read</Text></View> : null}</Pressable>)}
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Your day</Text>
                    <Text style={styles.sectionMeta}>AT A GLANCE</Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: 9, marginBottom: 24 }}>
                    <Pressable onPress={() => setHomeTab("Tasks")} style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{openDashboardTasks.length}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>OPEN TASKS</Text>
                    </Pressable>
                    <Pressable onPress={() => setHomeTab("Planner")} style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{upcomingDashboardEvents.length}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>UPCOMING</Text>
                    </Pressable>
                    <Pressable onPress={() => setHomeTab("Projects")} style={{ flex: 1, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13 }}>
                      <Text style={{ color: C.silver, fontSize: 21, fontWeight: "600" }}>{activeDashboardProjects}</Text>
                      <Text style={{ color: C.muted, fontSize: 9, letterSpacing: 0.8, marginTop: 5 }}>PROJECTS</Text>
                    </Pressable>
                  </View>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>{todayDashboardTasks.length ? "Today's priorities" : "Open priorities"}</Text>
                    <Pressable onPress={() => setHomeTab("Tasks")}><Text style={styles.textActionLabel}>All tasks →</Text></Pressable>
                  </View>
                  {dashboardTasks.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Text style={styles.emptyTitle}>A clear list.</Text>
                      <Text style={styles.emptyCopy}>You have no open tasks. Add a priority when you are ready.</Text>
                      <Pressable style={styles.textAction} onPress={() => setHomeTab("Tasks")}><Text style={styles.textActionLabel}>Create a task →</Text></Pressable>
                    </View>
                  ) : dashboardTasks.map(task => (
                    <Pressable key={task._id} onPress={() => setHomeTab("Tasks")} style={styles.reminderRow}>
                      <View style={styles.reminderDetails}>
                        <Text style={styles.eventName}>{task.title}</Text>
                        <Text style={styles.eventTime}>{task.dueAt ? "DUE · " + new Date(task.dueAt).toLocaleDateString() : "NO DEADLINE"} · {task.priority.toUpperCase()}</Text>
                      </View>
                      <View style={styles.reminderAction}><Text style={styles.reminderActionText}>View</Text></View>
                    </Pressable>
                  ))}
                  <View style={[styles.sectionHeader, { marginTop: 13 }]}>
                    <Text style={styles.sectionTitle}>Coming up</Text>
                    <Pressable onPress={() => setHomeTab("Planner")}><Text style={styles.textActionLabel}>Open planner →</Text></Pressable>
                  </View>
                  {upcomingDashboardEvents.length === 0 ? (
                    <View style={styles.emptyCard}>
                      <Text style={styles.emptyTitle}>Nothing scheduled next</Text>
                      <Text style={styles.emptyCopy}>Your upcoming events will appear here.</Text>
                    </View>
                  ) : upcomingDashboardEvents.map(event => (
                    <View key={event._id} style={styles.eventRow}>
                      <View style={styles.eventDateBlock}>
                        <Text style={styles.eventDay}>{new Date(event.startsAt).toLocaleDateString(undefined, { day: "2-digit" })}</Text>
                        <Text style={styles.eventMonth}>{new Date(event.startsAt).toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</Text>
                      </View>
                      <View style={styles.eventDetails}>
                        <Text style={styles.eventName}>{event.title}</Text>
                        <Text style={styles.eventTime}>{new Date(event.startsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(event.endsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                      </View>
                    </View>
                  ))}
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Your space</Text>
                  </View>
                  <View style={styles.workspaceStrip}>
                    <View style={styles.workspaceIcon}><Text style={styles.workspaceIconText}>P</Text></View>
                    <View style={styles.workspaceDetails}>
                      <Text style={styles.workspaceTitle}>Personal</Text>
                      <Text style={styles.workspaceSub}>Your private workspace</Text>
                    </View>
                    <Text style={styles.activeLabel}>ACTIVE</Text>
                  </View>
                </>
              ) : homeTab === "Planner" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>PLAN WITH INTENTION</Text>
                  <Text style={styles.tabTitle}>Planner</Text>
                  <Text style={styles.tabCopy}>Create events and keep your upcoming schedule in one place.</Text>
                  <View style={styles.eventComposer}>
                    <TextInput value={eventTitle} onChangeText={setEventTitle} placeholder="Event title" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Text style={styles.formLabel}>DATE · YYYY-MM-DD</Text>
                    <TextInput value={eventDate} onChangeText={setEventDate} placeholder="2026-12-22" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <View style={styles.timeRow}>
                      <View style={styles.timeField}><Text style={styles.formLabel}>START · 24H</Text><TextInput value={eventStart} onChangeText={setEventStart} placeholder="09:00" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></View>
                      <View style={styles.timeField}><Text style={styles.formLabel}>END · 24H</Text><TextInput value={eventEnd} onChangeText={setEventEnd} placeholder="10:00" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></View>
                    </View>
                    <Pressable onPress={addEvent} disabled={busy || !eventTitle.trim()} style={[styles.eventButton, (busy || !eventTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Add to planner</Text></Pressable>
                  </View>
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Upcoming events</Text><Text style={styles.sectionMeta}>{events.length} SAVED</Text></View>
                  {events.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Nothing scheduled yet</Text><Text style={styles.emptyCopy}>Your saved events will appear here.</Text></View> : events.map(event => <View key={event._id} style={styles.eventRow}><View style={styles.eventDateBlock}><Text style={styles.eventDay}>{new Date(event.startsAt).toLocaleDateString(undefined, { day: "2-digit" })}</Text><Text style={styles.eventMonth}>{new Date(event.startsAt).toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</Text></View><View style={styles.eventDetails}><Text style={styles.eventName}>{event.title}</Text><Text style={styles.eventTime}>{new Date(event.startsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(event.endsAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text></View><Pressable onPress={() => removeEvent(event._id)} hitSlop={10} style={styles.taskDelete}><Text style={styles.taskDeleteText}>×</Text></Pressable></View>)}
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Reminders</Text><Text style={styles.sectionMeta}>{reminders.filter(item => item.status === "scheduled").length} ACTIVE</Text></View>
                  <View style={styles.eventComposer}>
                    <TextInput value={reminderTitle} onChangeText={setReminderTitle} placeholder="Reminder title" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Text style={styles.formLabel}>REMIND ON · YYYY-MM-DD</Text>
                    <TextInput value={reminderDate} onChangeText={setReminderDate} placeholder="2026-12-22" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Text style={styles.formLabel}>TIME · 24H</Text>
                    <TextInput value={reminderTime} onChangeText={setReminderTime} placeholder="12:00" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Pressable onPress={addReminder} disabled={busy || !reminderTitle.trim()} style={[styles.eventButton, (busy || !reminderTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Save reminder</Text></Pressable>
                  </View>
                  {reminders.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No reminders yet</Text><Text style={styles.emptyCopy}>Create a reminder to keep an important moment in view.</Text></View> : reminders.map(reminder => <View key={reminder._id} style={styles.reminderRow}><View style={styles.reminderDetails}><Text style={[styles.eventName, reminder.status !== "scheduled" && styles.reminderDone]}>{reminder.title}</Text><Text style={styles.eventTime}>{new Date(reminder.remindAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</Text><Text style={styles.reminderStatus}>{reminder.status.toUpperCase()}</Text></View>{reminder.status === "scheduled" ? <View style={styles.reminderActions}><Pressable onPress={() => setReminderStatus(reminder._id, "completed")} style={styles.reminderAction}><Text style={styles.reminderActionText}>Done</Text></Pressable><Pressable onPress={() => setReminderStatus(reminder._id, "dismissed")} style={styles.reminderAction}><Text style={styles.reminderDismissText}>Dismiss</Text></Pressable></View> : null}</View>)}
                  <Text style={styles.reminderFootnote}>Due reminders are delivered to your EYRA notification inbox. Push alerts are a separate integration.</Text>
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Routines</Text><Text style={styles.sectionMeta}>{routines.filter(item => item.isActive).length} ACTIVE</Text></View>
                  <View style={styles.eventComposer}>
                    <TextInput value={routineTitle} onChangeText={setRoutineTitle} placeholder="Routine name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Text style={styles.formLabel}>FREQUENCY</Text>
                    <View style={styles.projectPicker}>{(["daily","weekly","monthly"] as const).map(value => <Pressable key={value} onPress={() => setRoutineFrequency(value)} style={[styles.projectChip, routineFrequency === value && styles.projectChipActive]}><Text style={[styles.projectChipText, routineFrequency === value && styles.projectChipTextActive]}>{value.toUpperCase()}</Text></Pressable>)}</View>
                    {routineFrequency === "weekly" ? <><Text style={styles.formLabel}>WEEKDAYS · 0 SUN, 1 MON … 6 SAT</Text><TextInput value={routineDays} onChangeText={setRoutineDays} placeholder="1,3,5" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></> : null}
                    {routineFrequency === "monthly" ? <><Text style={styles.formLabel}>DAY OF MONTH · 1–31</Text><TextInput value={routineDayOfMonth} onChangeText={setRoutineDayOfMonth} keyboardType="number-pad" placeholder="1" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></> : null}
                    <View style={styles.timeRow}><View style={styles.timeField}><Text style={styles.formLabel}>START DATE</Text><TextInput value={routineStartDate} onChangeText={setRoutineStartDate} placeholder="YYYY-MM-DD" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></View><View style={styles.timeField}><Text style={styles.formLabel}>TIME · 24H</Text><TextInput value={routineTime} onChangeText={setRoutineTime} placeholder="08:00" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /></View></View>
                    <Pressable onPress={saveRoutine} disabled={busy || !routineTitle.trim()} style={[styles.eventButton, (busy || !routineTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create routine</Text></Pressable>
                  </View>
                  <View style={styles.eventComposer}>
                    <Text style={styles.formLabel}>ROUTINE CONSISTENCY</Text>
                    <Text style={styles.eventTime}>Completion rates over 30 days · streaks over 90 days</Text>
                    <Pressable onPress={loadRoutineAnalytics} disabled={busy} style={styles.eventButton}><Text style={styles.eventButtonText}>Refresh insights</Text></Pressable>
                    {routineAnalytics ? (routineAnalytics.length ? routineAnalytics.map(item => <View key={item.routineId} style={{ marginTop: 12 }}><Text style={styles.eventName}>{item.title}</Text><Text style={styles.eventTime}>{item.completed30}/{item.scheduled30} completed · {item.completionRate30}% · current streak {item.currentStreak} · best 90-day streak {item.bestStreak90}</Text></View>) : <Text style={styles.eventTime}>Create a routine to see consistency insights.</Text>) : null}
                  </View>
                  {routines.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Build a steady rhythm</Text><Text style={styles.emptyCopy}>Create daily, weekly or monthly routines to track recurring habits.</Text></View> : routines.map(routine => <View key={routine._id} style={styles.reminderRow}><View style={styles.reminderDetails}><Text style={[styles.eventName, !routine.isActive && styles.reminderDone]}>{routine.title}</Text><Text style={styles.eventTime}>{routine.frequency.toUpperCase()} · {routine.timeOfDay || "TIME NOT SET"}{routine.frequency === "weekly" ? " · " + (routine.daysOfWeek || []).map(day => ["SUN","MON","TUE","WED","THU","FRI","SAT"][day]).join(", ") : routine.frequency === "monthly" ? " · DAY " + routine.dayOfMonth : ""}</Text><Text style={styles.reminderStatus}>{routine.isActive ? "ACTIVE" : "PAUSED"}{routine.lastCompletedAt ? " · LAST DONE " + new Date(routine.lastCompletedAt).toLocaleDateString() : ""}</Text><Pressable onPress={() => showRoutineHistory(routine._id)} style={styles.reminderAction}><Text style={styles.reminderDismissText}>{routineHistoryId === routine._id ? "Hide history" : "History"}</Text></Pressable>{routineHistoryId === routine._id && routineHistory[routine._id] ? <View style={{ marginTop: 8 }}><Text style={styles.reminderStatus}>{routineHistory[routine._id].summary.completed} COMPLETED · {routineHistory[routine._id].summary.pending} OPEN · {routineHistory[routine._id].summary.total} TOTAL</Text>{routineHistory[routine._id].entries.length ? routineHistory[routine._id].entries.map(entry => <Text key={entry._id} style={styles.eventTime}>{entry.routineOccurrenceKey} · {entry.status.toUpperCase()}{entry.completedAt ? " · " + new Date(entry.completedAt).toLocaleDateString() : ""}</Text>) : <Text style={styles.eventTime}>No generated tasks yet.</Text>}</View> : null}</View><View style={styles.reminderActions}>{routine.isActive ? <Pressable onPress={() => completeRoutine(routine._id)} style={styles.reminderAction}><Text style={styles.reminderActionText}>Done</Text></Pressable> : null}<Pressable onPress={() => toggleRoutine(routine)} style={styles.reminderAction}><Text style={styles.reminderDismissText}>{routine.isActive ? "Pause" : "Resume"}</Text></Pressable></View></View>)}
                  {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
                  {notice ? <Text style={styles.notice}>{notice}</Text> : null}
                </View>
              ) : homeTab === "Tasks" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>KEEP MOVING FORWARD</Text>
                  <Text style={styles.tabTitle}>Tasks</Text>
                  <Text style={styles.tabCopy}>Bring your priorities together and keep track of progress.</Text>
                  <View style={styles.taskEditor}><Text style={styles.formLabel}>{editingTaskId ? "EDIT TASK" : "NEW TASK"}</Text><TextInput value={taskTitle} onChangeText={setTaskTitle} placeholder="Task title" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /><TextInput value={taskDescription} onChangeText={setTaskDescription} placeholder="Description · optional" placeholderTextColor="#68737C" style={styles.projectDescriptionInput} multiline textAlignVertical="top" editable={!busy} /><Text style={styles.formLabel}>PRIORITY</Text><View style={styles.projectPicker}>{(["low","normal","high","urgent"] as PersonalTask["priority"][]).map(priority => <Pressable key={priority} onPress={() => setTaskPriority(priority)} style={[styles.projectChip, taskPriority === priority && styles.projectChipActive]}><Text style={[styles.projectChipText, taskPriority === priority && styles.projectChipTextActive]}>{priority.toUpperCase()}</Text></Pressable>)}</View><Text style={styles.formLabel}>DEADLINE · OPTIONAL · YYYY-MM-DD</Text><TextInput value={taskDueDate} onChangeText={setTaskDueDate} placeholder="2027-01-31" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} /><Pressable onPress={addTask} disabled={busy || !taskTitle.trim()} style={[styles.eventButton, (busy || !taskTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>{editingTaskId ? "Save task" : "Add task"}</Text></Pressable>{editingTaskId ? <Pressable onPress={cancelTaskEdit} style={styles.noteCancel}><Text style={styles.reminderDismissText}>Cancel editing</Text></Pressable> : null}</View><View style={styles.projectPicker}><Pressable onPress={() => setSelectedTaskProjectId(null)} style={[styles.projectChip, !selectedTaskProjectId && styles.projectChipActive]}><Text style={[styles.projectChipText, !selectedTaskProjectId && styles.projectChipTextActive]}>No project</Text></Pressable>{projects.filter(project => project.status !== "archived").map(project => <Pressable key={project._id} onPress={() => setSelectedTaskProjectId(project._id)} style={[styles.projectChip, selectedTaskProjectId === project._id && styles.projectChipActive]}><Text style={[styles.projectChipText, selectedTaskProjectId === project._id && styles.projectChipTextActive]}>{project.title}</Text></Pressable>)}</View><Text style={styles.formLabel}>FILTER BY STATUS</Text><View style={styles.projectPicker}>{(["all","open","completed"] as const).map(value => <Pressable key={value} onPress={() => setTaskStatusFilter(value)} style={[styles.projectChip, taskStatusFilter === value && styles.projectChipActive]}><Text style={[styles.projectChipText, taskStatusFilter === value && styles.projectChipTextActive]}>{value.toUpperCase()}</Text></Pressable>)}</View><Text style={styles.formLabel}>PRIORITY</Text><View style={styles.projectPicker}>{(["all","urgent","high","normal","low"] as const).map(value => <Pressable key={value} onPress={() => setTaskPriorityFilter(value)} style={[styles.projectChip, taskPriorityFilter === value && styles.projectChipActive]}><Text style={[styles.projectChipText, taskPriorityFilter === value && styles.projectChipTextActive]}>{value.toUpperCase()}</Text></Pressable>)}</View><Text style={styles.formLabel}>PROJECT</Text><View style={styles.projectPicker}><Pressable onPress={() => setTaskProjectFilter("all")} style={[styles.projectChip, taskProjectFilter === "all" && styles.projectChipActive]}><Text style={[styles.projectChipText, taskProjectFilter === "all" && styles.projectChipTextActive]}>ALL</Text></Pressable><Pressable onPress={() => setTaskProjectFilter("none")} style={[styles.projectChip, taskProjectFilter === "none" && styles.projectChipActive]}><Text style={[styles.projectChipText, taskProjectFilter === "none" && styles.projectChipTextActive]}>NO PROJECT</Text></Pressable>{projects.filter(project => project.status !== "archived").map(project => <Pressable key={project._id} onPress={() => setTaskProjectFilter(project._id)} style={[styles.projectChip, taskProjectFilter === project._id && styles.projectChipActive]}><Text style={[styles.projectChipText, taskProjectFilter === project._id && styles.projectChipTextActive]}>{project.title}</Text></Pressable>)}</View><View style={styles.noteToolbar}><Text style={styles.sectionTitle}>{visibleTasks.length} tasks</Text><View style={styles.projectPicker}>{(["newest","deadline","priority"] as const).map(value => <Pressable key={value} onPress={() => setTaskSort(value)} style={[styles.projectChip, taskSort === value && styles.projectChipActive]}><Text style={[styles.projectChipText, taskSort === value && styles.projectChipTextActive]}>{value === "newest" ? "NEWEST" : value.toUpperCase()}</Text></Pressable>)}</View></View>{tasks.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>A clean slate</Text><Text style={styles.emptyCopy}>Add a task above. Your tasks sync to your Personal workspace.</Text></View> : visibleTasks.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No matching tasks</Text><Text style={styles.emptyCopy}>Change or clear the filters to see more tasks.</Text></View> : visibleTasks.map(task => <View key={task._id} style={styles.taskRow}><Pressable onPress={() => toggleTask(task)} style={[styles.taskCheck, task.status === "completed" && styles.taskCheckDone]}><Text style={styles.taskCheckText}>{task.status === "completed" ? "✓" : ""}</Text></Pressable><Pressable onPress={() => toggleTask(task)} style={styles.taskBody}><Text style={[styles.taskName, task.status === "completed" && styles.taskNameDone]}>{task.title}</Text><Text style={styles.taskStatus}>{(task.status === "completed" ? "COMPLETED" : task.status === "in_progress" ? "IN PROGRESS" : "TO DO") + (task.projectId ? " · " + (projects.find(project => project._id === task.projectId)?.title ?? "PROJECT") : "")}</Text></Pressable><Pressable onPress={() => editTask(task)} hitSlop={10} style={styles.reminderAction}><Text style={styles.reminderActionText}>Edit</Text></Pressable><Pressable onPress={() => removeTask(task._id)} hitSlop={10} style={styles.taskDelete}><Text style={styles.taskDeleteText}>×</Text></Pressable></View>) }{error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}{notice ? <Text style={styles.notice}>{notice}</Text> : null}
                </View>
              ) : homeTab === "Projects" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>BUILD WITH DIRECTION</Text>
                  <Text style={styles.tabTitle}>Projects</Text>
                  <Text style={styles.tabCopy}>Give your goals a home. Track progress, deadlines and what matters next.</Text>
                  <View style={styles.projectComposer}>
                    <TextInput value={projectTitle} onChangeText={setProjectTitle} placeholder="Project name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <TextInput value={projectDescription} onChangeText={setProjectDescription} placeholder="What are you working towards?" placeholderTextColor="#68737C" style={styles.projectDescriptionInput} multiline textAlignVertical="top" editable={!busy} />
                    <Text style={styles.formLabel}>DEADLINE · OPTIONAL · YYYY-MM-DD</Text>
                    <TextInput value={projectDueDate} onChangeText={setProjectDueDate} placeholder="2027-01-31" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Pressable onPress={saveProject} disabled={busy || !projectTitle.trim()} style={[styles.eventButton, (busy || !projectTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>{editingProjectId ? "Save project" : "Create project"}</Text></Pressable>
                    {editingProjectId ? <Pressable onPress={() => { setEditingProjectId(null); setProjectTitle(""); setProjectDescription(""); setProjectDueDate(""); }} style={styles.noteCancel}><Text style={styles.reminderDismissText}>Cancel editing</Text></Pressable> : null}
                  </View>
                  <View style={styles.noteToolbar}><Text style={styles.sectionTitle}>{showArchivedProjects ? "Archived projects" : "Your projects"}</Text><Pressable onPress={showArchivedProjects ? loadActiveProjects : loadArchivedProjects}><Text style={styles.noteToggle}>{showArchivedProjects ? "View active" : "View archived"}</Text></Pressable></View>
                  {projects.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No projects here</Text><Text style={styles.emptyCopy}>Create a project to organise a larger goal or piece of work.</Text></View> : projects.map(project => <View key={project._id} style={styles.projectCard}><Pressable onPress={() => editProject(project)}><View style={styles.noteHeading}><Text style={styles.noteTitle}>{project.title}</Text><Text style={[styles.projectStatus, project.status === "completed" && styles.projectStatusComplete]}>{project.status.replace("_", " ").toUpperCase()}</Text></View>{project.description ? <Text style={styles.notePreview} numberOfLines={3}>{project.description}</Text> : null}<View style={styles.projectProgress}><View style={styles.projectProgressTrack}><View style={[styles.projectProgressFill, { width: String(tasks.filter(task => task.projectId === project._id && task.status === "completed").length / Math.max(1, tasks.filter(task => task.projectId === project._id && task.status !== "cancelled").length) * 100) + "%" }]} /></View><Text style={styles.projectProgressText}>{tasks.filter(task => task.projectId === project._id && task.status === "completed").length}/{tasks.filter(task => task.projectId === project._id && task.status !== "cancelled").length} tasks complete</Text></View>{project.dueAt ? <Text style={styles.projectDeadline}>DUE · {new Date(project.dueAt).toLocaleDateString()}</Text> : null}</Pressable><View style={styles.noteActions}>{showArchivedProjects ? <Pressable onPress={() => changeProjectStatus(project._id, "active")} style={styles.reminderAction}><Text style={styles.reminderActionText}>Restore</Text></Pressable> : <><Pressable onPress={() => changeProjectStatus(project._id, project.status === "on_hold" ? "active" : "on_hold")} style={styles.reminderAction}><Text style={styles.reminderActionText}>{project.status === "on_hold" ? "Resume" : "Put on hold"}</Text></Pressable><Pressable onPress={() => changeProjectStatus(project._id, project.status === "completed" ? "active" : "completed")} style={styles.reminderAction}><Text style={styles.reminderActionText}>{project.status === "completed" ? "Reopen" : "Complete"}</Text></Pressable><Pressable onPress={() => archiveProject(project._id)} style={styles.reminderAction}><Text style={styles.reminderDismissText}>Archive</Text></Pressable></>} </View></View>)}
                  {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
                  {notice ? <Text style={styles.notice}>{notice}</Text> : null}
                </View>
              ) : homeTab === "Notes" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>THINK IT THROUGH</Text>
                  <Text style={styles.tabTitle}>Notes</Text>
                  <Text style={styles.tabCopy}>Capture ideas, keep important details close and organise your thinking.</Text>
                  <View style={styles.noteComposer}>
                    <TextInput value={noteTitle} onChangeText={setNoteTitle} placeholder="Note title" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <TextInput value={noteContent} onChangeText={setNoteContent} placeholder="Write your note..." placeholderTextColor="#68737C" style={styles.noteContentInput} multiline textAlignVertical="top" editable={!busy} />
                    <Pressable onPress={saveNote} disabled={busy || !noteTitle.trim()} style={[styles.eventButton, (busy || !noteTitle.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>{editingNoteId ? "Save changes" : "Save note"}</Text></Pressable>
                    {editingNoteId ? <Pressable onPress={() => { setEditingNoteId(null); setNoteTitle(""); setNoteContent(""); }} style={styles.noteCancel}><Text style={styles.reminderDismissText}>Cancel editing</Text></Pressable> : null}
                  </View>
                  <View style={styles.noteToolbar}><Text style={styles.sectionTitle}>{showArchivedNotes ? "Archived notes" : "Your notes"}</Text><Pressable onPress={showArchivedNotes ? loadActiveNotes : loadArchivedNotes}><Text style={styles.noteToggle}>{showArchivedNotes ? "View active" : "View archived"}</Text></Pressable></View>
                  {notes.length === 0 ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No notes here</Text><Text style={styles.emptyCopy}>Saved notes will appear here.</Text></View> : notes.map(note => <View key={note._id} style={styles.noteCard}><Pressable onPress={() => editNote(note)}><View style={styles.noteHeading}><Text style={styles.noteTitle}>{note.title}</Text>{note.pinnedAt ? <Text style={styles.notePinned}>PINNED</Text> : null}</View>{note.content ? <Text style={styles.notePreview} numberOfLines={4}>{note.content}</Text> : <Text style={styles.notePreview}>No content</Text>}</Pressable><View style={styles.noteActions}>{showArchivedNotes ? <Pressable onPress={() => updateNoteFlag(note._id, { archived: false })} style={styles.reminderAction}><Text style={styles.reminderActionText}>Restore</Text></Pressable> : <><Pressable onPress={() => updateNoteFlag(note._id, { pinned: !note.pinnedAt })} style={styles.reminderAction}><Text style={styles.reminderActionText}>{note.pinnedAt ? "Unpin" : "Pin"}</Text></Pressable><Pressable onPress={() => updateNoteFlag(note._id, { archived: true })} style={styles.reminderAction}><Text style={styles.reminderDismissText}>Archive</Text></Pressable></>}<Pressable onPress={() => deleteNote(note._id)} style={styles.reminderAction}><Text style={styles.reminderDismissText}>Delete</Text></Pressable></View></View>)}
                  {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
                  {notice ? <Text style={styles.notice}>{notice}</Text> : null}
                </View>
              ) : homeTab === "AI" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>YOUR INTELLIGENCE LAYER</Text>
                  <Text style={styles.tabTitle}>EYRA AI</Text>
                  <Text style={styles.tabCopy}>An assistant designed to help you think, plan and execute across your workspaces.</Text>
                  <View style={styles.aiPanel}><Text style={styles.aiOrb}>E</Text><Text style={styles.emptyTitle}>AI is being prepared</Text><Text style={styles.emptyCopy}>The assistant interface is mapped out. Its connected capabilities will be added in a later build step.</Text></View>
                </View>
              ) : homeTab === "Business" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>BUSINESS OPERATIONS</Text>
                  <Text style={styles.tabTitle}>Business</Text>
                  <Text style={styles.tabCopy}>Manage your businesses independently from your personal workspace.</Text>
                  {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
                  {notice ? <Text accessibilityRole="text" style={styles.notice}>{notice}</Text> : null}
                  <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>M&M Luxe House</Text>
                    <Text style={styles.infoCopy}>{storeCatalogue ? `${storeCatalogue.products.length} live products are connected.` : "Connect the live store catalogue to this EYRA business workspace. Storefront checkout and payments remain on M&M Luxe House."}</Text>
                    <ActionButton title={storeCatalogue ? "Refresh store connection" : "Connect M&M Luxe House"} onPress={connectMmluxeStore} busy={busy} />
                    <ActionButton title="Open storefront" onPress={() => void run(async () => { await Linking.openURL("https://mmluxe.co.ke"); })} secondary />
                  </View>
                  {managementCatalogue ? (
                    <>
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Store catalogue</Text><Text style={styles.sectionMeta}>{managementCatalogue.pagination.total} PRODUCTS</Text></View>
                      <View style={styles.projectPicker}>
                        <View style={[styles.projectChip, styles.projectChipActive]}><Text style={[styles.projectChipText, styles.projectChipTextActive]}>{managementCatalogue.categories.length} CATEGORIES</Text></View>
                        <View style={[styles.projectChip, styles.projectChipActive]}><Text style={[styles.projectChipText, styles.projectChipTextActive]}>{managementCatalogue.brands.length} BRANDS</Text></View>
                      </View>
                      {managementCatalogue.products.map(product => (
                        <View key={product.id} style={styles.projectCard}>
                          <Text style={styles.noteTitle}>{product.name}</Text>
                          <Text style={styles.eventTime}>{product.brand || "Unbranded"} · {product.category || "Uncategorised"} · {product.sku || "NO SKU"}</Text>
                          <Text style={styles.eventName}>KES {(product.salePrice ?? product.price).toLocaleString()}</Text>
                          <Text style={styles.eventTime}>{product.available ? "PUBLISHED" : "HIDDEN"} · STOCK {product.stockQuantity == null ? "NOT TRACKED" : product.stockQuantity}</Text>
                        </View>
                      ))}
                      <View style={styles.eventComposer}>
                        <Text style={styles.formLabel}>ADD CATEGORY</Text>
                        <TextInput value={newStoreCategory} onChangeText={setNewStoreCategory} placeholder="Category name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={createStoreCategory} disabled={busy || !newStoreCategory.trim()} style={[styles.eventButton, (busy || !newStoreCategory.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create category</Text></Pressable>
                        <Text style={[styles.formLabel, { marginTop: 14 }]}>ADD BRAND</Text>
                        <TextInput value={newStoreBrand} onChangeText={setNewStoreBrand} placeholder="Brand name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <TextInput value={newStoreBrandCategory} onChangeText={setNewStoreBrandCategory} placeholder="Brand category · e.g. Watches" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={createStoreBrand} disabled={busy || !newStoreBrand.trim()} style={[styles.eventButton, (busy || !newStoreBrand.trim()) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create brand</Text></Pressable>
                      </View>
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Categories</Text><Text style={styles.sectionMeta}>{managementCatalogue.categories.length} TOTAL</Text></View>
                      {managementCatalogue.categories.map(category => <View key={category.id} style={styles.workspaceStrip}><View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{category.name}</Text><Text style={styles.workspaceSub}>{category.slug}</Text></View><Pressable onPress={() => void toggleStoreCategory(category)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{category.active ? "Deactivate" : "Activate"}</Text></Pressable></View>)}
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Brands</Text><Text style={styles.sectionMeta}>{managementCatalogue.brands.length} TOTAL</Text></View>
                      {managementCatalogue.brands.map(brand => <View key={brand.id} style={styles.workspaceStrip}><View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{brand.name}</Text><Text style={styles.workspaceSub}>{brand.category}{brand.featured ? " · FEATURED" : ""}</Text></View><Pressable onPress={() => void toggleStoreBrand(brand)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{brand.active ? "Deactivate" : "Activate"}</Text></Pressable></View>)}
                      <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Products</Text><Text style={styles.sectionMeta}>{managementCatalogue.pagination.total} TOTAL</Text></View>
                      <View style={styles.eventComposer}>
                        <Text style={styles.formLabel}>SEARCH FULL CATALOGUE</Text>
                        <TextInput value={storeCatalogueSearch} onChangeText={setStoreCatalogueSearch} onSubmitEditing={searchStoreCatalogue} returnKeyType="search" placeholder="Name, SKU or brand" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                        <Pressable onPress={searchStoreCatalogue} disabled={busy} style={styles.eventButton}><Text style={styles.eventButtonText}>Search products</Text></Pressable>
                      </View>
                      {managementCatalogue.products.map(product => (
                        <View key={product.id} style={styles.projectCard}>
                          <Text style={styles.noteTitle}>{product.name}</Text>
                          <Text style={styles.eventTime}>{product.brand || "Unbranded"} · {product.category || "Uncategorised"} · {product.sku || "NO SKU"}</Text>
                          <Text style={styles.eventName}>KES {(product.salePrice ?? product.price).toLocaleString()}</Text>
                          <Text style={styles.eventTime}>{product.available ? "PUBLISHED" : "HIDDEN"} · STOCK {product.stockQuantity == null ? "NOT TRACKED" : product.stockQuantity}</Text>
                          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                            <Pressable onPress={() => void toggleStoreProductAvailability(product)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>{product.available ? "Hide product" : "Publish product"}</Text></Pressable>
                          </View>
                          {editingStoreProductId === product.id ? (
                            <View style={{ marginTop: 12 }}>
                              <Text style={styles.formLabel}>PRODUCT NAME</Text>
                              <TextInput value={storeProductName} onChangeText={setStoreProductName} style={styles.eventInput} placeholder="Product name" placeholderTextColor="#68737C" editable={!busy} />
                              <View style={styles.timeRow}>
                                <View style={styles.timeField}><Text style={styles.formLabel}>PRICE · KES</Text><TextInput value={storeProductPrice} onChangeText={setStoreProductPrice} keyboardType="decimal-pad" style={styles.eventInput} placeholder="0" placeholderTextColor="#68737C" editable={!busy} /></View>
                                <View style={styles.timeField}><Text style={styles.formLabel}>SALE PRICE</Text><TextInput value={storeProductSalePrice} onChangeText={setStoreProductSalePrice} keyboardType="decimal-pad" style={styles.eventInput} placeholder="Optional" placeholderTextColor="#68737C" editable={!busy} /></View>
                              </View>
                              <Text style={styles.formLabel}>STOCK QUANTITY · BLANK = NOT TRACKED</Text>
                              <TextInput value={storeProductStock} onChangeText={setStoreProductStock} keyboardType="number-pad" style={styles.eventInput} placeholder="Optional" placeholderTextColor="#68737C" editable={!busy} />
                              <Pressable onPress={saveStoreProduct} disabled={busy} style={styles.eventButton}><Text style={styles.eventButtonText}>Save product</Text></Pressable>
                              <Pressable onPress={() => setEditingStoreProductId(null)} style={styles.noteCancel}><Text style={styles.reminderDismissText}>Cancel</Text></Pressable>
                            </View>
                          ) : <Pressable onPress={() => beginStoreProductEdit(product)} disabled={busy} style={styles.reminderAction}><Text style={styles.reminderActionText}>Edit product</Text></Pressable>}
                        </View>
                      ))}
                      {managementCatalogue.pagination.page < managementCatalogue.pagination.pages ? <Pressable onPress={loadMoreStoreProducts} disabled={busy} style={styles.eventButton}><Text style={styles.eventButtonText}>Load more products · page {storeCataloguePage + 1} of {managementCatalogue.pagination.pages}</Text></Pressable> : <Text style={styles.reminderFootnote}>All {managementCatalogue.pagination.total} products loaded.</Text>}
                      <Text style={styles.reminderFootnote}>Product changes, category creation and brand creation are routed through EYRA and recorded by the M&M backend. Storefront checkout and payment settings are unchanged.</Text>
                    </>
                  ) : null}
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Your businesses</Text><Text style={styles.sectionMeta}>{workspaces.filter(item => item.type === "business").length} WORKSPACES</Text></View>
                  {workspaces.filter(item => item.type === "business").length === 0 ? (
                    <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No business workspace yet</Text><Text style={styles.emptyCopy}>Create one for M&M Luxe House. It will keep business records separate from your personal data.</Text></View>
                  ) : workspaces.filter(item => item.type === "business").map(item => (
                    <Pressable key={item.id} disabled={busy} onPress={() => void openBusinessWorkspace(item)} style={[styles.workspaceStrip, busy && { opacity: 0.65 }]}>
                      <View style={styles.workspaceIcon}><Text style={styles.workspaceIconText}>B</Text></View>
                      <View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{item.name}</Text><Text style={styles.workspaceSub}>{item.role === "owner" ? "Owner" : item.role || "Member"} · {item.settings?.currency || "KES"}</Text></View>
                      <Text style={styles.activeLabel}>OPEN →</Text>
                    </Pressable>
                  ))}
                  <View style={styles.eventComposer}>
                    <Text style={styles.formLabel}>CREATE BUSINESS WORKSPACE</Text>
                    <TextInput value={businessWorkspaceName} onChangeText={setBusinessWorkspaceName} placeholder="Business name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Pressable disabled={busy || businessWorkspaceName.trim().length < 2} onPress={async () => {
                      if (!accessToken) return;
                      await run(async () => {
                        const result = await workspaceApi.create(accessToken, businessWorkspaceName.trim());
                        setWorkspaces(current => [...current, result.workspace]);
                        setBusinessWorkspaceName("");
                        message(result.workspace.name + " workspace created.");
                      });
                    }} style={[styles.eventButton, (busy || businessWorkspaceName.trim().length < 2) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create workspace</Text></Pressable>
                  </View>
                </View>
              ) : homeTab === "More" ? (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>YOUR EYRA TOOLS</Text>
                  <Text style={styles.tabTitle}>More</Text>
                  <Text style={styles.tabCopy}>Additional personal tools and account controls.</Text>
                  {(["Projects", "Notes", "AI", "Workspace"] as HomeTab[]).map(item => (
                    <Pressable key={item} onPress={() => setHomeTab(item)} style={styles.workspaceStrip}>
                      <View style={styles.workspaceIcon}><Text style={styles.workspaceIconText}>{item.charAt(0)}</Text></View>
                      <View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{item}</Text><Text style={styles.workspaceSub}>{item === "Workspace" ? "Account and workspace management" : item === "AI" ? "EYRA assistant" : `Open ${item.toLowerCase()}`}</Text></View>
                      <Text style={styles.activeLabel}>OPEN →</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={styles.tabPanel}>
                  <Text style={styles.eyebrow}>YOUR EYRA ACCOUNT</Text>
                  <Text style={styles.tabTitle}>Workspace</Text>
                  <Text style={styles.tabCopy}>Switch between your personal space and the businesses you manage.</Text>
                  {workspaces.filter(item => item.type === "personal").map(item => (
                    <View key={item.id} style={styles.workspaceStrip}>
                      <View style={styles.workspaceIcon}><Text style={styles.workspaceIconText}>P</Text></View>
                      <View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{item.name}</Text><Text style={styles.workspaceSub}>Private workspace · Personal tools</Text></View>
                      <Text style={styles.activeLabel}>ACTIVE</Text>
                    </View>
                  ))}
                  <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Business workspaces</Text><Text style={styles.sectionMeta}>{workspaces.filter(item => item.type === "business").length} CREATED</Text></View>
                  {workspaces.filter(item => item.type === "business").length === 0 ? (
                    <View style={styles.infoCard}><Text style={styles.infoTitle}>A separate space for every business</Text><Text style={styles.infoCopy}>Create a business workspace to keep its operations, team and records separate from your personal activity.</Text></View>
                  ) : workspaces.filter(item => item.type === "business").map(item => (
                    <View key={item.id} style={styles.workspaceStrip}>
                      <View style={styles.workspaceIcon}><Text style={styles.workspaceIconText}>B</Text></View>
                      <View style={styles.workspaceDetails}><Text style={styles.workspaceTitle}>{item.name}</Text><Text style={styles.workspaceSub}>{item.role === "owner" ? "Owner" : item.role || "Member"} · {item.settings?.currency || "KES"}</Text></View>
                      <Pressable onPress={() => void openBusinessWorkspace(item)} style={styles.reminderAction}><Text style={styles.reminderActionText}>Open</Text></Pressable>
                    </View>
                  ))}
                  <View style={styles.eventComposer}>
                    <Text style={styles.formLabel}>CREATE BUSINESS WORKSPACE</Text>
                    <TextInput value={businessWorkspaceName} onChangeText={setBusinessWorkspaceName} placeholder="Business name" placeholderTextColor="#68737C" style={styles.eventInput} editable={!busy} />
                    <Pressable disabled={busy || businessWorkspaceName.trim().length < 2} onPress={async () => {
                      if (!accessToken) return;
                      await run(async () => {
                        const result = await workspaceApi.create(accessToken, businessWorkspaceName.trim());
                        setWorkspaces(current => [...current, result.workspace]);
                        setBusinessWorkspaceName("");
                        message(result.workspace.name + " workspace created.");
                      });
                    }} style={[styles.eventButton, (busy || businessWorkspaceName.trim().length < 2) && { opacity: 0.45 }]}><Text style={styles.eventButtonText}>Create workspace</Text></Pressable>
                  </View>
                  <View style={styles.infoCard}><Text style={styles.infoTitle}>Personal and business stay separate</Text><Text style={styles.infoCopy}>Your personal tasks, notes and calendar remain in Personal. Business workspace tools will be enabled as their modules are built.</Text></View>
                  <Text style={styles.accountEmail}>{user?.email}</Text>
                  <ActionButton busy={busy} title="Sign out" onPress={signOut} secondary />
                </View>
              )}

            </View>
          ) : (
            <View style={styles.content}>
              <View style={styles.heroRule} />
              <Text style={styles.eyebrow}>DREAM  /  PLAN  /  ACHIEVE</Text>
              <Text style={styles.heading}>{title}</Text>
              <Text style={styles.subtitle}>{subtitle}</Text>

              {screen === "register" ? (
                <Field label="FULL NAME" value={name} onChangeText={setName} placeholder="Your name" />
              ) : null}

              {screen !== "reset" && screen !== "verify" ? (
                <Field
                  label="EMAIL ADDRESS"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  keyboardType="email-address"
                />
              ) : null}

              {screen === "login" ? (
                <>
                  <View style={styles.passwordHeader}>
                    <Text style={styles.label}>PASSWORD</Text>
                    <Link title="Forgot password?" onPress={() => go("forgot")} />
                  </View>
                  <Field label="" value={password} onChangeText={setPassword} placeholder="Enter your password" secure={!showPassword} showPassword={showPassword} onTogglePassword={() => setShowPassword(v => !v)} />
                  <ActionButton busy={busy} title="Sign in" onPress={signIn} />
                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>New to EYRA? </Text>
                    <Link title="Create account" onPress={() => go("register")} />
                  </View>
                </>
              ) : null}

              {screen === "register" ? (
                <>
                  <Field label="PASSWORD" value={password} onChangeText={setPassword} placeholder="At least 12 characters" secure={!showPassword} showPassword={showPassword} onTogglePassword={() => setShowPassword(v => !v)} />
                  <Text style={styles.helper}>Use at least 12 characters.</Text>
                  <ActionButton busy={busy} title="Create account" onPress={register} />
                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Already registered? </Text>
                    <Link title="Sign in" onPress={() => go("login")} />
                  </View>
                </>
              ) : null}

              {screen === "forgot" ? (
                <>
                  <ActionButton busy={busy} title="Send reset link" onPress={forgot} />
                  <ActionButton busy={busy} title="Back to sign in" onPress={() => go("login")} secondary />
                </>
              ) : null}

              {screen === "reset" ? (
                <>
                  <Field label="NEW PASSWORD" value={password} onChangeText={setPassword} placeholder="At least 12 characters" secure={!showPassword} showPassword={showPassword} onTogglePassword={() => setShowPassword(v => !v)} />
                  <ActionButton busy={busy} title="Update password" onPress={reset} />
                </>
              ) : null}

              {screen === "verify" ? (
                <>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>One more step</Text>
                    <Text style={styles.infoCopy}>Open the verification email sent to {email || "your email address"} and follow its link. EYRA will verify the token and return you here when the app link is configured.</Text>
                  </View>
                  <ActionButton busy={busy} title="Resend verification email" onPress={resend} />
                  <ActionButton busy={busy} title="Back to sign in" onPress={() => go("login")} secondary />
                </>
              ) : null}

              {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
              {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            </View>
          )}

          <View style={styles.footer}>
            <View style={styles.footerLine} />
            <Text style={styles.footerText}>EYRA  ·  BUILT FOR WHAT’S NEXT</Text>
          </View>
        </ScrollView>
        {screen === "home" ? (
          <View style={styles.fixedNavShell}>
            <View style={styles.bottomNav}>
              {([
                { label: "Business", value: "Business" as HomeTab, glyph: "⌂" },
                { label: "Plan", value: "Planner" as HomeTab, glyph: "◷" },
                { label: "Tasks", value: "Tasks" as HomeTab, glyph: "✓" },
                { label: "Tools", value: "More" as HomeTab, glyph: "◇" },
                { label: "Account", value: "Workspace" as HomeTab, glyph: "○" }
              ]).map(item => {
                const active = homeTab === item.value ||
                  (item.value === "More" && ["Projects", "Notes", "AI"].includes(homeTab));
                return (
                  <Pressable
                    key={item.label}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    onPress={() => setHomeTab(item.value)}
                    style={({ pressed }) => [styles.navItem, active && styles.navItemActive, pressed && styles.navItemPressed]}
                  >
                    <Text style={[styles.navGlyph, active && styles.navGlyphActive]}>{item.glyph}</Text>
                    <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 25, paddingTop: 18, paddingBottom: 34 },
  fixedNavShell: { backgroundColor: C.bg, paddingHorizontal: 16, paddingTop: 5, paddingBottom: Platform.OS === "ios" ? 5 : 8 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  brandE: { color: C.silver, fontSize: 23, fontWeight: "300", letterSpacing: -2 },
  brand: { color: C.text, fontSize: 17, fontWeight: "700", letterSpacing: 3 },
  headerSpacer: { flex: 1 },
  accountTag: { color: C.muted, fontSize: 9, letterSpacing: 1.8, fontWeight: "600" },
  content: { paddingTop: 65, flex: 1 },
  homeContent: { paddingTop: 25, flex: 1 },
  dashboardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  dashboardGreeting: { color: C.muted, fontSize: 13, marginBottom: 3 },
  dashboardName: { color: C.text, fontSize: 29, fontWeight: "600", letterSpacing: -0.8 },
  avatar: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  avatarText: { color: C.silver, fontSize: 16, fontWeight: "600" },
  focusCard: { minHeight: 174, backgroundColor: "#151F24", borderWidth: 1, borderColor: "#29434A", borderRadius: 18, padding: 20, marginBottom: 24, overflow: "hidden" },
  focusTitle: { color: C.text, fontSize: 23, lineHeight: 29, fontWeight: "600", letterSpacing: -0.5, maxWidth: 230, marginBottom: 9 },
  focusAccent: { position: "absolute", right: -22, bottom: -32, width: 112, height: 112, borderRadius: 56, borderWidth: 1, borderColor: "#33434A" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 13 },
  sectionTitle: { color: C.text, fontSize: 16, fontWeight: "600" },
  sectionMeta: { color: C.muted, fontSize: 8, letterSpacing: 1.5, fontWeight: "700" },
  emptyCard: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 18, marginBottom: 26 },
  emptyMark: { width: 31, height: 31, borderRadius: 10, backgroundColor: C.surface2, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  emptyMarkText: { color: C.cyan, fontSize: 20, fontWeight: "300", marginTop: -2 },
  emptyTitle: { color: C.text, fontSize: 14, fontWeight: "600", marginBottom: 7 },
  emptyCopy: { color: C.muted, fontSize: 11, lineHeight: 18 },
  textAction: { alignSelf: "flex-start", marginTop: 14 },
  textActionLabel: { color: C.cyan, fontSize: 11, fontWeight: "600" },
  workspaceStrip: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderRadius: 13, borderWidth: 1, borderColor: C.line, padding: 13, marginBottom: 15 },
  workspaceIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: C.surface2, alignItems: "center", justifyContent: "center", marginRight: 11 },
  workspaceIconText: { color: C.silver, fontSize: 13, fontWeight: "700" },
  workspaceDetails: { flex: 1 },
  workspaceTitle: { color: C.text, fontSize: 12, fontWeight: "600", marginBottom: 3 },
  workspaceSub: { color: C.muted, fontSize: 10 },
  activeLabel: { color: C.cyan, fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  tabPanel: { minHeight: 420 },
  reminderRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13, marginBottom: 9 },
  reminderDetails: { flex: 1 },
  reminderStatus: { color: C.cyan, fontSize: 8, fontWeight: "700", letterSpacing: 1.1, marginTop: 5 },
  reminderDone: { color: C.muted, textDecorationLine: "line-through" },
  reminderActions: { alignItems: "flex-end", gap: 8, marginLeft: 8 },
  reminderAction: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7, backgroundColor: C.surface2 },
  reminderActionText: { color: C.cyan, fontSize: 10, fontWeight: "700" },
  reminderDismissText: { color: C.muted, fontSize: 10, fontWeight: "600" },
  reminderFootnote: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 6, marginBottom: 14 },
  projectComposer: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 22 },
  projectDescriptionInput: { minHeight: 76, color: C.text, fontSize: 12, lineHeight: 18, backgroundColor: C.surface2, borderRadius: 9, padding: 12, marginBottom: 10 },
  projectCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13, marginBottom: 10 },
  projectStatus: { color: C.cyan, fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  projectStatusComplete: { color: C.success },
  projectDeadline: { color: C.silver, fontSize: 9, fontWeight: "600", letterSpacing: 0.7, marginTop: 10 },
  noteComposer: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 22 },
  noteContentInput: { minHeight: 110, color: C.text, fontSize: 13, lineHeight: 20, backgroundColor: C.surface2, borderRadius: 9, padding: 12, marginBottom: 10 },
  noteCancel: { alignSelf: "center", padding: 10 },
  noteToolbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  noteToggle: { color: C.cyan, fontSize: 10, fontWeight: "600" },
  noteCard: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13, marginBottom: 10 },
  noteHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  noteTitle: { color: C.text, fontSize: 13, fontWeight: "600", flex: 1 },
  notePinned: { color: C.cyan, fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  notePreview: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 8 },
  noteActions: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 },
  eventComposer: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 24 },
  eventInput: { color: C.text, fontSize: 13, backgroundColor: C.surface2, borderRadius: 9, paddingHorizontal: 11, paddingVertical: 11, marginBottom: 10 },
  formLabel: { color: C.silver, fontSize: 8, letterSpacing: 1.1, fontWeight: "700", marginBottom: 7 },
  timeRow: { flexDirection: "row", gap: 10 },
  timeField: { flex: 1 },
  eventButton: { minHeight: 43, backgroundColor: C.cyan, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 4 },
  eventButtonText: { color: C.bg, fontSize: 12, fontWeight: "700" },
  eventRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginBottom: 9 },
  eventDateBlock: { width: 42, alignItems: "center", justifyContent: "center", marginRight: 12 },
  eventDay: { color: C.text, fontSize: 19, fontWeight: "600" },
  eventMonth: { color: C.cyan, fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  eventDetails: { flex: 1 },
  eventName: { color: C.text, fontSize: 13, fontWeight: "600", marginBottom: 4 },
  eventTime: { color: C.muted, fontSize: 10 },
  projectPicker: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginBottom: 16 },
  projectChip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 18, paddingHorizontal: 11, paddingVertical: 7 },
  projectChipActive: { borderColor: C.cyan, backgroundColor: "#14262A" },
  projectChipText: { color: C.muted, fontSize: 10, fontWeight: "600" },
  projectChipTextActive: { color: C.cyan },
  projectProgress: { marginTop: 12 },
  projectProgressTrack: { height: 4, borderRadius: 2, backgroundColor: C.surface2, overflow: "hidden" },
  projectProgressFill: { height: 4, borderRadius: 2, backgroundColor: C.cyan },
  projectProgressText: { color: C.muted, fontSize: 9, marginTop: 6 },
  taskEditor: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 16 },
  taskComposer: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingLeft: 14, paddingRight: 6, minHeight: 52, marginBottom: 16 },
  taskInput: { flex: 1, color: C.text, fontSize: 13, paddingVertical: 12 },
  taskAdd: { width: 38, height: 38, borderRadius: 10, backgroundColor: C.cyan, alignItems: "center", justifyContent: "center" },
  taskAddText: { color: C.bg, fontSize: 24, lineHeight: 27 },
  taskRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 13, marginBottom: 9 },
  taskCheck: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: C.silver, alignItems: "center", justifyContent: "center", marginRight: 12 },
  taskCheckDone: { backgroundColor: C.cyan, borderColor: C.cyan },
  taskCheckText: { color: C.bg, fontSize: 14, fontWeight: "700" },
  taskBody: { flex: 1 },
  taskName: { color: C.text, fontSize: 13, fontWeight: "600", marginBottom: 4 },
  taskNameDone: { color: C.muted, textDecorationLine: "line-through" },
  taskStatus: { color: C.muted, fontSize: 8, letterSpacing: 1.2, fontWeight: "700" },
  taskDelete: { paddingHorizontal: 7, paddingVertical: 2 },
  taskDeleteText: { color: C.muted, fontSize: 22 },
  tabTitle: { color: C.text, fontSize: 30, fontWeight: "600", letterSpacing: -0.8, marginBottom: 8 },
  tabCopy: { color: C.muted, fontSize: 13, lineHeight: 20, marginBottom: 28 },
  aiPanel: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 22, alignItems: "center", marginTop: 12 },
  aiOrb: { width: 52, height: 52, lineHeight: 52, textAlign: "center", borderRadius: 18, overflow: "hidden", color: C.cyan, backgroundColor: C.surface2, fontSize: 23, fontWeight: "300", marginBottom: 18 },
  accountEmail: { color: C.muted, fontSize: 11, marginBottom: 16 },
  bottomNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-around", backgroundColor: "#14191E", borderWidth: 1, borderColor: "#293139", borderRadius: 18, paddingHorizontal: 5, paddingTop: 7, paddingBottom: 7, minHeight: 67, shadowColor: "#000000", shadowOpacity: 0.24, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 9 },
  navItem: { alignItems: "center", justifyContent: "center", flex: 1, minHeight: 52, borderRadius: 13, gap: 4, paddingVertical: 5 },
  navItemActive: { backgroundColor: "#203138", borderWidth: 1, borderColor: "#31515A" },
  navItemPressed: { opacity: 0.72, transform: [{ scale: 0.96 }] },
  navGlyph: { color: "#87939C", fontSize: 19, lineHeight: 22, fontWeight: "500" },
  navGlyphActive: { color: C.cyan, fontWeight: "700" },
  navLabel: { color: C.muted, fontSize: 9, fontWeight: "600", letterSpacing: 0.15 },
  navLabelActive: { color: C.text, fontWeight: "700" },
  heroRule: { width: 34, height: 2, backgroundColor: C.cyan, marginBottom: 22 },
  eyebrow: { color: C.cyan, fontSize: 9, letterSpacing: 2.2, fontWeight: "700", marginBottom: 15 },
  heading: { color: C.text, fontSize: 32, lineHeight: 39, letterSpacing: -1.2, fontWeight: "600", marginBottom: 9 },
  subtitle: { color: C.muted, fontSize: 14, lineHeight: 21, marginBottom: 34 },
  fieldWrap: { marginBottom: 20 },
  label: { color: C.silver, fontSize: 10, letterSpacing: 1.5, fontWeight: "700", marginBottom: 9 },
  inputShell: { minHeight: 54, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 15, flexDirection: "row", alignItems: "center" },
  input: { flex: 1, color: C.text, fontSize: 14, paddingVertical: 14 },
  inputAction: { color: C.cyan, fontSize: 9, fontWeight: "700", letterSpacing: 1 },
  passwordHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 9 },
  link: { color: C.cyan, fontSize: 12, fontWeight: "600" },
  button: { minHeight: 53, borderRadius: 11, backgroundColor: C.cyan, alignItems: "center", justifyContent: "center", marginTop: 8, paddingHorizontal: 18, flexDirection: "row" },
  buttonText: { color: C.bg, fontSize: 14, fontWeight: "700", letterSpacing: 0.2 },
  secondaryButton: { backgroundColor: C.surface, borderWidth: 1, borderColor: C.line },
  secondaryButtonText: { color: C.silver },
  switchRow: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 25 },
  switchText: { color: C.muted, fontSize: 12 },
  helper: { color: C.muted, fontSize: 11, marginTop: -10, marginBottom: 13 },
  infoCard: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 18, marginBottom: 16 },
  infoTitle: { color: C.text, fontSize: 15, fontWeight: "600", marginBottom: 8 },
  infoCopy: { color: C.muted, fontSize: 12, lineHeight: 19 },
  error: { color: C.danger, fontSize: 12, lineHeight: 18, marginTop: 16 },
  notice: { color: C.success, fontSize: 12, lineHeight: 18, marginTop: 16 },
  footer: { marginTop: 55, alignItems: "center" },
  footerLine: { height: 1, backgroundColor: C.line, width: "100%", marginBottom: 14 },
  footerText: { color: "#68737C", fontSize: 8, letterSpacing: 1.8 },
  homeCard: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 20, marginBottom: 24 },
  cardEyebrow: { color: C.cyan, fontSize: 9, letterSpacing: 1.7, fontWeight: "700", marginBottom: 12 },
  cardTitle: { color: C.text, fontSize: 19, fontWeight: "600", marginBottom: 9 },
  cardCopy: { color: C.muted, fontSize: 12, lineHeight: 19 }
});