# Ears: guide for AI agents

Ears is an MCP server, plus a DAW plugin called Ears Tap, that lets an AI agent hear a DAW session. It was built for
Skydive, and it works with any MCP client. This page is written for the agent. The same guidance ships inside the
server as its MCP instructions and tool descriptions.

Every `listen` call returns three things: the **real audio** (listen to it), a **spectrogram image** with bar markers,
and **measurements** (loudness, true peak, spectrum, stereo and low-end phase, tempo and key, plain-language warnings).

## Installing Ears (do this yourself)

When the user asks you to install and use Ears, do the whole setup on your own:

1. **Find the license key.** It looks like `EARS-XXXX-XXXX-XXXX-XXXX` and is on the page shown after purchase. If the
   user has no key, they need to buy Ears first ($19, lifetime) at https://zootzootzoot.github.io/ears/#buy.
2. **Run one command** with that key. It downloads Ears (one file, about 15 MB), installs the server and the Ears Tap
   plugin, and activates this computer. Use the command rather than a browser download, so the system doesn't block it.
   - Windows, in PowerShell:
     `curl.exe -fL -o "$env:TEMP\ears-mcp.exe" https://github.com/zootzootzoot/ears/releases/latest/download/ears-mcp-windows-x64.exe; & "$env:TEMP\ears-mcp.exe" install <license key>`
   - Mac (Apple silicon or Intel), in Terminal:
     `cd "$(mktemp -d)" && curl -fL -o ears.zip https://github.com/zootzootzoot/ears/releases/latest/download/ears-mcp-macos-universal.zip && unzip -q ears.zip && ./ears-mcp install <license key>`

   Windows shows one administrator prompt for the plugin folders; if you can't approve it, ask the user to click Yes.
   The server ends up in `%LOCALAPPDATA%\Ears\ears-mcp.exe` (Mac: `~/.ears/bin/ears-mcp`), and the plugin in the shared
   VST3 and CLAP folders (Mac: `~/Library/Audio/Plug-Ins`, as an Audio Unit, VST3 and CLAP).
3. **Load Ears in your MCP client.** If the ChatGPT desktop app (Skydive, Codex) is on this computer, the installer adds
   Ears to `~/.codex/config.toml` itself: restart ChatGPT and the `ears` tools appear. For another client, register the
   installed `ears-mcp` as a local stdio server named `ears` with no arguments. The installer prints JSON and TOML to
   paste, or add `--add-to <config file>` for a JSON config with an `mcpServers` object.
4. **Check the license** if something says it isn't activated: `ears-mcp activate <license key>` (the installed one;
   needs internet once). A license covers 3 computers; `ears-mcp deactivate` frees this one.
5. **Set up the DAW.** Rescan plug-ins, then insert **Ears Tap** last on the master track with Role set to Master,
   plus any other track you want to hear on its own (see Taps below).
6. **Check it.** Run `ears-mcp doctor` from a terminal, or call `status()`. With the DAW's audio engine on, the
   master tap shows as LIVE.

**Updating:** run `ears-mcp update` (the installed one). It installs the newest version over the old one, keeps the
license, and works while ChatGPT and the DAW are open; restart both afterwards. `ears-mcp update --check` only looks.
If `ears-mcp` has no `update` command (version 0.1), run the install command from step 2 again, without a key.

## Start of every session

1. Call `status()`. It lists each tap: its role (which is also its source name), whether it's live or silent,
   whether the DAW is playing or stopped, the current bar, the tempo and time signature, and which bars are buffered.
   It also says whether ableton-mcp is reachable and lists saved snapshots.
2. If it says `Taps: none`, insert Ears Tap on the master (see below) and make sure the DAW's audio engine is running.

## Taps

A tap is one instance of the **Ears Tap** plugin (VST3, CLAP or, on a Mac, Audio Unit; vendor "Ears") on a track. It streams a copy of that
track's audio and the DAW transport to Ears on the same machine. It never changes the sound and adds no latency.

**You set taps up yourself**, with the DAW's normal controls, the same way you'd add any plugin. Don't ask the user
to do it: whenever you want to hear a part, add, re-role or pause taps on your own.

| Step | What to do |
|---|---|
| Insert | Add **Ears Tap** as the **last** effect on the track you want to hear. |
| Name it | Set the plugin's **Role** parameter, or click the role in the plugin's window (Windows). The role is the `source` name you pass to Ears. |
| Pause | Turn the **Stream** parameter off, or bypass or remove the plugin. |
| Check | Call `status()`. The tap appears within a second of the DAW processing audio. |

