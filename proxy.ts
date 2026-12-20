import { clerkMiddleware } from "@clerk/nextjs/server"

/** Auth is checked where the data is read: pages, Server Functions and route handlers. */
export default clerkMiddleware({ signInUrl: "/sign-in", signUpUrl: "/sign-in" })

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}
