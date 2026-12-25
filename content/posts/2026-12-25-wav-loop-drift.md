---
layout: post
title: "Why two WAV loops drift apart in Godot 4.8"
author: united-digiart-vision
categories: [Tutorials]
tags: [GDScript, Godot 4, Audio]
image: assets/images/articles/wav-loop-drift.png
description: "Check Godot 4.8 WAV loop markers with two silent files. Measure how one frame becomes a 2 ms gap after 96 repeats, then verify the fix with a second import."
featured: false
hidden: false
---

Your drums and bass start together. Later, the downbeats no longer line up. Check the duration of each imported forward loop first. In Godot 4.8, divide `loop_end - loop_begin` by `mix_rate`. Even a one-frame difference can accumulate on every repeat.

We make the commercial [WAV Stem Loop Editor](https://united-digiart-vision.itch.io/wav-stem-loop-editor) at United DigiArt Vision. An AI assistant helped write and test this example. You can run it with Godot and Python alone.

## Count the frames between the markers

Imagine two mono WAVs. Both have 9,601 sample frames at 48,000 Hz. Both play an intro of 4,800 frames. Only their stored loop ends differ.

| File | End | Frames | Period (ms) |
| --- | ---: | ---: | ---: |
| A | 9,600 | 4,800 | 100 |
| B | 9,599 | 4,799 | 99.97917 |

One way this happens is a disagreement over the last frame. A [sampler convention for the WAV smpl chunk](https://www.recordingblogs.com/wiki/sample-chunk-of-a-wave-file) includes the end sample. A sampler following that convention plays frame 9,599 before it wraps.

Godot 4.8 [reads the stored endpoint](https://github.com/godotengine/godot/blob/6b1d9928daae3867beddb1110a99468b4b09cf34/scene/resources/audio/audio_stream_wav.cpp#L853-L870) and [wraps forward playback at that boundary](https://github.com/godotengine/godot/blob/6b1d9928daae3867beddb1110a99468b4b09cf34/scene/resources/audio/audio_stream_wav.cpp#L308-L328). To play frames 4,800 through 9,599 in this test, set the end to 9,600.

[AudioStreamSynchronized](https://docs.godotengine.org/en/4.8/classes/class_audiostreamsynchronized.html) can start the layers together. Each layer still has its own repeat length.

## Try it with silence

Use a fresh folder. These examples were tested on macOS with [Godot 4.8 stable](https://godotengine.org/download/archive/4.8-stable/) (official build `6b1d9928d`) and Python 3.9.6. Use the editor executable for the `godot` command.

Save this as `make_pair.py`. It creates two separate Godot projects so each pair gets a fresh import. Each WAV contains 9,601 silent PCM16 frames. In the first pair only the loop end differs. The second pair has matching ends.

```python
from pathlib import Path
from struct import pack

def wav(end):
    pcm = bytes(9601 * 2)
    fmt = pack("<HHIIHH", 1, 1, 48000, 96000, 2, 16)
    smpl = pack("<9I", 0, 0, 20833, 60, 0, 0, 0, 1, 0)
    smpl += pack("<6I", 0, 0, 4800, end, 0, 0)
    body = b"WAVE"
    for tag, data in [(b"fmt ", fmt), (b"smpl", smpl), (b"data", pcm)]:
        body += tag + pack("<I", len(data)) + data
    return b"RIFF" + pack("<I", len(body)) + body

probe = Path("measure.gd").read_bytes()
for name, end in [("drift", 9599), ("matched", 9600)]:
    folder = Path(name)
    folder.mkdir()
    (folder / "project.godot").write_text(
        'config_version=5\n[audio]\ndriver/mix_rate=48000\n'
        '[importer_defaults]\nwav={"compress/mode": 0}\n'
    )
    (folder / "measure.gd").write_bytes(probe)
    (folder / "a.wav").write_bytes(wav(9600))
    (folder / "b.wav").write_bytes(wav(end))
```

Save the following as `measure.gd` beside the Python file. It advances both playbacks by the same number of output frames. The first reading comes 32 frames into the loop. Each later reading uses A's 4,800-frame period as the clock.

```gdscript
extends SceneTree

func _initialize() -> void:
    if AudioServer.get_mix_rate() != 48000:
        printerr("Expected a 48000 Hz mix rate")
        quit(1)
        return

    var players: Array[AudioStreamPlayback] = []
    for path in ["res://a.wav", "res://b.wav"]:
        var clip := load(path) as AudioStreamWAV
        if (not clip or clip.loop_mode != AudioStreamWAV.LOOP_FORWARD
                or clip.mix_rate != 48000 or clip.loop_begin != 4800
                or clip.format != AudioStreamWAV.FORMAT_16_BITS
                or clip.stereo or clip.data.size() != 19202):
            printerr("Check WAV import settings for ", path)
            quit(1)
            return
        print(path, " begin=", clip.loop_begin, " end=", clip.loop_end)
        var voice := clip.instantiate_playback()
        voice.start(0.0)
        players.append(voice)

    var mixed := 0
    for laps in [0, 1, 16, 96]:
        var goal: int = 4800 + laps * 4800 + 32
        while mixed < goal:
            var size := mini(goal - mixed, 512)
            for voice in players:
                if voice.mix_audio(1.0, size).size() != size:
                    printerr("Short read")
                    quit(1)
                    return
            mixed += size
        var a := roundi(players[0].get_playback_position() * 48000)
        var b := roundi(players[1].get_playback_position() * 48000)
        print("repeats=", laps, " frames=", b - a)
    for voice in players:
        voice.stop()
    quit()
```

Run these commands from that folder. The generator expects `drift` and `matched` to be new directories. To repeat the measurements, run just the two commands containing `--script`.

```bash
python3 make_pair.py
godot --headless --path drift --import
godot --headless --path drift --script res://measure.gd
godot --headless --path matched --import
godot --headless --path matched --script res://measure.gd
```

## Read the result

Look for the two imported endpoints and the lines beginning with `repeats=`. A positive value means that B's source cursor is ahead of A's at that reading.

| Repeats of A | B minus A in drift | B minus A in matched |
| ---: | ---: | ---: |
| 0 | 0 frames | 0 frames |
| 1 | 1 frame | 0 frames |
| 16 | 16 frames | 0 frames |
| 96 | 96 frames | 0 frames |

Each time A covers 4,800 frames, B has already covered its own 4,799-frame loop and started the next one. At the last reading, 96 frames divided by 48,000 frames per second gives **2 ms**. Matching the end markers removed the difference.

The script uses [mix_audio](https://docs.godotengine.org/en/4.8/classes/class_audiostreamplayback.html) and compares the two [source positions](https://github.com/godotengine/godot/blob/6b1d9928daae3867beddb1110a99468b4b09cf34/scene/resources/audio/audio_stream_wav.cpp#L76-L78). Godot [buffers audio ahead of playback](https://github.com/godotengine/godot/blob/6b1d9928daae3867beddb1110a99468b4b09cf34/scene/resources/audio/audio_stream.cpp#L161-L170). Comparing the cursors cancels the shared read-ahead here. A cursor wraps at the loop end, so subtracting positions near a wrap can be misleading. Silence lets us isolate the timing error. Use your ears to judge the join in the actual recording.

## Check your own stems

1. Select the WAVs in the FileSystem dock. In the [Import settings](https://docs.godotengine.org/en/4.8/classes/class_resourceimporterwav.html), check whether each uses **Detect From WAV** or a manual loop. For a comparison like this one, keep the original rate, disable trimming and use uncompressed PCM.
2. Check the first downbeat, the intro length and the intended repeat region. Compare periods in seconds if the source sample rates differ. Equal file sizes alone tell you very little.
3. Correct the specific marker in the source export or use a manual **Forward** loop and reimport. In our example only B needs its end moved to 9,600. Applying that adjustment to every WAV would keep the mismatch.
4. Listen with both layers enabled for several repeats. If the offset stays constant from the first downbeat, check the exported starts and playback timing. If a click remains at a steady boundary, inspect the waveform and the reverb tail at the join.
