# Home Assistant Coffee

A FrameOS scene that shows how old the coffee in the pot is: a mug that empties as the pot goes stale.

It reads the brew time from a Home Assistant `input_datetime` (default `input_datetime.coffee_brewed_at`), using the FrameOS account's Home Assistant URL and access token. A Home Assistant automation sets that helper when the coffee machine's plug draws brewing power.

## Install

In FrameOS, add a repository with this URL (the raw `repository.json`, not the GitHub page):

```
https://raw.githubusercontent.com/davidgibbons/frameos-scene-ha-coffee/main/repository.json
```

Or import `ha-coffee.zip` directly.

## Build

Edit `app.tsx` or `config.json`, then run `python3 build.py` and commit the rebuilt `ha-coffee.zip`. The scene's settings (the entity and the stage times) live in `scene/scenes.json`; changing their values in FrameOS needs no rebuild.
