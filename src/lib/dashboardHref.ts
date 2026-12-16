/** Where a logged-in user's dashboard link goes, from the role and status saved at login. */
export const dashboardHref = (role: string | null, status: string | null) =>
  status === "REJECTED" ? "/dashboard/resubmit" : role === "MEMBER" ? "/dashboard/member" : "/dashboard/admin";

/** Where a logged-in user sees and joins events. */
export const eventsHref = (role: string | null) =>
  ["PLAYER", "COACH", "CLUB", "MEMBER"].includes(role ?? "") ? "/dashboard/member/events" : "/dashboard/admin/events";
