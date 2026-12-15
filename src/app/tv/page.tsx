import type { Metadata } from "next";
import { TvScreen } from "@/components/tv";

export const metadata: Metadata = {
  title: "WayVibe TV",
  description: "Cast WayVibe to your Android TV with an Apple Music–style now playing display.",
};

export default function TvPage() {
  return <TvScreen />;
}
