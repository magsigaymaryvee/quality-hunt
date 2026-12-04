// components/HeaderLoader.tsx
// Reads your navbar button setting (admin → Products & links) and draws the header with it. Server only.
import Header from "@/components/Header";
import { getNavButton } from "@/lib/products";

export default async function HeaderLoader() {
  return <Header button={await getNavButton()} />;
}
