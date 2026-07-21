import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: () => {
    if (!localStorage.getItem("access")) throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
