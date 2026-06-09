import { Metadata } from "next";
import { LoginForm } from "../../features/auth/components/LoginForm";
import { ThemeToggle } from "../../components/ThemeToggle";

export const metadata: Metadata = {
  title: "Login - POS Service",
  description: "Log in to access your POS merchant dashboard.",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 relative bg-background transition-theme">
      {/* Theme Toggle Positioned Top-Right */}
      <div className="absolute top-6 right-6 z-10">
        <ThemeToggle />
      </div>

      {/* Decorative layout elements for high quality feel */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--color-secondary),_transparent_50%)] pointer-events-none opacity-40" />

      <div className="w-full flex justify-center z-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <LoginForm />
      </div>
    </main>
  );
}
