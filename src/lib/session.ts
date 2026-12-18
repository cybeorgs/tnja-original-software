// A login lasts 24 hours (the server's token lifetime). When it ends, people go back to the login page.

/** When the login token stops working, in milliseconds since 1970, or null if the token can't be read. */
export function tokenExpiresAt(token: string): number | null {
  try {
    const exp = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export const isTokenExpired = (token: string) => {
  const expiresAt = tokenExpiresAt(token);
  return expiresAt !== null && expiresAt <= Date.now();
};

let ending = false;

/** Clears the login (keeping the remembered login ID, as Log out does) and opens the login page with a notice. */
export function endSession() {
  if (ending) return;
  ending = true;
  const rememberedIdentifier = localStorage.getItem("rememberedIdentifier");
  localStorage.clear();
  if (rememberedIdentifier) localStorage.setItem("rememberedIdentifier", rememberedIdentifier);
  window.location.assign("/login?expired=1");
}
