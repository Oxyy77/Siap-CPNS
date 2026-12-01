import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export const metadata = {
  title: "Masuk atau Daftar",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string }>;
}) {
  const session = await getSession();
  const params = await searchParams;
  if (session) {
    redirect(params.next || "/dashboard");
  }

  return (
    <LoginForm
      initialMode={params.mode === "register" ? "register" : "login"}
      nextPath={params.next || "/dashboard"}
    />
  );
}