### Roles

| Role in the plugin | `source` name |
|---|---|
| Master | `master` |
| Mix Bus | `mix-bus` |
| Drums, Kick, Snare, Hats, Perc | `drums`, `kick`, `snare`, `hats`, `perc` |
| Bass, Sub | `bass`, `sub` |
| Lead, Keys, Pad, Synth, Guitar | `lead`, `keys`, `pad`, `synth`, `guitar` |
| Vocal, Backing Vocals | `vocal`, `backing-vocals` |
| FX, Reference | `fx`, `reference` |
| Bus A, Bus B, Bus C, Bus D | `bus-a`, `bus-b`, `bus-c`, `bus-d` (for anything else) |

Changing a tap's role takes effect immediately and relabels that tap's buffer. If two taps share a role, `kick` picks
the live one and `kick#2` the second one created. It's better to give each tap its own role, using Bus A to D if you
run out.

### What a tap hears

- The track **after** the effects before it in the chain. Inserts sit before the fader in nearly every DAW, so a
  track tap hears that part **isolated**, before the track's volume fader and pan, without the rest of the mix.
  **You don't need to solo anything to hear one part.**
- Muting a track's output usually doesn't silence its tap, but muted clips or patterns produce no audio to hear.
- A tap on the master hears the full mix after master effects.
- Each tap keeps about the last 120 seconds of audio it heard, and a small summary of every bar for `song_map`.
- Some DAWs stop processing plugins while stopped or on silent tracks, so a tap can show as "silent" when nothing is
  playing. That's normal. After 10 minutes of silence a tap drops out of `status()`.
- When you listen to a tap that has gone silent, Ears says so: the audio is from earlier.
- Several agent sessions can use Ears at once. They all hear the same taps.

### Example: hear the kick and hats isolated

1. Insert Ears Tap last on the kick track yourself and set Role to Kick. Do the same on the hats track with Role set to Hats.
   Optionally turn the master tap's Stream off.
2. `status()` should list `kick` and `hats`.
3. Put the playhead at bar 9 and start playback with the DAW's own controls.
4. `listen(source="kick", start_bar=9, end_bar=16)`, then `listen(source="hats", start_bar=9, end_bar=16)`.
   All taps record the same pass, so you only need to play once.
5. `masking(a="kick", b="hats", start_bar=9, end_bar=16)` shows where the two compete for the same frequencies.

## Hearing bars, in any DAW

1. Put the playhead at, or a bar before, `start_bar`, and start playback with the DAW's own controls.
2. Call `listen(start_bar, end_bar)`. Bars are 1-based and `end_bar` is inclusive. Ears waits while the DAW plays those
   bars, then returns exactly them.
3. Stop playback if you want.

Notes:
- If you call `listen` **before** starting playback, pass `wait_seconds` (for example 30).
- Bars come from the most recent time they played. Playback that started after `start_bar` can't cover it, so start
  earlier. Ears tells you if this happened.
- `listen(seconds=N)` returns the last N seconds without needing bars.
- **Ableton with ableton-mcp:** `play_and_listen(start_bar, end_bar)` plays, captures, stops and restores the playhead
  in one call.
- **Logic Pro:** insert the Audio Unit from Audio FX > Audio Units > Ears > Ears Tap, last on the Stereo Out (Role:
  Master) or on any track. If it isn't listed, restart Logic, or rescan it in Settings > Plug-in Manager.
- **No tap (Pro Tools):** bounce or export, then `listen(source="latest")`, which picks the newest file in the bounce
  folder (`EARS_BOUNCE_DIR`), or use `latest:<folder>`. It works for any DAW.
- **Any file:** `listen(source="file:C:/refs/reference.wav", start=30, end=45)`, or `file:~/Music/reference.wav`.

## The whole song, all the parts, the groove

- **`song_map()`** after the song has played through once: sections and which of them sound alike, loudness bar by bar,
  which bands and which tapped parts play where, the biggest lift, and stretches where nothing changes. It comes with a
  picture. Use it to judge arrangement and energy, and to pick the bars to `listen` to. Bars are remembered as they
  sounded the last time they played, so replay a part after you edit it. The section letters are Ears' own, not the
  project's markers.
- **`parts(start_bar, end_bar)`** puts every tapped part side by side: loudness, peak, main bands, width, who is
  strongest in each band, and which pairs share a band. Start here when a mix sounds crowded, then `listen` or `masking`.
  Taps sit before the track fader, so its levels aren't the mix balance.
