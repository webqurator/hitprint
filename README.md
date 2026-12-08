# hitprint (히트프린트)

English | [한국어](README.ko.md)

A plugin for ChatGPT Desktop, Codex, and Claude Code that follows the **structure** of a viral short and makes everything else **new**: script, visuals, voice, and caption effects. Videos are rendered on your own computer.

## Install
Install it from the public `webqurator/hitprint` repository. For a first-time install on Mac or Windows, see the [install guide](INSTALL.md) (Korean).

Run this in a terminal for ChatGPT Desktop / Codex:

```sh
codex plugin marketplace add webqurator/hitprint
codex plugin add hitprint@hitprint
```

Reopen ChatGPT Desktop and find it under **Plugins → WebQurator → 히트프린트**. In the Codex CLI, use it in a new session.

In Claude Code, enter:
```
/plugin marketplace add webqurator/hitprint
/plugin install hitprint@hitprint
```

## What it does (just ask in plain words)
| Feature | Say something like |
|---|---|
| Remake | "Make one like this video <link>" |
| Edit my video | "Edit my video like this one <link> <my file>" (cuts your footage in the reference's style + adds captions) |
| Captions | "Add captions to my video" / "Variety-show style captions" |
| Motion clips | "Make an intro clip" / "Animate this phrase" |
| Revisions | "Redo image 3" / "Change the voice" / "Make it flashier" |
| Cut silences | "Cut the pauses" (removes dead air from talking videos automatically) |
| Progress board | "Open the board" → watch steps and images being made on screen |
| Feedback page | "Open the feedback page" → pause the video, circle a spot + write one line → "Check feedback" |
| Channel brand | "Make a brand" → every video after that uses the style |

Effect list and previews: `engine/references/effects.md`, `catalog.jpg`, `catalog_ko.jpg`

## Good to know
- Terms of use and license: [LICENSE.md](LICENSE.md) — especially Section 3 (remakes and responsibility)
- Open source and fonts: [THIRD_PARTY.md](THIRD_PARTY.md)
- Image generation and third-party voice services are billed separately.
