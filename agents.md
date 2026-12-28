# Ears: guide for AI agents

Ears is an MCP server, plus a DAW plugin called Ears Tap, that lets an AI agent hear a DAW session. It was built for
Skydive, and it works with any MCP client. This page is written for the agent. The same guidance ships inside the
server as its MCP instructions and tool descriptions.

Every `listen` call returns three things: the **real audio** (listen to it), a **spectrogram image** with bar markers,
and **measurements** (loudness, true peak, spectrum, stereo and low-end phase, tempo and key, plain-language warnings).

## Installing Ears (do this yourself)

When the user asks you to install and use Ears, do the whole setup on your own:

1. **Find the license key.** It looks like `EARS-XXXX-XXXX-XXXX-XXXX` and is on the page shown after purchase. If the
   user has no key, they need to get Ears first, at https://zootzootzoot.github.io/ears/#buy.
2. **Run one command** using the key only for activation. The installers are public. It downloads Ears, installs the server and the Ears Tap
   plugin, and activates this computer. Use the command rather than a browser download, so the system doesn't block it.
   - Windows, in PowerShell:
     `curl.exe -fL -o "$env:TEMP\ears-mcp.exe" https://github.com/zootzootzoot/ears/releases/latest/download/ears-mcp-windows-x64.exe; if ($LASTEXITCODE -eq 0) { & "$env:TEMP\ears-mcp.exe" install <license key> }`
   - Mac (Apple silicon or Intel), in Terminal:
     `cd "$(mktemp -d)" && curl -fL -o ears.zip https://github.com/zootzootzoot/ears/releases/latest/download/ears-mcp-macos-universal.zip && unzip -q ears.zip && ./ears-mcp install <license key>`

   Windows shows one administrator prompt for the plugin folders; if you can't approve it, ask the user to click Yes.
   The server ends up in `%LOCALAPPDATA%\Ears\ears-mcp.exe` (Mac: `~/.ears/bin/ears-mcp`), and the plugin in the shared
   VST3 and CLAP folders (Mac: `~/Library/Audio/Plug-Ins`, as an Audio Unit, VST3 and CLAP).
3. **Load Ears in your MCP client.** If the ChatGPT desktop app (Skydive, Codex) is on this computer, the installer adds
   Ears to `~/.codex/config.toml` itself: restart ChatGPT and the `ears` tools appear. For another client, register the
   installed `ears-mcp` as a local stdio server named `ears` with no arguments. The installer prints JSON and TOML to
   paste, or add `--add-to <config file>` for a JSON config with an `mcpServers` object.
   **Can you hear?** Some apps don't pass audio to their model. If a `listen` reply reaches you as text, pictures or a note
   that a file was saved, you haven't heard the clip. Tell the user, and judge from the measurements and the spectrogram.
   Claude and Claude Code don't support audio at the moment and work this way.
4. **Check the license** if something says it isn't activated: `ears-mcp activate <license key>` (the installed one;
   needs internet once). A license covers 3 computers; `ears-mcp deactivate` frees this one.
5. **Set up the DAW.** Rescan plug-ins, then insert **Ears Tap** last on the master track, plus any other track you
   want to hear on its own (see Taps below).
6. **Check it.** Run `ears-mcp doctor` from a terminal, or call `status()`. With the DAW's audio engine on, the
   master tap shows as LIVE.

**Updating:** save your project, close your DAW and run `ears-mcp update` (the installed one). It installs the newest version over the old one, keeps the
license and preserves your settings. Restart the DAW and AI client afterwards. `ears-mcp update --check` only looks.
`status()` says when a newer version is out: tell the user, and offer to install it.
If `ears-mcp` has no `update` command (version 0.1), run the install command from step 2 again, without a key.

## Start of every session

1. Call `status()`. It lists each tap: its name (which you pass as `source`), whether it's live or silent, whether the
   DAW is playing or stopped, the current bar, the tempo and time signature, and which bars are buffered and how old
   they are. It also says whether ableton-mcp is reachable and lists saved snapshots.
2. If it says `Taps: none`, insert Ears Tap on the master (see below) and make sure the DAW's audio engine is running.

## Taps

A tap is one instance of the **Ears Tap** plugin (VST3, CLAP or, on a Mac, Audio Unit; vendor "Ears") on a track. It streams a copy of that
track's audio and the DAW transport to Ears on the same machine. It never changes the sound and adds no latency.

