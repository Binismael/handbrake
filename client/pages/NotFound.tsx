import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/handbrake/Logo";

export default function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="grid-lines flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <LogoMark className="h-10 w-12" />
      <p className="mt-8 font-mono text-[13px] text-hold">404 · {pathname}</p>
      <h1 className="mt-3 text-4xl font-semibold text-bone">Nothing parked here.</h1>
      <p className="mt-3 max-w-sm text-muted-foreground">
        This route does not exist. Head back to safer ground.
      </p>
      <Button asChild variant="outline" className="mt-8">
        <Link to="/">
          <ArrowLeft />
          Back to home
        </Link>
      </Button>
    </div>
  );
}
