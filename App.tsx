import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import { authApi, type AuthUser } from "./src/api/client";
import { clearSession, readSession, saveSession } from "./src/auth/session";

type Screen = "login" | "register" | "forgot" | "reset" | "verify" | "home";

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

  function message(text: string, isError = false) {
    setNotice(isError ? "" : text);
    setError(isError ? text : "");
  }

  useEffect(() => {
    readSession().then(session => {
      if (session) {
        setUser(session.user);
        setScreen("home");
      }
    }).catch(() => undefined);
  }, []);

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
      setPassword("");
      setScreen("home");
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
      setScreen("login");
      message("You have signed out.");
    });
  }

  const Field = ({
    label, value, onChangeText, placeholder, secure = false, keyboardType = "default"
  }: {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    placeholder: string;
    secure?: boolean;
    keyboardType?: "default" | "email-address";
  }) => (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputShell}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#68737C"
          secureTextEntry={secure}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          selectionColor={C.cyan}
        />
        {secure ? (
          <Pressable onPress={() => setShowPassword(v => !v)} hitSlop={10}>
            <Text style={styles.inputAction}>{showPassword ? "HIDE" : "SHOW"}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const Button = ({
    title, onPress, secondary = false
  }: { title: string; onPress: () => void; secondary?: boolean }) => (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondaryButton,
        pressed && { opacity: 0.78 },
        busy && { opacity: 0.6 }
      ]}
    >
      {busy && !secondary ? <ActivityIndicator color={C.bg} /> : (
        <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>
      )}
    </Pressable>
  );

  const Link = ({ title, onPress }: { title: string; onPress: () => void }) => (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text style={styles.link}>{title}</Text>
    </Pressable>
  );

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
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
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
              <View style={styles.heroRule} />
              <Text style={styles.eyebrow}>PERSONAL WORKSPACE</Text>
              <Text style={styles.heading}>Welcome, {user?.displayName || "back"}.</Text>
              <Text style={styles.subtitle}>{user?.email}</Text>
              <View style={styles.homeCard}>
                <Text style={styles.cardEyebrow}>YOUR NEXT STEP</Text>
                <Text style={styles.cardTitle}>Build your day with intention.</Text>
                <Text style={styles.cardCopy}>Your account is connected. Your personal workspace and productivity tools will appear here as they are added.</Text>
              </View>
              <Button title="Sign out" onPress={signOut} secondary />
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
                  <Field label="" value={password} onChangeText={setPassword} placeholder="Enter your password" secure={!showPassword} />
                  <Button title="Sign in" onPress={signIn} />
                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>New to EYRA? </Text>
                    <Link title="Create account" onPress={() => go("register")} />
                  </View>
                </>
              ) : null}

              {screen === "register" ? (
                <>
                  <Field label="PASSWORD" value={password} onChangeText={setPassword} placeholder="At least 12 characters" secure={!showPassword} />
                  <Text style={styles.helper}>Use at least 12 characters.</Text>
                  <Button title="Create account" onPress={register} />
                  <View style={styles.switchRow}>
                    <Text style={styles.switchText}>Already registered? </Text>
                    <Link title="Sign in" onPress={() => go("login")} />
                  </View>
                </>
              ) : null}

              {screen === "forgot" ? (
                <>
                  <Button title="Send reset link" onPress={forgot} />
                  <Button title="Back to sign in" onPress={() => go("login")} secondary />
                </>
              ) : null}

              {screen === "reset" ? (
                <>
                  <Field label="NEW PASSWORD" value={password} onChangeText={setPassword} placeholder="At least 12 characters" secure={!showPassword} />
                  <Button title="Update password" onPress={reset} />
                </>
              ) : null}

              {screen === "verify" ? (
                <>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>One more step</Text>
                    <Text style={styles.infoCopy}>Open the verification email sent to {email || "your email address"} and follow its link. EYRA will verify the token and return you here when the app link is configured.</Text>
                  </View>
                  <Button title="Resend verification email" onPress={resend} />
                  <Button title="Back to sign in" onPress={() => go("login")} secondary />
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 25, paddingTop: 18, paddingBottom: 24 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: { width: 36, height: 36, borderRadius: 11, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center" },
  brandE: { color: C.silver, fontSize: 23, fontWeight: "300", letterSpacing: -2 },
  brand: { color: C.text, fontSize: 17, fontWeight: "700", letterSpacing: 3 },
  headerSpacer: { flex: 1 },
  accountTag: { color: C.muted, fontSize: 9, letterSpacing: 1.8, fontWeight: "600" },
  content: { paddingTop: 65, flex: 1 },
  homeContent: { paddingTop: 65, flex: 1 },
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