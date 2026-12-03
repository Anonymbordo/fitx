# FitX

Next.js application with a Supabase integration. The root route redirects to the authentication page. The project also includes dependencies for charts, animated interfaces and Anthropic API integration.

## Local development

From the repository root, install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). Configure the Supabase project for authenticated flows and supply credentials through environment variables for any integrations you intend to use.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Run ESLint |
| `npm run build` | Build the application for production |
| `npm run start` | Serve the production build |

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase, Recharts and Framer Motion.
