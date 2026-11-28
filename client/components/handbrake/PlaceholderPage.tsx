import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { findNavItem } from "./nav";
import { MonoLabel } from "./Label";

export function PlaceholderPage() {
  const { pathname } = useLocation();
  const item = findNavItem(pathname);
  const Icon = item?.icon ?? MessageSquareText;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <MonoLabel>{pathname}</MonoLabel>
        <h2 className="mt-2 font-display text-3xl font-semibold text-bone">
          {item?.label ?? "Page"}
        </h2>
        <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{item?.description}</p>
      </div>
      <div className="grid-lines flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-12 text-center">
        <div className="mb-5 grid size-12 place-items-center rounded-xl border border-border bg-surface text-brake">
          <Icon className="size-5" strokeWidth={1.75} />
        </div>
        <h3 className="font-display text-lg font-semibold text-bone">This screen is next in line</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          The route, navigation and data boundary are in place. Keep prompting to build out the{" "}
          {item?.label.toLowerCase() ?? "page"} interface.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-6">
          <Link to="/app">
            <ArrowLeft />
            Back to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