- **`groove(source, against)`** measures timing against the DAW's grid: milliseconds early or late, how much the hits
  scatter, swing in percent, and how much their levels vary. `groove("bass", against="kick")` tells how two parts land
  together. Use it when something feels stiff, rushed or sloppy, and after you change MIDI timing or velocities. Your ears
  decide whether it feels good; this tells you why.

## Tools

| Tool | Use it for | Key arguments |
|---|---|---|
| `status` | What Ears can hear right now. Call it first, and again after changing taps. | none |
| `listen` | The audio, spectrogram and measurements. | `source`, `start_bar`/`end_bar` or `seconds` (taps), `start`/`end` (files, snapshots), `wait_seconds`, `lens`, `format`, `spectrogram`, `measurements` |
| `play_and_listen` | Ableton with ableton-mcp: play, capture and restore in one call. | `start_bar`, `end_bar`, `source`, `preroll_bars`, `tail_beats`, `snapshot_as` |
| `snapshot` | Save a passage before you change anything. | `name`, `source`, window, `note` |
| `song_map` | The whole song at a glance: sections, energy, which part plays where. | `source`, `start_bar`/`end_bar`, `picture` |
| `parts` | Every tapped part side by side for the same bars. | `start_bar`/`end_bar`, `sources`, `picture` |
| `groove` | Timing, swing and dynamics of a part against the grid, or against another part. | `source`, `against`, window |
| `compare` | Hear A, then B, at matched loudness, with every measured difference and a picture of it. | `a`, `b`, `match_loudness`, window, `lens`, `difference_chart` |
| `analyze` | Measurements only, no audio. Cheap. | `source`, window |
| `masking` | Where two parts compete for the same frequencies at the same moments. | `a`, `b`, `start_bar`/`end_bar`, `listen_too` |
| `snapshots` | List saved snapshots, or delete one. | `action` (`list`/`delete`), `name` |

Sources: a tap role (`master`, `kick`, `kick#2`), `snapshot:<name>`, `file:<path>`, `latest`, or `latest:<folder>`.

## Listening well

- **Listen first, measure second.** Judge groove, feel, energy, arrangement, sound choice and performance from the
  audio itself, and describe what you hear in musical terms.
- Audio models often take audio in mono at 16 to 24 kHz, so stereo width, phase, the top octave and exact loudness
  are hard to judge. Use the measurements and spectrogram for those, or a listening mode via `lens`:

| `lens` | What you hear |
|---|---|
| `side` | Only what differs between left and right. Out-of-phase bass shows up here. |
| `mono`, `left`, `right` | The fold-down or one side. |
| `air` | Everything above 9 kHz, shifted down 7 kHz into the range models hear well. |
| `highs`, `high-mids`, `mids`, `low-mids`, `lows` | One band. `lows` is kick and bass. |
| `half-speed` | An octave down and twice as long, for timing, flams and transients. |

  Quiet modes are turned up to a normal listening level, and Ears reports by how much.
- **Before changing anything, `snapshot()`. After the change, `compare(before, after)`.** It's loudness-matched, so
  you judge the change and not the volume. Reusing a snapshot name keeps the earlier one as `<name>.prev`.
- For `masking` between two taps, pass the same bars so they line up.

## Troubleshooting

| What you see | What to do |
|---|---|
| `License: NOT ACTIVATED` | Run `ears-mcp activate <license key>`. If the user has no key, point them to https://zootzootzoot.github.io/ears/#buy. |
| `already active on 3 computers` | Run `ears-mcp deactivate` on a computer they no longer use, or ask the user which one to free. |
| `Taps: none` | Insert Ears Tap on the master and check the DAW's audio engine is on. |
| `No tap with role 'snare'` | Insert Ears Tap last on that track, set Role to Snare, play the passage, and listen again. |
| `Bars 9-16 ... are not in the buffer` | Start playback at or before bar 9 and call `listen` again (it waits). |
| `Playback started at bar 11, after bar 9` | Move the playhead earlier and play again. |
| `Tap 'kick' has been silent for N s` | Stream is off, the plugin is bypassed or removed, or the DAW isn't processing it. The audio is from earlier. |
| `ableton-mcp not reachable` | Use the any-DAW flow above. `play_and_listen` is only a shortcut. |

Ears never uploads audio. It only goes online to check its license, and when you run `ears-mcp update`. It never opens an
audio device, so it can't hear the microphone and can't cause feedback.