**You set taps up yourself**, with the DAW's normal controls, the same way you'd add any plugin. Don't ask the user
to do it: whenever you want to hear a part, add, rename or pause taps on your own.

| Step | What to do |
|---|---|
| Insert | Add **Ears Tap** as the **last** effect on the track you want to hear. |
| Name | Nothing to do: a tap goes by the name of its track. `status()` shows the names. |
| Pause | Turn the **Stream** parameter off, or bypass or remove the plugin. |
| Check | Call `status()`. The tap appears within a second of the DAW processing audio. |

### Names and roles

A tap on the track "Lead Vocal" is `listen(source="Lead Vocal")`. Case doesn't matter, and part of the name will do if
only one tap has it. Renaming the track renames the tap. `master`, the default source, is the tap on the master track,
whatever that is called.

Some DAWs don't tell plugins the track's name. Every new tap then shows as `master`, so set its **Role** parameter, or
click the role in its window (Windows). You can also do that to choose a name yourself. The role is then the source
name, and `Auto` goes back to the track's name:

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

A change of name or role takes effect immediately. If two taps share a name, `kick` picks the live one and `kick#2` the
second one created. The short id in `status()` always means that one tap.

### What a tap hears

- The track **after** the effects before it in the chain. Inserts sit before the fader in nearly every DAW, so a
  track tap hears that part **isolated**, before the track's volume fader and pan, without the rest of the mix.
  **You don't need to solo anything to hear one part.**
- Muting a track's output usually doesn't silence its tap, but muted clips or patterns produce no audio to hear.
- A tap on the master hears the full mix after master effects.
- Each tap keeps about the last 120 seconds the DAW played. Silence and talking while it's stopped don't push that out.
- Some DAWs stop processing plugins while stopped or on silent tracks, so a tap can show as "silent" when nothing is
  playing. That's normal. After 10 minutes of silence a tap drops out of `status()`.
- When you listen to a tap that has gone silent, Ears says so: the audio is from earlier.
- Several agent sessions can use Ears at once. They all hear the same taps.

### Example: hear the kick and hats isolated

1. Insert Ears Tap last on the kick track and on the hats track yourself.
2. `status()` should list both under their tracks' names, here `Kick` and `Hats`.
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
- While the DAW plays or loops those bars, you get the pass that is playing when you ask. When it's stopped, you get the
  last one. Every result says when it played.
- **Just changed something**, or the user did? Pass `after_change=true`. Only audio from after the change counts then,
  and Ears waits for the next pass if the DAW is looping. If it's stopped, start playback first.
- Playback that started after `start_bar` can't cover it, so start earlier. Ears tells you if this happened.
- `listen(seconds=N)` returns the last N seconds it played, without needing bars.
- **Ableton's Session View:** clips loop while the bar numbers run on, so the same bars don't come back. Use
  `listen(seconds=N, after_change=true)`, with N the length of the loop.
- **Ableton with ableton-mcp:** `play_and_listen(start_bar, end_bar)` plays, captures, stops and restores the playhead
  in one call.
- **Logic Pro:** insert the Audio Unit from Audio FX > Audio Units > Ears > Ears Tap, last on the Stereo Out
  or on any track. If it isn't listed, restart Logic, or rescan it in Settings > Plug-in Manager.
- **No tap (Pro Tools):** bounce or export, then `listen(source="latest")`, which picks the newest file in the bounce
  folder (`EARS_BOUNCE_DIR`), or use `latest:<folder>`. It works for any DAW.
- **Any file:** `listen(source="file:C:/refs/reference.wav", start=30, end=45)`, or `file:~/Music/reference.wav`.

## Tools

