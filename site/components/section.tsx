import {ArrowRight} from "lucide-react";
import {cn} from "cn";
import type {ComponentProps, ReactNode} from "react";
import {Link} from "@/i18n/navigation";
import {buttonVariants} from "./ui/button";

export const container = "mx-auto w-full max-w-300 px-5 sm:px-8";

/** A band of the page. In a dark one, every component inside uses its dark colours. */
export function Section({
  tone = "light",
  className,
  children,
}: {
  tone?: "light" | "white" | "dark";
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "text-foreground",
        tone === "white" && "bg-card",
        tone === "dark" && "dark glow bg-night",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** The large title of a section, with a sentence under it. */
export function SectionTitle({
  title,
  text,
  className,
}: {
  title: ReactNode;
  text?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <h2 className="headline text-[clamp(2.1rem,4.6vw,3.6rem)]">{title}</h2>
      {text && (
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
          {text}
        </p>
      )}
    </div>
  );
}

/** A link that looks like a button, with an arrow that moves. */
export function ArrowLink({
  variant = "link",
  size,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: "default" | "outline" | "link";
  size?: "default" | "sm" | "lg";
}) {
  return (
    <Link
      className={cn(
        buttonVariants({variant, size}),
        "group/arrow",
        variant === "link" && "h-auto px-0 text-[15px]",
        className,
      )}
      {...props}
    >
      {children}
      <ArrowRight
        className="transition-transform duration-300 group-hover/arrow:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
