# Ears

**Start vibe producing. You bring the taste. Skydive runs the DAW.**

Ears is the part that lets Skydive hear the music. It's an MCP server plus a pass-through DAW plugin, Ears Tap, in
one download with no audio routing. With the plugin last on your master, Skydive can listen to any bars of your session: the real audio, a spectrogram card it can look at, and engineering measurements
(loudness, true peak, stereo and low-end phase, spectrum, masking) for what's hard to judge by ear.

- **No virtual cables or loopback drivers.** Ears never opens an audio device, so it can't feed back or pick up your mic.
- **Bars, not seconds.** The tap carries your DAW's transport. Ask for bars 17-24, get bars 17-24.
- **Stems too.** Tap the kick, the bass, the vocal and ask what's masking what.
- **One download.** Written in Rust. Tell Skydive to install Ears and it does the rest: server, plugin, taps.
- **Local audio buffer.** Your AI client receives clips when it requests them. Licensing, updates and feedback use the internet.

Built for Skydive, and it works with other local MCP clients too. Ears Tap supports live audio in Ableton Live, FL Studio,
Logic Pro (AU), Bitwig, Reaper, Studio One and Cubase. Bar selection depends on the DAW’s transport data.
In Pro Tools, export a mix or stem and ask Ears to listen to the file. Windows and Mac.

**Claude and Claude Code don't support audio at the moment.** They can read Ears' measurements and spectrograms, but they can't hear clips.
Hearing is tested in the ChatGPT desktop app with Codex.

**Website and live demo:** https://zootzootzoot.github.io/ears/

**Guide for AI agents:** https://zootzootzoot.github.io/ears/agents.md

**Ears is in beta.** [Get early access, $19 once](https://zootzootzoot.github.io/ears/#buy).
Early access includes the full release ($199) and every update, on up to 3 computers. Found a problem? [Tell us](https://ears-mcp.pages.dev/feedback).

All demo audio, spectrogram cards and measurements on the site are unedited Ears output. The demo groove is synthesized for testing.
