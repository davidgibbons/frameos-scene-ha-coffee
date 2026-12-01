# Home Assistant Coffee

A FrameOS scene that shows how old the coffee in the pot is: a mug that empties as the pot goes stale.

It reads the brew time from a Home Assistant `input_datetime` (default `input_datetime.coffee_brewed_at`), using the FrameOS account's Home Assistant URL and access token. A Home Assistant automation sets that helper when the coffee machine's plug draws brewing power.

## Build

Edit `app.tsx` or `config.json`, then:

```sh
python3 build.py
```

Import `dist/Home Assistant Coffee.zip` in FrameOS. The scene's settings (`Entity`, `Stale after (hours)`) live in `scene/scenes.json`.
