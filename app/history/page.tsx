import type { Metadata } from "next";
import { HistoryView } from "../components/HistoryView";

export const metadata: Metadata = {
  title: "History",
  description: "Every lunchbox check, the score, and what actually came home.",
};

export default function HistoryPage() {
  return <HistoryView />;
}
