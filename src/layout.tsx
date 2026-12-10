import type { Child } from 'hono/jsx'
import { Header } from './header'
import { Main } from './main'
import { Footer } from './footer'

type LayoutProps = {
  children: Child
  title: string
}

export function Layout({ children, title }: LayoutProps) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="stylesheet" href="/pico.css" />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <a class="skip-link" href="#main-content">Skip to main content</a>
        <Header />
        <Main>{children}</Main>
        <Footer />
      </body>
    </html>
  )
}
