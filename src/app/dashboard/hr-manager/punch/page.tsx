import { redirect } from "next/navigation";

export default function HrPunchRedirectPage() {
  redirect("/dashboard/hr-manager/geofence");
}
