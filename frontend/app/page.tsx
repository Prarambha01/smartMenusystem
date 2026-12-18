import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Dine<span className="text-orange-600">Flow</span>
        </h1>

        <p className="mt-3 text-gray-500">
          Welcome to DineFlow. Please login or create an account to continue.
        </p>

        <div className="mt-8 flex flex-col gap-4">
          <Link
            href="/login"
            className="rounded-lg bg-orange-600 px-6 py-3 font-medium text-white transition hover:bg-orange-700"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Sign up
          </Link>
        </div>
      </div>
    </main>
  );
}