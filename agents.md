# Ears: guide for AI agents

Ears is an MCP server, plus a DAW plugin called Ears Tap, that lets an AI agent hear a DAW session. It was built for
Skydive, and it works with any MCP client. This page is written for the agent. The same guidance ships inside the
server as its MCP instructions and tool descriptions.

Every `listen` call returns three things: the **real audio** (listen to it), a **spectrogram image** with bar markers,
and **measurements** (loudness, true peak, spectrum, stereo and low-end phase, tempo and key, plain-language warnings).

## Installing Ears (do this yourself)

When the user asks you to install and use Ears, do the whole setup on your own:

1. **Get Ears** (one file, about 10 MB, with the Ears Tap plugin inside). The user's license key starts with `EARS-`;
   download with it. If the user has no key, they need to buy Ears first ($19, lifetime) at https://zootzootzoot.github.io/ears/#buy.
   - Windows: `https://ears-license.zootzootzoot.workers.dev/download?key=<license key>` is `ears-mcp.exe`.
   - Mac (Apple silicon or Intel): add `&os=mac` for a zip that holds `ears-mcp`. Download it with `curl`, not a
     browser, so macOS doesn't block it:
     `curl -fL -o ears.zip "https://ears-license.zootzootzoot.workers.dev/download?key=<license key>&os=mac" && unzip -o ears.zip`
2. **Install it** by running `ears-mcp.exe install` (Mac: `./ears-mcp install`) from a terminal. Double-clicking it
   does the same. If your MCP client keeps its config in a JSON file with an `mcpServers` object, add
   `--add-to <path to that file>` and Ears registers itself there.
   - Windows: the server goes to `%LOCALAPPDATA%\Ears\ears-mcp.exe` and the plugin to the shared VST3 and CLAP
     folders. Windows shows one administrator prompt for those. If you can't approve it, ask the user to click Yes.
   - Mac: the server goes to `~/.ears/bin/ears-mcp` and the plugin to `~/Library/Audio/Plug-Ins` as an Audio Unit,
     VST3 and CLAP. No administrator prompt.
3. **Register Ears in your own MCP client** as a local stdio server named `ears`, if `--add-to` didn't already. The
   command is the installed `ears-mcp`, with no arguments. The installer prints ready-to-paste JSON
   (`mcpServers`) and TOML (`mcp_servers`) snippets, and `ears-mcp config` prints the JSON again. Reload your MCP
   servers so the `ears` tools appear.
4. **Activate it** with `ears-mcp activate <license key>` (the installed one, from a terminal; needs internet once).
   A license covers 3 computers; `ears-mcp deactivate` frees this one. Until it's activated, every tool except
   `status` returns an error that says so.
5. **Set up the DAW.** Rescan plug-ins, then insert **Ears Tap** last on the master track with Role set to Master,
   plus any other track you want to hear on its own (see Taps below).
6. **Check it.** Run `ears-mcp doctor` from a terminal, or call `status()`. With the DAW's audio engine on, the
   master tap shows as LIVE.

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
| Name it | Set the plugin's **Role** parameter. The role is the `source` name you pass to Ears. |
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
- Each tap keeps about the last 120 seconds it heard.
- Some DAWs stop processing plugins while stopped or on silent tracks, so a tap can show as "silent" when nothing is
  playing. That's normal. After 10 minutes of silence a tap drops out of `status()`.
- When you listen to a tap that has gone silent, Ears says so: the audio is from earlier.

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

## Tools

| Tool | Use it for | Key arguments |
|---|---|---|
| `status` | What Ears can hear right now. Call it first, and again after changing taps. | none |
| `listen` | The audio, spectrogram and measurements. | `source`, `start_bar`/`end_bar` or `seconds` (taps), `start`/`end` (files, snapshots), `wait_seconds`, `lens`, `format`, `spectrogram`, `measurements` |
| `play_and_listen` | Ableton with ableton-mcp: play, capture and restore in one call. | `start_bar`, `end_bar`, `source`, `preroll_bars`, `tail_beats`, `snapshot_as` |
| `snapshot` | Save a passage before you change anything. | `name`, `source`, window, `note` |
| `compare` | Hear A, then B, at matched loudness, with every measured difference. | `a`, `b`, `match_loudness`, window, `lens` |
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
  you judge the change and not the volume.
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

Ears sends nothing to the internet. It never opens an audio device, so it can't hear the microphone and can't cause
feedback.
