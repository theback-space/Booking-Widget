export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      <header className="w-full border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-center px-4">
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            Book Your Appointment
          </h1>
        </div>
      </header>
      <main className="w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
      <footer className="w-full border-t bg-white/60 py-4 text-center text-xs text-gray-400">
        Powered by your wellness team
      </footer>
    </div>
  );
}
