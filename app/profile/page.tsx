import type { Metadata } from "next";
import { ProfileView } from "../components/ProfileView";

export const metadata: Metadata = {
  title: "Profile",
  description:
    "One child, one set of allergies, one diet — the rules every Lunchly check follows.",
};

export default function ProfilePage() {
  return <ProfileView />;
}
