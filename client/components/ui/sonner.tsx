import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => (
  <Sonner
    theme="dark"
    position="top-right"
    offset={{ top: 76, right: 24 }}
    mobileOffset={{ top: 72 }}
    className="toaster group"
    toastOptions={{
      classNames: {
        toast:
          "group toast group-[.toaster]:bg-popover group-[.toaster]:text-bone group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:rounded-lg group-[.toaster]:shadow-2xl group-[.toaster]:font-sans",
        title: "group-[.toast]:font-medium",
        description:
          "group-[.toast]:text-muted-foreground group-[.toast]:text-[13px]",
        actionButton: "group-[.toast]:bg-brake group-[.toast]:text-obsidian",
        cancelButton:
          "group-[.toast]:bg-graphite group-[.toast]:text-muted-foreground",
        success: "group-[.toaster]:[&_[data-icon]]:text-brake",
        warning: "group-[.toaster]:[&_[data-icon]]:text-hold",
        error: "group-[.toaster]:[&_[data-icon]]:text-danger",
        info: "group-[.toaster]:[&_[data-icon]]:text-bone",
      },
    }}
    {...props}
  />
);

export { Toaster };
