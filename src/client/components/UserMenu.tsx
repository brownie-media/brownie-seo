import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  LogOut,
  Settings,
  User,
} from "lucide-react";
import { organizationContextQueryOptions } from "@/client/features/team/organizationQueries";
import { switchOrganization } from "@/serverFunctions/organization";
import { clearLastProjectId } from "@/client/lib/active-project";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import { signOutAndRedirect, useSession } from "@/lib/auth-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/client/components/ui/dropdown-menu";

function initialsOf(name: string, email: string) {
  const words = (name || email).trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?")[0];
  return letters.toUpperCase();
}

export function Avatar({
  image,
  name,
  email,
  className,
}: {
  image?: string | null;
  name: string;
  email: string;
  className: string;
}) {
  return image ? (
    <img
      src={image}
      alt=""
      className={`${className} rounded-full object-cover ring-1 ring-border`}
    />
  ) : (
    <span
      className={`${className} flex items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground`}
    >
      {initialsOf(name, email)}
    </span>
  );
}

// Brownie house account menu (same as the Client Portal): avatar + chevron at
// the top right; name, email, Edit Profile, Sign Out.
export function UserMenu() {
  const { data: session } = useSession();
  const user = session?.user;
  const [isSwitching, setIsSwitching] = useState(false);
  const orgContextQuery = useQuery({
    ...organizationContextQueryOptions(),
    enabled: Boolean(user),
  });
  const organizations = orgContextQuery.data?.organizations ?? [];
  const activeOrganizationId = orgContextQuery.data?.organizationId;

  if (!user) return null;

  async function handleSwitchOrganization(organizationId: string) {
    if (isSwitching || organizationId === activeOrganizationId) return;
    setIsSwitching(true);
    try {
      await switchOrganization({ data: { organizationId } });
      // The remembered project belongs to the old workspace; without this,
      // "/" would open it before the access check bounces back.
      clearLastProjectId();
      window.location.assign("/");
    } catch (error) {
      toast.error(getStandardErrorMessage(error));
      setIsSwitching(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Open account menu"
        className="flex items-center gap-1.5 rounded-full py-0.5 pr-1.5 pl-0.5 hover:bg-muted"
      >
        <Avatar
          image={user.image}
          name={user.name}
          email={user.email}
          className="size-8 text-xs md:size-7 md:text-[11px]"
        />
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem render={<Link to="/profile" />}>
          <div className="min-w-0" data-ph-mask>
            <div className="line-clamp-2 text-sm font-semibold">
              {user.name}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {user.email}
            </div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {organizations.length > 1 ? (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center gap-1.5">
                <ArrowLeftRight className="size-3" />
                Organization
              </DropdownMenuLabel>
              {organizations.map((organization) => (
                <DropdownMenuItem
                  key={organization.organizationId}
                  disabled={isSwitching}
                  onClick={() =>
                    void handleSwitchOrganization(organization.organizationId)
                  }
                >
                  <span className="truncate">
                    {organization.organizationName}
                  </span>
                  {organization.organizationId === activeOrganizationId ? (
                    <Check className="ml-auto size-4" />
                  ) : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem render={<Link to="/profile" />}>
          <User className="size-4" />
          Edit Profile
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/settings" />}>
          <Settings className="size-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOutAndRedirect()}>
          <LogOut className="size-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
