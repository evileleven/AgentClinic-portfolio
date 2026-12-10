import type { Child } from 'hono/jsx'
import { Header } from './header'
import { Main } from './main'
import { Footer } from './footer'

type LayoutProps = {
  children: Child
}

export function Layout({ children }: LayoutProps) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>AgentClinic</title>
        <link rel="stylesheet" href="/pico.css" />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <Header />
        <Main>{children}</Main>
        <Footer />
      </body>
    </html>
  )
}
