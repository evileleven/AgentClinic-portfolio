import type { Child } from 'hono/jsx'

type MainProps = {
  children: Child
}

export function Main({ children }: MainProps) {
  return <main id="main-content" tabindex={-1}>{children}</main>
}
