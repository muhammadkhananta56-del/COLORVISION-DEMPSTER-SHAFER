import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/session";
import { loginAction } from "../actions";
import { Logo } from "@/components/chrome";
import { SubmitButton } from "@/components/client";

export const metadata = { title: "Login admin" };
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  if (await currentAdmin()) redirect("/admin");
  const { err } = await searchParams;
  return (
    <div className="min-h-[70vh] grid place-items-center px-4 py-12 bg-surface">
      <form action={loginAction} className="w-full max-w-sm bg-white border border-line rounded-xl p-6 grid gap-4 shadow-sm">
        <div className="bg-navy-900 rounded-lg px-4 py-3 w-fit"><Logo /></div>
        <h1 className="text-2xl font-bold">Login admin</h1>
        {err && <p role="alert" className="text-bad font-semibold text-sm">{err}</p>}
        <div><label className="label" htmlFor="username">Nama pengguna</label><input id="username" name="username" className="field" autoComplete="username" required /></div>
        <div><label className="label" htmlFor="password">Kata sandi</label><input id="password" name="password" type="password" className="field" autoComplete="current-password" required /></div>
        <SubmitButton className="btn btn-dark">Masuk</SubmitButton>
      </form>
    </div>
  );
}
