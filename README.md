# IT command library

[Türkçe](README.tr.md)

A searchable library of 283 CMD and PowerShell commands for service desk work, in English and Turkish.

**Live: https://it.turabidenizturgut.xyz/?lang=en**

![Command library with the ticket note on the right](docs/command-library.png)

## What it does

- **Search by problem, not by syntax.** "print queue", "blue screen" or `0x800f081f` finds the right command. There are also ordered playbooks for common tickets.
- **Fills in the command.** Type the PC, user and domain once and every command uses them.
- **Runs anywhere.** One switch turns a local command into `Invoke-Command` for one remote PC or for a list of PCs.
- **Works when WinRM does not.** On every remote command you can switch from WinRM to an equivalent over DCOM or the tool's own remote option. A command without an equivalent says so. The third path, WMI process, runs any command as a process on the remote PC and reads the output from the `C$` share. Security software may treat it as an attack, so get approval from the security team first.
- **Writes the ticket note.** Copied commands become steps, you pick the result, and the closing message is built from them. It never states a result you did not pick.
- **Keeps data local.** PC names, user names and ticket notes stay in the browser.

## How it is built

Vanilla JavaScript modules without a build step or runtime dependencies, on a Cloudflare Worker with static assets.

| File | Purpose |
|---|---|
| `site/komutlar.js` | The commands, categories and playbooks (Turkish is the source language) |
| `site/winrmsiz.js` | Equivalents for PCs where WinRM does not answer |
| `site/en.js`, `site/dil.js` | English texts and the language switch |
| `site/mesaj.js` | Ticket note: tasks, results and sentence building |
| `site/cekirdek.js` | Placeholders, remote wrapping and search |
| `site/app.js`, `site/style.css` | Interface |
| `worker.js` | The locked part, `/hesap/*`: the owner's favorites and own commands, stored in D1 |

### Security

- The pages are public. Only `/hesap/*` needs a sign-in, because whoever can write there could change a command that is later pasted into an admin window.
- Cloudflare Access protects that path, and the Worker verifies the signed Access token again (signature, expiry, audience, issuer, e-mail). With a missing setting it answers 403.
- Strict Content Security Policy, no inline scripts, and all text is added with `textContent`.
- Settings are Worker secrets and are not in this repository.

## Commands

    npm install
    npm test                        # data, translations, search, ticket note and Worker
    node tests/yerel.mjs            # http://localhost:8788 with a simulated sign-in and an empty database
    npm run yayinla                 # test, deploy, then check that /hesap is still locked

`tests/powershell.ps1` checks the syntax and parameter names of every command in Windows PowerShell 5.1 and PowerShell 7 without running them.

Commands that change something are marked. Read a command before you run it, and try it on one PC first.

## License

[MIT](LICENSE)
