import { Bell } from "lucide-react";
import NotificationsList from "../components/NotificationsList";

export default function NotificationsPage() {
  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Bell size={28} className="text-primary" />
        <div>
          <h2 className="text-xl font-bold">Mes notifications</h2>
          <p className="text-sm text-base-content/60">
            Alertes et informations qui vous concernent
          </p>
        </div>
      </div>
      <NotificationsList />
    </div>
  );
}
