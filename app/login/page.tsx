import { redirect } from "next/navigation";
import LoginForm from "@/components/login-form";
import { isAuthenticated } from "@/lib/auth-server";
import "@/components/dashboard.css";
import "./login.css";

export const metadata = { title: "Logowanie | Student Portal" };

export default async function LoginPage() {
  if (await isAuthenticated()) redirect("/");
  return <LoginForm />;
}
