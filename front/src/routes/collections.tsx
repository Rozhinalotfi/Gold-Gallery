import { createFileRoute, Outlet } from "@tanstack/react-router";

// Layout route for /collections. It renders the matched child route via
// <Outlet/> — either the all-products index (collections.index.tsx) or a
// specific category page (collections.$category.tsx).
//
// This <Outlet/> is the fix for the category-filtering bug: previously this
// route's component rendered the all-products page directly with no <Outlet/>,
// so the nested /collections/$category route could never mount and category
// links fell back to the unfiltered parent page.
export const Route = createFileRoute("/collections")({
  component: () => <Outlet />,
});