| Tool | Use it for | Key arguments |
|---|---|---|
| `status` | What Ears can hear right now. Call it first, and again after changing taps. | none |
| `listen` | The audio, spectrogram and measurements. | `source`, `start_bar`/`end_bar` or `seconds` (taps), `start`/`end` (files, snapshots), `after_change`, `wait_seconds`, `lens`, `format`, `spectrogram`, `measurements` |
| `pulse` | Experimental. For a singer who sang without a beat: their beats (seconds and DAW position), tempo, key, chords, and whether a part made for them is on, early, late or sliding, and with `song` which low notes don't suit. Or any two parts against each other. Says when it can't tell. | `vocal`, `playing`, `start_bar`, `end_bar`, `song`, `about_bpm`, `bar_begins` |
| `play_and_listen` | Ableton with ableton-mcp: play, capture and restore in one call. | `start_bar`, `end_bar`, `source`, `preroll_bars`, `tail_beats`, `snapshot_as` |
| `snapshot` | Save a passage under a name, to come back to later. | `name`, `source`, window, `note` |
| `compare` | Hear A, then B, at matched loudness, with every measured difference and a picture of it. | `a`, `b`, `match_loudness`, window, `after_change`, `lens`, `difference_chart` |
| `analyze` | Measurements only, no audio. Cheap. | `source`, window |
| `masking` | Where two parts compete for the same frequencies at the same moments. | `a`, `b`, `start_bar`/`end_bar`, `listen_too` |
| `chords` | Experimental. Which chords a reference recording seems to play and when they change, and whether a draft in the DAW plays the same. For covers. Says when it can't tell. It can be wrong. | `reference` (you name it), `reference_start`/`reference_end`, `draft`, `start_bar`/`end_bar`, `draft_begins_at`, `listen_too` |
| `send_feedback` | Tell the makers of Ears about a bug, a wrong result or a wish. Show the user the exact message and send it only after they say yes. | `message`, `kind`, `include_setup`, `user_approved` |
| `snapshots` | List saved snapshots, or delete one. | `action` (`list`/`delete`), `name` |

Sources: a tap (`master`, `Lead Vocal`, `kick#2`), `previous` or `previous:<tap>` (with bars), `snapshot:<name>`,
`file:<path>`, `latest`, or `latest:<folder>`.

### Example: does my guitar draft play the song's chords?

1. The user gives you the recording: a file on this computer, or a DAW track it plays on with an Ears Tap (Role: Reference). Ears
   doesn't fetch anything from the web and doesn't record a browser.
2. Put a tap on the guitar's own track, not only on the master, and play bars 1 to 8 once.
3. `chords(reference="file:~/Music/song.wav", reference_start=12.0, reference_end=25.0, draft="Guitar", start_bar=1, end_bar=8)`.
   Both windows have to be the same passage and begin within a second of each other.
4. If it says WEAK or NO COMPARISON, listen for the second of the reference clip at which the draft's bar 1 falls and pass it as
   `draft_begins_at`. That also shows a draft that is late all along.
5. Listen to both clips it returns. Pass on the percentages, every CAN'T TELL and where the reference came from. Don't turn "likely"
   into "is", and don't take the listed notes for the guitar's voicing.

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

  Quiet modes are turned up to a normal listening level, and Ears reports by how much. In `compare`, A and B are
  turned up by the same amount, so a cut or boost in that range stays audible.
- **Is it better?** After a change, play the bars again and call
  `compare("previous", "master", start_bar=9, end_bar=16, after_change=true)`. `previous` is the last take of those bars
  that sounds different, so nothing had to be saved first. It's loudness-matched, so you judge the change and not the
  volume.
- `previous` reaches back about 120 seconds of playback. `snapshot()` what you want to keep longer, like the version
  before a round of changes. Reusing a snapshot name keeps the earlier one as `<name>.prev`.
- For `masking` between two taps, pass the same bars so they line up.

## Troubleshooting

| What you see | What to do |
|---|---|
| `License: NOT ACTIVATED`, or the plugin window says "Ears needs your license key" | Run `ears-mcp activate <license key>`. If the user has no key, point them to https://zootzootzoot.github.io/ears/#buy. |
| `already active on 3 computers` | Run `ears-mcp deactivate` on a computer they no longer use, or ask the user which one to free. |
| `Taps: none` | Insert Ears Tap on the master and check the DAW's audio engine is on. |
| `No tap called 'snare'` | The message lists the names there are. Or insert Ears Tap last on that track, play the passage, and listen again. |
| `Bars 9-16 ... are NOT COMPLETE in what Ears has` | Start playback at or before bar 9 and call `listen` again (it waits). |
| `no take with your change yet` | Play the bars again, then ask again. |
| `Playback started at bar 11, after bar 9` | Move the playhead earlier and play again. |
| `Tap 'kick' has been silent for N s` | Stream is off, the plugin is bypassed or removed, or the DAW isn't processing it. The audio is from earlier. |
| `ableton-mcp not reachable` | Use the any-DAW flow above. `play_and_listen` is only a shortcut. |

Ears never uploads audio. It only goes online for its license, for feedback the user approved, and to look for a newer version, once a day
(`EARS_UPDATE_CHECK=0` turns that off). It never opens an audio device, so it can't hear the microphone and can't cause
feedback.
