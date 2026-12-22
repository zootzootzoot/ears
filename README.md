# Ears

**One download. No audio routing. Skydive hears your DAW.**

Ears is an MCP server for Skydive, plus a pass-through DAW plugin, Ears Tap. Put the plugin last on your master and Skydive can
listen to any bars of your session: the real audio, a spectrogram card it can look at, and engineering measurements
(loudness, true peak, stereo and low-end phase, spectrum, masking) for what's hard to judge by ear.

- **No virtual cables or loopback drivers.** Ears never opens an audio device, so it can't feed back or pick up your mic.
- **Bars, not seconds.** The tap carries your DAW's transport. Ask for bars 17-24, get bars 17-24.
- **Stems too.** Tap the kick, the bass, the vocal and ask what's masking what.
- **One 10 MB file.** Written in Rust. Tell Skydive to install Ears and it does the rest: server, plugin, taps.
- **Stays on your machine.** Ears sends nothing to the internet.

Built for Skydive, and it works with any other MCP client too. Ableton Live and FL Studio via the plugin,
Pro Tools via your latest bounce, Logic Pro via either (the Audio Unit is built but not yet tested in Logic). Windows and Mac.

**Website and live demo:** https://zootzootzoot.github.io/ears/

**Guide for AI agents:** https://zootzootzoot.github.io/ears/agents.md

**Want it now?** [Request early access](https://github.com/zootzootzoot/ears/issues/new?template=early-access.yml).
Ears is free; when the public download opens it's pay what you want.

All demo audio, spectrogram cards and measurements on the site are unedited Ears output. The demo groove is synthesized for testing.
