export function Footer() {
  return (
    <footer className="border-t mt-16 py-8 text-center text-sm text-gray-500">
      <p>TrailBE · Traces GPX trail & gravel en Belgique</p>
      <p className="mt-1">© {new Date().getFullYear()} — Données utilisateurs sous licence CC-BY-SA</p>
    </footer>
  );
}
