<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Villa experience architecture
- Keep calendar rules and district data in pure TypeScript, separate from the Three.js drawing layer, so Lima-time rules can be tested independently.
- Mount the isometric experience on the client-only index route; browser audio and canvas textures initialize only after mount.
- Persist journey progress through server-issued 256-bit bearer capabilities stored in this browser; hash capabilities in the database and validate them before any privileged read or write, avoiding account registration.
- Exploration is an isolated client-only preview of narrative content; never call production discovery writes from exploration.
- Project 3D positions into one DOM label overlay rather than Drei Html roots, avoiding React 19 synchronous-root unmount errors during scene updates.
- Update camera view and projection matrices before projecting every entrance, district and feet label; suppress labels under protected interface regions so zoom never detaches or obscures them. Development labels expose projectedX/projectedY data for verification.
- Customize Maia through a cloned imported character rig and a separate textured garment module; retain the source model and switch existing idle/walk clips without per-frame React state.
