import type {ReactNode} from 'react'
// No checkout or checkout retries in this free release.
export function ShipsitePlanAction({ children }: { children: ReactNode }) {
 return <div className="ss-plan-action">{children}</div>
}
