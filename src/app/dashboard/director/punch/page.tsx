import { redirect } from "next/navigation";

export default function DirectorPunchRedirectPage() {
  redirect("/dashboard/director/geofence");
}
