# Hybrid — musculação + corrida

App web instalável (PWA) com treino do dia, plano de 16 semanas até a meia maratona, corrida com GPS, cardápio diário, coach com IA (Gemini) e notificações diárias.

- Frontend: GitHub Pages (esta pasta)
- Backend: Supabase (Auth, Postgres com RLS, Edge Functions `coach` e `daily-push`, pg_cron)
- Fotos dos exercícios: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (domínio público)

Configuração: `js/config.js` (URL e anon key do Supabase), `supabase/schema.sql`, `supabase/cron.sql`.
