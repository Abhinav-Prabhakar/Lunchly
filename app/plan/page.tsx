import type { Metadata } from "next";
import { PlanView } from "../components/PlanView";

export const metadata: Metadata = {
  title: "The week",
  description:
    "Five school lunches, one shopping list, built around the child and what actually came home.",
};

export default function PlanPage() {
  return <PlanView />;
}
