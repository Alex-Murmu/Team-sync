import type { Metadata } from "next";

import { SignupForm } from "@/modules/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create account · Team Sync",
};

export default function SignupPage() {
  return <SignupForm />;
}
