import { useLayoutEffect, useSyncExternalStore } from "react";
import { useClerk, useSession, useUser } from "@clerk/react";
import ClerkAuthPage from "./Components/Pages/ClerkAuthPage";
import { useLocation } from "react-router-dom";
import { ClerkAccountContext } from "./clerkAccount";
import { getClerkStorageId, setClerkStorageId, subscribeClerkStorage } from "./clerkStorage";

export default function ClerkAccountGate({ children }) {
  const { pathname } = useLocation();
  const { isLoaded, isSignedIn, user } = useUser();
  const { session } = useSession();
  const { signOut } = useClerk();
  const userId = isSignedIn && user ? user.id : null;
  const storageId = useSyncExternalStore(subscribeClerkStorage, getClerkStorageId);

  useLayoutEffect(() => {
    setClerkStorageId(userId);
    return () => setClerkStorageId(null);
  }, [userId]);

  if (!isLoaded && (pathname === "/login" || pathname === "/register")) {
    return <ClerkAuthPage register={pathname === "/register"} loading />;
  }

  if (!isLoaded || storageId !== userId) {
    return <main className="sw-page" role="status">Loading your account…</main>;
  }

  const email = user?.primaryEmailAddress?.emailAddress || "";
  const profile = user ? {
    id: user.id,
    name: user.fullName || user.username || email || "SpendWise member",
    email,
    phone: user.primaryPhoneNumber?.phoneNumber || "",
    createdAt: user.createdAt,
  } : null;

  return (
    <ClerkAccountContext.Provider value={{ profile, signOut, sessionStartedAt: session?.createdAt }}>
      <div key={userId ?? "signed-out"}>{children}</div>
    </ClerkAccountContext.Provider>
  );
}
