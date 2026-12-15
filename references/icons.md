# Icons

Every tile carries one outline icon. Use the same icon for the same kind of thing across a
diagram, and prefer a generic icon over a vendor logo: the label says which product it is.

- **Widget mode** uses the Tabler outline webfont, which widget hosts commonly load:
  `<i class="ti ti-server" style="font-size:22px" aria-hidden="true"></i>`. Outline icons
  only; `-filled` names do not render. A name not in the table below may still exist, but
  the validator warns so you check it renders.
- **File mode** uses the inline SVG symbols in `assets/file-template.html`
  (`<use href="#i-server">`), so the file works offline and needs no CDN. They are simple
  24x24 outline drawings made for this skill in the same style (2px stroke, round ends).

All Tabler names below were checked against Tabler Icons 3.58.0.

| Use it for | File mode symbol | Widget mode class |
|---|---|---|
| A person, a customer | `i-user` | `ti-user` |
| A team, many users | `i-users` | `ti-users` |
| A web app or page | `i-browser` | `ti-browser` |
| A mobile app | `i-mobile` | `ti-device-mobile` |
| A desktop app, an admin screen | `i-desktop` | `ti-device-desktop` |
| A backend service, a server | `i-server` | `ti-server` |
| An API, a gateway, an SDK | `i-api` | `ti-braces` |
| A serverless function | `i-function` | `ti-lambda` |
| A container, a package, an image | `i-container` | `ti-box` |
| A worker, a job runner | `i-worker` | `ti-cpu` |
| A scheduler, cron | `i-scheduler` | `ti-clock` |
| A queue, a stream, a topic | `i-queue` | `ti-stack-2` |
| A database | `i-database` | `ti-database` |
| Object or file storage | `i-bucket` | `ti-bucket` |
| A cache | `i-cache` | `ti-bolt` |
| Secrets, a vault | `i-secret` | `ti-lock` |
| Keys, identity, sign-in | `i-key` | `ti-key` |
| Email | `i-mail` | `ti-mail` |
| SMS, chat, messages | `i-message` | `ti-message` |
| DNS, the internet, a CDN | `i-globe` | `ti-world` |
| A load balancer | `i-balancer` | `ti-arrows-split-2` |
| A firewall, WAF, security | `i-firewall` | `ti-shield` |
| Payments | `i-payment` | `ti-credit-card` |
| Monitoring, metrics, logs | `i-monitor` | `ti-chart-line` |
| An outside cloud service | `i-cloud` | `ti-cloud` |
| CI/CD, a repository | `i-ci` | `ti-git-branch` |
| Search, an index | `i-search` | `ti-search` |
| A file, a document, a report | `i-file` | `ti-file` |
| Notifications | `i-bell` | `ti-bell` |
| Routing, a network link, a VPN | `i-route` | `ti-route` |
| A shop, a cart, checkout | `i-cart` | `ti-shopping-cart` |

When nothing fits, use the closest generic icon (`i-server` / `ti-server` for a service,
`i-cloud` / `ti-cloud` for anything outside) rather than drawing a new one inline.
