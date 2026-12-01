import {
  ArrowRightIcon,
  BadgeCheckIcon,
  InboxIcon,
  ShieldCheckIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  UserPlusIcon,
  UsersIcon,
  WifiIcon,
} from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";

import { can } from "@/constants/rbac";
import { formatDateTime, formatTimeAgo } from "@/lib/date";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth/admin";
import {
  getDashboardStats,
  getRecentMessages,
  getRecentUsers,
  getSignupsByDay,
  SIGNUP_CHART_DAYS,
} from "@/services/dashboard";
import { getAdminByEmail } from "@/services/admin";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Overview of users, admins, sessions and contact messages.",
};

function percent(part: number, whole: number) {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

function greeting() {
  const hour = Number(formatDateTime(new Date(), "H"));
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function AdminDashboardPage() {
  const session = await requireAdmin();
  const canUsers = can(session, "users.view");
  const canMessages = can(session, "messages.view");
  const canAdmins = can(session, "admins.view");

  const [admin, stats, signups, recentUsers, recentMessages] =
    await Promise.all([
      getAdminByEmail(session.email),
      getDashboardStats(),
      canUsers ? getSignupsByDay() : [],
      canUsers ? getRecentUsers() : [],
      canMessages ? getRecentMessages() : [],
    ]);

  const { users, admins, messages, activeUsers } = stats;
  const weekDelta = users.thisWeek - users.lastWeek;
  const verifiedPct = percent(users.verified, users.total);
  const maxSignups = Math.max(1, ...signups.map((d) => d.value));
  const signupTotal = signups.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {greeting()}, {admin?.name ?? session.email}
          </h1>
          <p className="text-muted-foreground text-sm">
            Here&apos;s what&apos;s happening across your app today.
          </p>
        </div>
        <p className="text-muted-foreground text-sm">
          {formatDateTime(new Date(), "EEEE, dd MMM yyyy")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {canUsers && (
          <>
            <StatCard
              href="/admin/users"
              icon={UsersIcon}
              label="Total users"
              value={users.total}
              footer={
                <span
                  className={cn(
                    "flex items-center gap-1",
                    weekDelta > 0 && "text-emerald-600 dark:text-emerald-400",
                    weekDelta < 0 && "text-destructive",
                  )}
                >
                  {weekDelta >= 0 ? (
                    <TrendingUpIcon className="size-3.5" />
                  ) : (
                    <TrendingDownIcon className="size-3.5" />
                  )}
                  {users.thisWeek} new this week
                  <span className="text-muted-foreground">
                    ({weekDelta >= 0 ? "+" : ""}
                    {weekDelta} vs last)
                  </span>
                </span>
              }
            />
            <StatCard
              href="/admin/users"
              icon={BadgeCheckIcon}
              label="Verified users"
              value={`${verifiedPct}%`}
              footer={
                <div className="w-full space-y-1.5">
                  <Progress value={verifiedPct} className="h-1.5" />
                  <span>
                    {users.verified} of {users.total} verified
                  </span>
                </div>
              }
            />
            <StatCard
              icon={WifiIcon}
              label="Signed-in users"
              value={activeUsers}
              footer={<span>Users with an unexpired session</span>}
            />
          </>
        )}
        {canMessages && (
          <StatCard
            href="/admin/messages"
            icon={InboxIcon}
            label="Unread messages"
            value={messages.unread}
            highlight={messages.unread > 0}
            footer={<span>{messages.total} messages total</span>}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {canUsers && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Sign-ups</CardTitle>
              <CardDescription>
                {signupTotal} new users in the last {SIGNUP_CHART_DAYS} days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex h-48 items-end gap-1.5">
                {signups.map((d) => (
                  <Tooltip key={d.day}>
                    <TooltipTrigger asChild>
                      <div className="group flex h-full flex-1 flex-col justify-end">
                        <div
                          className={cn(
                            "bg-primary/80 group-hover:bg-primary min-h-1 rounded-t-sm transition-colors",
                            d.value === 0 &&
                              "bg-muted group-hover:bg-muted-foreground/30",
                          )}
                          style={{ height: `${(d.value / maxSignups) * 100}%` }}
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      {d.label}: {d.value} sign-up
                      {d.value === 1 ? "" : "s"}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
              <div className="text-muted-foreground mt-2 flex justify-between text-xs">
                <span>{signups[0]?.label}</span>
                <span>Today</span>
              </div>
            </CardContent>
          </Card>
        )}

        {canAdmins && (
          <Card>
            <CardHeader>
              <CardTitle>Team</CardTitle>
              <CardDescription>Admin accounts and security</CardDescription>
              <CardAction>
                <ShieldCheckIcon className="text-muted-foreground size-5" />
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <div className="text-3xl font-semibold tabular-nums">
                  {admins.total}
                </div>
                <p className="text-muted-foreground text-sm">Admins</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span>2FA enabled</span>
                  <span className="tabular-nums">
                    {admins.withTotp}/{admins.total}
                  </span>
                </div>
                <Progress value={percent(admins.withTotp, admins.total)} />
                {admins.withTotp < admins.total && (
                  <p className="text-muted-foreground text-xs">
                    Admins without 2FA can enable it from their user menu.
                  </p>
                )}
              </div>
            </CardContent>
            <CardFooter className="mt-auto">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/admin/admins">
                  Manage admins <ArrowRightIcon />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {canUsers && (
          <Card>
            <CardHeader>
              <CardTitle>Newest users</CardTitle>
              <CardDescription>Latest sign-ups</CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/users">
                    View all <ArrowRightIcon />
                  </Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {recentUsers.length === 0 ? (
                <EmptyState icon={UserPlusIcon} text="No users yet." />
              ) : (
                <ul className="divide-y">
                  {recentUsers.map((user) => (
                    <li
                      key={user.id}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <Avatar>
                        {user.image && (
                          <AvatarImage src={user.image} alt={user.name ?? ""} />
                        )}
                        <AvatarFallback>
                          {(user.name ?? user.email).charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {user.name ?? "—"}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {user.email}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {user.emailVerified ? (
                          <Badge variant="secondary">Verified</Badge>
                        ) : (
                          <Badge variant="outline">Unverified</Badge>
                        )}
                        <span
                          className="text-muted-foreground text-xs"
                          title={formatDateTime(user.createdAt)}
                        >
                          {formatTimeAgo(user.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {canMessages && (
          <Card>
            <CardHeader>
              <CardTitle>Recent messages</CardTitle>
              <CardDescription>From the contact form</CardDescription>
              <CardAction>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/admin/messages">
                    View all <ArrowRightIcon />
                  </Link>
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {recentMessages.length === 0 ? (
                <EmptyState icon={InboxIcon} text="No messages yet." />
              ) : (
                <ul className="divide-y">
                  {recentMessages.map((msg) => (
                    <li
                      key={msg.id}
                      className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          msg.status === "new"
                            ? "bg-primary"
                            : "bg-transparent",
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "truncate text-sm",
                            msg.status === "new" && "font-semibold",
                          )}
                        >
                          {msg.subject}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {msg.name}
                        </p>
                      </div>
                      <span
                        className="text-muted-foreground shrink-0 text-xs"
                        title={formatDateTime(msg.createdAt)}
                      >
                        {formatTimeAgo(msg.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function StatCard({
  href,
  icon: Icon,
  label,
  value,
  footer,
  highlight,
}: {
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  footer: React.ReactNode;
  highlight?: boolean;
}) {
  const card = (
    <Card
      className={cn(
        "h-full gap-3",
        href && "hover:border-foreground/20 transition-colors",
      )}
    >
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
        <CardAction>
          <div
            className={cn(
              "bg-muted text-muted-foreground grid size-9 place-items-center rounded-lg",
              highlight && "bg-primary text-primary-foreground",
            )}
          >
            <Icon className="size-4" />
          </div>
        </CardAction>
      </CardHeader>
      <CardFooter className="text-muted-foreground mt-auto text-xs">
        {footer}
      </CardFooter>
    </Card>
  );

  return href ? (
    <Link href={href} className="rounded-xl">
      {card}
    </Link>
  ) : (
    card
  );
}

function EmptyState({
  icon: Icon,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  text: string;
}) {
  return (
    <div className="text-muted-foreground flex flex-col items-center gap-2 py-8 text-sm">
      <Icon className="size-6" />
      {text}
    </div>
  );
}
