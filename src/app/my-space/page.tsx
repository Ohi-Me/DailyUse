import type { Metadata } from "next";
import { MySpace } from "@/components/site/my-space";

export const metadata: Metadata = {
  title: "My space",
  description: "Optional: get tool suggestions based on what you use and keep files on your own device. No email or password.",
  alternates: { canonical: "/my-space" },
};

export default function MySpacePage() {
  return <MySpace />;
}
