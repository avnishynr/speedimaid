import Link from "next/link";

export function SiteLogo({
  dark = false,
  href = "/",
  size = "md",
}: {
  dark?: boolean;
  href?: string;
  size?: "sm" | "md" | "lg";
}) {
  const widthClass =
    size === "lg" ? "w-64" : size === "sm" ? "w-40" : "w-52";

  return (
    <Link className="inline-flex items-center" href={href}>
      <img
        alt="SpeedyMaids"
        className={`${widthClass} max-w-full object-contain ${
          dark ? "rounded bg-white px-3 py-2" : ""
        }`}
        src="/speedymaids-logo.jpg"
      />
    </Link>
  );
}
