import { readFileSync, writeFileSync } from "node:fs"
// Each deployment has a distinct SW byte sequence; updates need no polling endpoint.
const file = new URL("../public/sw.js",import.meta.url)
const version = process.env.VERCEL_GIT_COMMIT_SHA
if (version && /^[a-f0-9]{7,64}$/i.test(version)) {
  const script=readFileSync(file,"utf8").replace(/^\/\/ release:.*\n/m,"")
  writeFileSync(file,"// release: "+version+"\n"+script)
}
