import "./style.css";
export const metadata = {
  title: "Warkop Mandiri · Supplier Kopi",
  icons: { icon: "/studio/coffee-beans.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
