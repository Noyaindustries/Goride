import { userAvatarHue, userInitials } from "@/lib/user-avatar";

type UserAvatarProps = {
  name: string;
  seed?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const SIZE_CLASS = {
  sm: "user-avatar--sm",
  md: "user-avatar--md",
  lg: "user-avatar--lg",
} as const;

export function UserAvatar({ name, seed, size = "md", className = "" }: UserAvatarProps) {
  const initials = userInitials(name);
  const hue = userAvatarHue(seed ?? name);

  return (
    <span
      className={`user-avatar ${SIZE_CLASS[size]} ${className}`.trim()}
      style={{ backgroundColor: `hsl(${hue} 42% 42%)` }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
