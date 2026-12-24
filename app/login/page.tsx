import { redirect } from "next/navigation";
import LoginForm from "@/components/login/login-form";
import { isAuthenticated } from "@/lib/auth-server";

export const metadata = { title: "Logowanie | Student Portal" };

export default async function LoginPage() {
  if (await isAuthenticated()) redirect("/");
  return <LoginForm />;
}
