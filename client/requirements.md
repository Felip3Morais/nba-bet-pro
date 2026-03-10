## Packages
framer-motion | Essential for the premium page transitions, stagger animations, and layout fluidity
lucide-react | High quality vector icons for the UI

## Notes
- Tailwind Config - Ensure CSS variables are used for custom fonts if extending them, otherwise standard `font-family` CSS is applied directly.
- The `team.id` from the NBA API is a string, but the dashboard database schema `teamId` is an integer. The frontend will coerce `parseInt(team.id, 10)` before sending the POST request.
- The Dashboard DELETE endpoint requires the database `id` (serial), not the `teamId`.
