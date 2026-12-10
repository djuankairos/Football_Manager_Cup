import { Dashboard } from "@/components/dashboard";
import { hasValidSession } from "@/lib/server/session";

export default async function HomePage() {
  const authenticated = await hasValidSession();
  return <Dashboard initialUnlocked={authenticated} />;
}
