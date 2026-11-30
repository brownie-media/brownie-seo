import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/client/components/PageHeader";
import { Avatar } from "@/client/components/UserMenu";
import { Button } from "@/client/components/ui/button";
import { Card, CardContent, CardHeader } from "@/client/components/ui/card";
import { Input } from "@/client/components/ui/input";
import { Label } from "@/client/components/ui/label";
import { pageHead } from "@/client/lib/pageHead";
import { authClient, useSession } from "@/lib/auth-client";

export const Route = createFileRoute("/_app/profile")({
  head: () => pageHead("Your Profile"),
  component: ProfilePage,
});

// Shrink the chosen photo in the browser to a small square JPEG data URL, so
// the user record stores a few KB, never the original file.
async function toAvatarDataUrl(file: File) {
  const bitmap = await createImageBitmap(file);
  const size = 256;
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  canvas
    .getContext("2d")
    ?.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
  return canvas.toDataURL("image/jpeg", 0.85);
}

function ProfilePage() {
  const { data: session } = useSession();
  if (!session) return null;
  return (
    <div className="h-full overflow-auto px-4 py-4 pb-24 md:px-6 md:py-6 md:pb-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader title="Your Profile" />
        <ProfileCard
          key={session.user.id}
          name={session.user.name}
          email={session.user.email}
          phone={session.user.phone ?? ""}
          image={session.user.image ?? null}
        />
        <PasswordCard />
      </div>
    </div>
  );
}

function ProfileCard(props: {
  name: string;
  email: string;
  phone: string;
  image: string | null;
}) {
  const { refetch } = useSession();
  const [name, setName] = useState(props.name);
  const [phone, setPhone] = useState(props.phone);
  const [image, setImage] = useState(props.image);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function onPickPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setImage(await toAvatarDataUrl(file));
    } catch {
      toast.error("That file couldn't be read as an image.");
    }
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Name can't be empty.");
      return;
    }
    setSaving(true);
    const { error } = await authClient.updateUser({
      name: name.trim(),
      phone: phone.trim(),
      image,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message ?? "We couldn't save your profile.");
      return;
    }
    await refetch();
    toast.success("Profile saved.");
  }

  return (
    <Card>
      <CardHeader>
        <h2>Profile</h2>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void onSave(event)} className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar
              image={image}
              name={name}
              email={props.email}
              className="size-16 text-base"
            />
            <div className="space-y-1">
              <p className="text-sm font-medium">Profile Photo</p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInput.current?.click()}
                >
                  Upload
                </Button>
                {image ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setImage(null)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void onPickPhoto(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={120}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Phone</Label>
            <Input
              id="profile-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              maxLength={30}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">Email</Label>
            <Input id="profile-email" value={props.email} disabled />
            <p className="text-xs text-muted-foreground">
              This is also your login.
            </p>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (next.length < 8) {
      toast.error("Use at least 8 characters for the new password.");
      return;
    }
    if (next !== confirm) {
      toast.error("The new passwords don't match.");
      return;
    }
    setSaving(true);
    const { error } = await authClient.changePassword({
      currentPassword: current,
      newPassword: next,
      revokeOtherSessions: true,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message ?? "We couldn't change your password.");
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    toast.success("Password changed. Other devices are signed out.");
  }

  return (
    <Card>
      <CardHeader>
        <h2>Sign-in & Security</h2>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void onSubmit(event)} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="password-current">Current password</Label>
            <Input
              id="password-current"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password-new">New password</Label>
            <Input
              id="password-new"
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password-confirm">Confirm new password</Label>
            <Input
              id="password-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Changing…" : "Change Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
